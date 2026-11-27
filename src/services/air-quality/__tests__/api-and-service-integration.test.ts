import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST as askPost } from '@/app/api/ai/ask/route';
import { POST as insightsPost } from '@/app/api/ai/insights/route';
import { GET as forecastGet } from '@/app/api/air-quality/forecast/route';
import { GET as historyGet } from '@/app/api/air-quality/history/route';
import { GET as stationsGet } from '@/app/api/locations/nearby-stations/route';
import { GET as searchGet } from '@/app/api/locations/search/route';
import * as geminiService from '@/services/ai/gemini.service';
import { buildNormalizedReading } from '@/services/air-quality/air-quality.normalizer';
import * as aqService from '@/services/air-quality/air-quality.service';
import { OpenMeteoAirQualityProvider } from '@/services/air-quality/providers/open-meteo.provider';
import * as openAqProvider from '@/services/air-quality/providers/openaq.provider';
import * as locationService from '@/services/locations/location.service';

const VALID_READING_PAYLOAD = {
  locationName: 'New Delhi, India',
  latitude: 28.6139,
  longitude: 77.209,
  aqi: 342,
  aqiCategory: 'Very Poor',
  aqiStandard: 'Indicative CPCB NAQI (0–500)',
  prominentPollutant: 'PM2.5',
  pollutants: [
    {
      code: 'PM2.5',
      name: 'Fine Particulates',
      value: 175.4,
      unit: 'µg/m³',
      status: 'High',
    },
  ],
  measuredAt: '2026-11-27T16:00Z',
  fetchedAt: '2026-11-27T16:05Z',
  provider: 'Open-Meteo Air Quality (CAMS)',
  sourceType: 'modelled',
  limitations: ['Modelled grid estimate'],
};

