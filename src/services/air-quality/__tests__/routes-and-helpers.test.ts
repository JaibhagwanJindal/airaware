import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as currentGet } from '@/app/api/air-quality/current/route';
import {
  buildDemoVerifiedContext,
  buildOverviewProps,
} from '@/lib/dashboard-helpers';
import { demoLocations } from '@/lib/demo-data';
import { readLocalJson, writeLocalJson } from '@/lib/storage';
import * as aqService from '@/services/air-quality/air-quality.service';
import { buildNormalizedReading } from '@/services/air-quality/air-quality.normalizer';

describe('storage helpers', () => {
  const originalLocalStorage = window.localStorage;

  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: originalLocalStorage,
    });
  });

  it('writes and reads validated JSON and rejects invalid shapes', () => {
    expect(writeLocalJson('test:key', { name: 'Delhi', aqi: 300 })).toBe(true);
    expect(
      readLocalJson<{ name: string; aqi: number }>(
        'test:key',
        (v): v is { name: string; aqi: number } =>
          Boolean(v && typeof v === 'object' && 'name' in v),
      ),
    ).toEqual({ name: 'Delhi', aqi: 300 });

    expect(
      readLocalJson('test:key', (v): v is string => typeof v === 'string'),
    ).toBeNull();
  });
});

describe('dashboard-helpers', () => {
  const geo = { name: 'New Delhi, India', latitude: 28.6139, longitude: 77.209 };

  it('builds demo, loading, error, and live overview props accurately', () => {
    const demo = buildOverviewProps({
      isLive: false,
      selectedGeo: geo,
      demoSnapshot: demoLocations[0],
      liveReading: null,
      isLoading: false,
      isError: false,
    });
    expect(demo.sourceBadgeText).toBe('DEMO DATA');
    expect(demo.aqi).toBe(demoLocations[0].aqi);

    const err = buildOverviewProps({
      isLive: true,
      selectedGeo: geo,
      liveReading: null,
      isLoading: false,
      isError: true,
      errorMessage: 'Network timeout',
    });
    expect(err.sourceBadgeText).toBe('UNAVAILABLE');
    expect(err.description).toBe('Network timeout');

    const reading = buildNormalizedReading({
      latitude: 28.61,
      longitude: 77.21,
      locationName: 'New Delhi, India',
      raw: { pm25: 120, pm10: 210, no2: 40, so2: 12, coMgPerM3: 1.4, o3: 25 },
      measuredAt: '2026-11-27T12:00:00Z',
      fetchedAt: '2026-11-27T12:05:00Z',
      provider: 'Open-Meteo Air Quality (CAMS)',
      sourceType: 'modelled',
      sourceAttribution: 'Open-Meteo',
    });

    const live = buildOverviewProps({
      isLive: true,
      selectedGeo: geo,
      liveReading: reading,
      isLoading: false,
      isError: false,
    });
    expect(live.sourceBadgeText).toBe('CAMS MODELLED');
    expect(live.aqi).toBe(reading.aqi);
  });

  it('builds demo verified context for inline AI questions', () => {
    const ctx = buildDemoVerifiedContext(geo, demoLocations[0]);
    expect(ctx.provider).toBe('demo');
    expect(ctx.aqi).toBe(demoLocations[0].aqi);
    expect(ctx.pollutants.length).toBeGreaterThan(0);
  });
});

describe('/api/air-quality/current route validation & error handling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns 400 for invalid latitude/longitude', async () => {
    const req = new Request(
      'http://localhost/api/air-quality/current?lat=999&lon=77.2',
      { headers: { 'x-forwarded-for': '10.0.0.51' } },
    );
    const res = await currentGet(req);
    expect(res.status).toBe(400);
  });

  it('returns 200 on valid provider response and 502 on upstream failure', async () => {
    const reading = buildNormalizedReading({
      latitude: 28.61,
      longitude: 77.21,
      locationName: 'New Delhi, India',
      raw: { pm25: 90, pm10: 150, no2: 35, so2: 10, coMgPerM3: 1.1, o3: 30 },
      measuredAt: '2026-11-27T12:00:00Z',
      fetchedAt: '2026-11-27T12:05:00Z',
      provider: 'Open-Meteo Air Quality (CAMS)',
      sourceType: 'modelled',
      sourceAttribution: 'Open-Meteo',
    });

    vi.spyOn(aqService, 'getCurrentAirQuality').mockResolvedValueOnce({
      reading,
      cached: false,
      stale: false,
      persisted: false,
    });

    const okRes = await currentGet(
      new Request(
        'http://localhost/api/air-quality/current?lat=28.61&lon=77.21',
        { headers: { 'x-forwarded-for': '10.0.0.52' } },
      ),
    );
    expect(okRes.status).toBe(200);
    const json = (await okRes.json()) as { reading: { aqi: number } };
    expect(json.reading.aqi).toBe(reading.aqi);

    vi.spyOn(aqService, 'getCurrentAirQuality').mockRejectedValueOnce(
      new Error('Upstream down'),
    );
    const errRes = await currentGet(
      new Request(
        'http://localhost/api/air-quality/current?lat=28.61&lon=77.21',
        { headers: { 'x-forwarded-for': '10.0.0.53' } },
      ),
    );
    expect(errRes.status).toBe(502);
  });
});
