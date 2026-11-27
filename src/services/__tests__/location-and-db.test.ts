import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  coordinatesQuerySchema,
  locationSearchQuerySchema,
} from '@/lib/validation/api.schemas';
import { searchLocations } from '@/services/locations/location.service';

describe('Location validation and search', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('rejects missing, empty, or out-of-range coordinates', () => {
    expect(coordinatesQuerySchema.safeParse({ lat: 28.6, lon: 77.2 }).success).toBe(true);
    expect(coordinatesQuerySchema.safeParse({ lat: null, lon: null }).success).toBe(false);
    expect(coordinatesQuerySchema.safeParse({ lat: '', lon: '' }).success).toBe(false);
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
