import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  coordinatesQuerySchema,
  locationSearchQuerySchema,
} from '@/lib/validation/api.schemas';
import { buildNormalizedReading } from '@/services/air-quality/air-quality.normalizer';
import { mapReadingToDatabaseRow } from '@/services/db/readings.repository';
import { searchLocations } from '@/services/locations/location.service';

describe('Location validation and search', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('validates coordinate ranges and location search queries', () => {
    expect(coordinatesQuerySchema.safeParse({ lat: 28.6, lon: 77.2 }).success).toBe(true);
    expect(coordinatesQuerySchema.safeParse({ lat: 120, lon: 77.2 }).success).toBe(false);
    expect(coordinatesQuerySchema.safeParse({ lat: 28.6, lon: -200 }).success).toBe(false);

    expect(locationSearchQuerySchema.safeParse({ q: 'a' }).success).toBe(false);
    expect(locationSearchQuerySchema.safeParse({ q: 'Gurugram' }).success).toBe(true);
  });

  it('normalizes Open-Meteo geocoding results', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [
          {
            id: 1270642,
            name: 'Gurugram',
            latitude: 28.4601,
            longitude: 77.0263,
            country: 'India',
            admin1: 'Haryana',
            timezone: 'Asia/Kolkata',
          },
        ],
      }),
    }) as unknown as typeof fetch;

    const result = await searchLocations('Gurugram');
    expect(result.results).toHaveLength(1);
    expect(result.results[0].displayName).toBe('Gurugram, Haryana, India');
  });
});

describe('Supabase database row mapping', () => {
  it('maps nullable pollutants and UTC timestamps accurately', () => {
    const reading = buildNormalizedReading({
      latitude: 28.6139,
      longitude: 77.209,
      locationName: 'New Delhi',
      raw: {
        pm25: 75,
        pm10: 120,
        no2: 38,
        so2: null,
        coMgPerM3: null,
        o3: 24,
      },
      measuredAt: '2026-11-27T10:00:00Z',
      fetchedAt: '2026-11-27T10:05:00Z',
      provider: 'Open-Meteo Air Quality (CAMS)',
      sourceType: 'modelled',
      sourceAttribution: 'Open-Meteo',
    });

    const row = mapReadingToDatabaseRow('loc-uuid-1', reading);
    expect(row.location_id).toBe('loc-uuid-1');
    expect(row.pm25).toBe(75);
    expect(row.so2).toBeNull();
    expect(row.co).toBeNull();
    expect(row.measured_at).toBe('2026-11-27T10:00:00.000Z');
    expect(row.unit_metadata['PM2.5']).toBe('µg/m³');
  });
});
