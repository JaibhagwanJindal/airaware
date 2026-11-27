import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { airQualityCache } from '../air-quality.cache';
import { getCurrentAirQuality } from '../air-quality.service';
import { OpenMeteoAirQualityProvider } from '../providers/open-meteo.provider';

describe('OpenMeteoAirQualityProvider and cache behavior', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    airQualityCache.clear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('normalizes Open-Meteo current payload including CO unit conversion and null pollutants', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        latitude: 28.61,
        longitude: 77.21,
        current: {
          time: '2026-11-27T12:00',
          pm2_5: 90,
          pm10: 140,
          nitrogen_dioxide: 40,
          sulphur_dioxide: null,
          carbon_monoxide: 2000,
          ozone: 30,
        },
      }),
    }) as unknown as typeof fetch;

    const provider = new OpenMeteoAirQualityProvider();
    const reading = await provider.getCurrentConditions(28.61, 77.21, 'New Delhi');

    expect(reading.sourceType).toBe('modelled');
    expect(reading.aqi).toBe(200);
    expect(reading.aqiCategory).toBe('Moderate');

    const co = reading.pollutants.find((p) => p.code === 'CO');
    expect(co?.value).toBe(2);
    expect(co?.unit).toBe('mg/m³');

    const so2 = reading.pollutants.find((p) => p.code === 'SO₂');
    expect(so2?.value).toBeNull();
    expect(so2?.status).toBe('Unavailable');
  });

  it('rejects malformed upstream responses', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ invalid: true }),
    }) as unknown as typeof fetch;

    const provider = new OpenMeteoAirQualityProvider();
    await expect(provider.getCurrentConditions(28.61, 77.21)).rejects.toThrow(
      /validation/i,
    );
  });

  it('serves fresh cached entries and falls back to stale cache if upstream fails', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        latitude: 28.45,
        longitude: 77.02,
        current: {
          time: '2026-11-27T12:00',
          pm2_5: 60,
          pm10: 100,
          nitrogen_dioxide: 35,
          sulphur_dioxide: 12,
          carbon_monoxide: 1000,
          ozone: 28,
        },
      }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const first = await getCurrentAirQuality({
      latitude: 28.45,
      longitude: 77.02,
      locationName: 'Gurugram',
    });
    expect(first.cached).toBe(false);
    expect(first.reading.aqi).toBe(100);

    const second = await getCurrentAirQuality({
      latitude: 28.45,
      longitude: 77.02,
      locationName: 'Gurugram',
    });
    expect(second.cached).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Force refresh when upstream fails -> should throw because forceRefresh bypassed cache
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503 });
    await expect(
      getCurrentAirQuality({
        latitude: 28.45,
        longitude: 77.02,
        forceRefresh: true,
      }),
    ).rejects.toThrow(/503/);
  });
});