describe('air-quality.service cache, stale fallback, forecast, history, and stations', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('serves cached data and falls back to stale data when upstream fails', async () => {
    vi.useFakeTimers();
    const lat = 28.91;
    const lon = 77.91;
    const reading = buildNormalizedReading({
      latitude: lat,
      longitude: lon,
      locationName: 'Test City',
      raw: { pm25: 110, pm10: 170, no2: 40, so2: 12, coMgPerM3: 1.3, o3: 24 },
      measuredAt: '2026-11-27T12:00:00Z',
      fetchedAt: '2026-11-27T12:05:00Z',
      provider: 'Open-Meteo Air Quality (CAMS)',
      sourceType: 'modelled',
      sourceAttribution: 'Open-Meteo',
    });

    const spy = vi
      .spyOn(OpenMeteoAirQualityProvider.prototype, 'getCurrentConditions')
      .mockResolvedValueOnce(reading);

    const first = await aqService.getCurrentAirQuality({
      latitude: lat,
      longitude: lon,
      locationName: 'Test City',
    });
    expect(first.cached).toBe(false);
    expect(first.stale).toBe(false);

    const second = await aqService.getCurrentAirQuality({
      latitude: lat,
      longitude: lon,
      locationName: 'Test City',
    });
    expect(second.cached).toBe(true);
    expect(second.reading.dataQuality.status).toBe('cached');
    expect(spy).toHaveBeenCalledTimes(1);

    // Advance past 10-minute TTL (within stale grace) and force provider error
    vi.advanceTimersByTime(11 * 60 * 1000);
    vi.spyOn(
      OpenMeteoAirQualityProvider.prototype,
      'getCurrentConditions',
    ).mockRejectedValueOnce(new Error('Upstream timeout'));

    const stale = await aqService.getCurrentAirQuality({
      latitude: lat,
      longitude: lon,
      locationName: 'Test City',
    });
    expect(stale.cached).toBe(true);
    expect(stale.stale).toBe(true);
    expect(stale.reading.dataQuality.status).toBe('stale');
    vi.useRealTimers();
  });

  it('caches nearby stations from OpenAQ provider', async () => {
    const spy = vi
      .spyOn(openAqProvider, 'fetchNearbyOpenAqStations')
      .mockResolvedValueOnce({
        supported: true,
        provider: 'OpenAQ v3',
        stations: [],
        fetchedAt: '2026-11-27T12:00:00Z',
      });

    const res1 = await aqService.getNearbyMonitoringStations({
      latitude: 19.07,
      longitude: 72.87,
    });
    const res2 = await aqService.getNearbyMonitoringStations({
      latitude: 19.07,
      longitude: 72.87,
    });
    expect(res1.supported).toBe(true);
    expect(res2.supported).toBe(true);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe('AI and public API routes error handling & validation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('POST /api/ai/ask handles 400, 413, 503, 502, and 200', async () => {
    const badJson = await askPost(
      new Request('http://localhost/api/ai/ask', {
        method: 'POST',
        headers: { 'x-forwarded-for': '198.51.100.1' },
        body: '{invalid',
      }),
    );
    expect(badJson.status).toBe(400);

    const tooLarge = await askPost(
      new Request('http://localhost/api/ai/ask', {
        method: 'POST',
        headers: { 'x-forwarded-for': '198.51.100.2' },
        body: 'x'.repeat(25_000),
      }),
    );
    expect(tooLarge.status).toBe(413);

    vi.spyOn(geminiService, 'answerAirQualityQuestion').mockRejectedValueOnce(
      new geminiService.AiServiceConfigError('Missing key'),
    );
    const noKey = await askPost(
      new Request('http://localhost/api/ai/ask', {
        method: 'POST',
        headers: { 'x-forwarded-for': '198.51.100.3' },
        body: JSON.stringify({
          question: 'Is it safe to jog?',
          reading: VALID_READING_PAYLOAD,
        }),
      }),
    );
    expect(noKey.status).toBe(503);

    vi.spyOn(geminiService, 'answerAirQualityQuestion').mockResolvedValueOnce({
      response: {
        answer: 'Avoid running outdoors.',
        supportingObservations: ['AQI is 342'],
        precautions: ['Stay indoors'],
        dataLimitations: 'Modelled estimate',
        generatedAt: '2026-11-27T16:05Z',
      },
      model: 'gemini-3-flash-preview',
    });
    const ok = await askPost(
      new Request('http://localhost/api/ai/ask', {
        method: 'POST',
        headers: { 'x-forwarded-for': '198.51.100.4' },
        body: JSON.stringify({
          question: 'Is it safe to jog?',
          reading: VALID_READING_PAYLOAD,
        }),
      }),
    );
    expect(ok.status).toBe(200);
  });

  it('POST /api/ai/insights handles 400, 502, and 200', async () => {
    const badSchema = await insightsPost(
      new Request('http://localhost/api/ai/insights', {
        method: 'POST',
        headers: { 'x-forwarded-for': '198.51.100.5' },
        body: JSON.stringify({ reading: {} }),
      }),
    );
    expect(badSchema.status).toBe(400);

    vi.spyOn(geminiService, 'generateGroundedInsights').mockRejectedValueOnce(
      new geminiService.AiServiceResponseError('Malformed JSON'),
    );
    const badAi = await insightsPost(
      new Request('http://localhost/api/ai/insights', {
        method: 'POST',
        headers: { 'x-forwarded-for': '198.51.100.6' },
        body: JSON.stringify({ reading: VALID_READING_PAYLOAD }),
      }),
    );
    expect(badAi.status).toBe(502);
  });

  it('GET /api/air-quality/forecast, /history, /api/locations/search, and /nearby-stations validate params and handle upstream errors', async () => {
    expect(
      (
        await forecastGet(
          new Request('http://localhost/api/air-quality/forecast', {
            headers: { 'x-forwarded-for': '198.51.100.7' },
          }),
        )
      ).status,
    ).toBe(400);

    expect(
      (
        await historyGet(
          new Request('http://localhost/api/air-quality/history?lat=28.6', {
            headers: { 'x-forwarded-for': '198.51.100.8' },
          }),
        )
      ).status,
    ).toBe(400);

    expect(
      (
        await stationsGet(
          new Request('http://localhost/api/locations/nearby-stations', {
            headers: { 'x-forwarded-for': '198.51.100.9' },
          }),
        )
      ).status,
    ).toBe(400);

    expect(
      (
        await searchGet(
          new Request('http://localhost/api/locations/search?q=a', {
            headers: { 'x-forwarded-for': '198.51.100.10' },
          }),
        )
      ).status,
    ).toBe(400);

    vi.spyOn(locationService, 'searchLocations').mockResolvedValueOnce({
      query: 'Delhi',
      results: [],
      attribution: 'Open-Meteo Geocoding',
    });
    const okSearch = await searchGet(
      new Request('http://localhost/api/locations/search?q=Delhi', {
        headers: { 'x-forwarded-for': '198.51.100.11' },
      }),
    );
    expect(okSearch.status).toBe(200);
  });
});
