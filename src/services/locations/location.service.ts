import { z } from 'zod';

export interface GeocodedLocation {
  id: string;
  name: string;
  displayName: string;
  latitude: number;
  longitude: number;
  country: string;
  region: string | null;
  timezone: string | null;
}

export interface LocationSearchResult {
  query: string;
  results: GeocodedLocation[];
  attribution: string;
}

const GEOCODING_BASE = 'https://geocoding-api.open-meteo.com/v1/search';

const openMeteoGeoSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country: z.string().optional(),
        admin1: z.string().optional(),
        timezone: z.string().optional(),
      }),
    )
    .optional(),
});

const searchCache = new Map<string, { expiresAt: number; value: LocationSearchResult }>();
const SEARCH_TTL_MS = 30 * 60 * 1000;

export async function searchLocations(
  query: string,
  count = 6,
): Promise<LocationSearchResult> {
  const normalized = query.trim();
  const cacheKey = `${normalized.toLowerCase()}:${count}`;
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const params = new URLSearchParams({
    name: normalized,
    count: String(count),
    language: 'en',
    format: 'json',
  });

  const response = await fetch(`${GEOCODING_BASE}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(7000),
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Geocoding provider returned HTTP ${response.status}`);
  }

  const raw: unknown = await response.json();
  const parsed = openMeteoGeoSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Geocoding response failed schema validation');
  }

  const results: GeocodedLocation[] = (parsed.data.results ?? []).map((item) => {
    const parts = [item.name, item.admin1, item.country].filter(Boolean);
    return {
      id: String(item.id),
      name: item.name,
      displayName: parts.join(', '),
      latitude: item.latitude,
      longitude: item.longitude,
      country: item.country ?? 'Unknown',
      region: item.admin1 ?? null,
      timezone: item.timezone ?? null,
    };
  });

  const output: LocationSearchResult = {
    query: normalized,
    results,
    attribution: 'Location search powered by Open-Meteo Geocoding & GeoNames.',
  };

  searchCache.set(cacheKey, {
    expiresAt: Date.now() + SEARCH_TTL_MS,
    value: output,
  });

  return output;
}
