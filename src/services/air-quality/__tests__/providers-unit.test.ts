import { afterEach, describe, expect, it, vi } from 'vitest';
import { OpenMeteoAirQualityProvider } from '@/services/air-quality/providers/open-meteo.provider';
import { fetchNearbyOpenAqStations } from '@/services/air-quality/providers/openaq.provider';

describe('OpenMeteoAirQualityProvider', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes current conditions and handles null pollutants', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          latitude: 28.61,
          longitude: 77.21,
          current: {
            time: '2026-11-27T16:00',
            pm2_5: 150,
            pm10: 210,
            nitrogen_dioxide: 65,
            sulphur_dioxide: null,
            carbon_monoxide: 2500, // µg/m³ -> 2.5 mg/m³
            ozone: 22,
          },
        }),
        { status: 200 },
      ),
    );

    const provider = new OpenMeteoAirQualityProvider();
    const reading = await provider.getCurrentConditions(
      28.6139,
      77.209,
      'New Delhi, India',
    );

    expect(reading.locationName).toBe('New Delhi, India');
    expect(reading.sourceType).toBe('modelled');
    expect(reading.aqiStandard).toBe('Indicative CPCB NAQI (0–500)');
    expect(reading.aqi).toBeGreaterThan(200);
    expect(reading.pollutants.find((p) => p.code === 'CO')?.value).toBe(2.5);
    expect(reading.pollutants.find((p) => p.code === 'SO₂')?.status).toBe(
      'Unavailable',
    );
  });

  it('throws descriptive errors on HTTP 500 or invalid schema', async () => {
    const provider = new OpenMeteoAirQualityProvider();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('upstream error', { status: 500 }),
    );
    await expect(
      provider.getCurrentConditions(28.61, 77.21, 'Delhi'),
    ).rejects.toThrow(/HTTP 500/i);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ unexpected: true }), { status: 200 }),
    );
    await expect(
      provider.getCurrentConditions(28.61, 77.21, 'Delhi'),
    ).rejects.toThrow(/schema validation/i);
  });

  it('parses hourly forecast series from Open-Meteo', async () => {
    const t1 = new Date(Date.now() + 3_600_000).toISOString().slice(0, 16);
    const t2 = new Date(Date.now() + 7_200_000).toISOString().slice(0, 16);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          latitude: 28.6,
          longitude: 77.2,
          hourly: {
            time: [t1, t2],
            pm2_5: [120, 140],
            pm10: [180, 200],
            nitrogen_dioxide: [45, 50],
            sulphur_dioxide: [15, 16],
            carbon_monoxide: [1800, 1900],
            ozone: [20, 18],
          },
        }),
        { status: 200 },
      ),
    );

    const provider = new OpenMeteoAirQualityProvider();
    const forecast = await provider.getForecast(28.61, 77.21);
    expect(forecast.sourceType).toBe('forecast');
    expect(forecast.hourly).toHaveLength(2);
    expect(forecast.hourly[0].aqi).toBeGreaterThan(0);
  });
});

describe('OpenAQ station provider', () => {
  const originalKey = process.env.OPENAQ_API_KEY;

  afterEach(() => {
    process.env.OPENAQ_API_KEY = originalKey;
    vi.restoreAllMocks();
  });

  it('returns supported: false when OPENAQ_API_KEY is missing', async () => {
    delete process.env.OPENAQ_API_KEY;
    const result = await fetchNearbyOpenAqStations(28.61, 77.21);
    expect(result.supported).toBe(false);
    expect(result.stations).toEqual([]);
  });

  it('fetches and normalizes nearby stations and latest measurements when key is set', async () => {
    process.env.OPENAQ_API_KEY = 'test-openaq-key';

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                id: 101,
                name: 'Mandir Marg Station',
                coordinates: { latitude: 28.6364, longitude: 77.2011 },
                datetimeLast: { utc: '2026-11-27T15:30:00Z' },
                sensors: [
                  { id: 501, parameter: { name: 'pm25', units: 'µg/m³' } },
                ],
              },
            ],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [{ sensorsId: 501, value: 198.4 }],
          }),
          { status: 200 },
        ),
      );

    const result = await fetchNearbyOpenAqStations(28.6139, 77.209);
    expect(result.supported).toBe(true);
    expect(result.stations).toHaveLength(1);
    expect(result.stations[0].name).toBe('Mandir Marg Station');
    expect(result.stations[0].pollutants[0]).toEqual({
      code: 'PM25',
      value: 198.4,
      unit: 'µg/m³',
    });
  });
});
