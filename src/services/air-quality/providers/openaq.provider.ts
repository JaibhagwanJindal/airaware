import { z } from 'zod';
import { getServerEnv } from '@/lib/env';
import type { NearbyStation, NearbyStationsResult } from '../air-quality.types';

const OPENAQ_BASE = 'https://api.openaq.org/v3';

const openAqLocationsSchema = z.object({
  results: z.array(
    z.object({
      id: z.number(),
      name: z.string().nullable().optional(),
      coordinates: z
        .object({
          latitude: z.number(),
          longitude: z.number(),
        })
        .nullable()
        .optional(),
      datetimeLast: z
        .object({
          utc: z.string().nullable().optional(),
        })
        .nullable()
        .optional(),
      sensors: z
        .array(
          z.object({
            id: z.number(),
            parameter: z.object({
              name: z.string(),
              units: z.string(),
            }),
          }),
        )
        .optional(),
    }),
  ),
});

const openAqLatestSchema = z.object({
  results: z.array(
    z.object({
      sensorsId: z.number().optional(),
      value: z.number().nullable().optional(),
      datetime: z
        .object({
          utc: z.string().nullable().optional(),
        })
        .nullable()
        .optional(),
    }),
  ),
});

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const km = r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(km * 10) / 10;
}

export async function fetchNearbyOpenAqStations(
  latitude: number,
  longitude: number,
): Promise<NearbyStationsResult> {
  const { openAqApiKey } = getServerEnv();
  const fetchedAt = new Date().toISOString();

  if (!openAqApiKey) {
    return {
      supported: false,
      provider: 'OpenAQ v3',
      reason:
        'Direct monitoring station discovery requires OPENAQ_API_KEY. Open-Meteo provides gridded modelled estimates without physical station coordinates.',
      stations: [],
      fetchedAt,
    };
  }

  const url = `${OPENAQ_BASE}/locations?coordinates=${latitude},${longitude}&radius=25000&limit=6`;
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'X-API-Key': openAqApiKey,
    },
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`OpenAQ v3 returned HTTP ${response.status}`);
  }

  const raw: unknown = await response.json();
  const parsed = openAqLocationsSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('OpenAQ v3 locations response failed schema validation');
  }

  const stations: NearbyStation[] = await Promise.all(
    parsed.data.results.map(async (loc) => {
      const coords = loc.coordinates;
      const sensorMap = new Map(
        (loc.sensors ?? []).map((s) => [s.id, s.parameter]),
      );

      let pollutants: NearbyStation['pollutants'] = [];
      try {
        const latestRes = await fetch(
          `${OPENAQ_BASE}/locations/${loc.id}/latest`,
          {
            headers: {
              Accept: 'application/json',
              'X-API-Key': openAqApiKey,
            },
            signal: AbortSignal.timeout(5000),
            cache: 'no-store',
          },
        );
        if (latestRes.ok) {
          const latestJson: unknown = await latestRes.json();
          const latestParsed = openAqLatestSchema.safeParse(latestJson);
          if (latestParsed.success) {
            pollutants = latestParsed.data.results
              .filter(
                (r) =>
                  r.sensorsId !== undefined &&
                  typeof r.value === 'number' &&
                  Number.isFinite(r.value),
              )
              .map((r) => {
                const param = sensorMap.get(r.sensorsId as number);
                return {
                  code: (param?.name ?? 'unknown').toUpperCase(),
                  value: Math.round((r.value as number) * 100) / 100,
                  unit: param?.units ?? '',
                };
              });
          }
        }
      } catch {
        // Keep station metadata even if individual latest sensor call times out.
      }

      return {
        id: String(loc.id),
        name: loc.name?.trim() || `Station #${loc.id}`,
        latitude: coords?.latitude ?? latitude,
        longitude: coords?.longitude ?? longitude,
        distanceKm: coords
          ? haversineKm(latitude, longitude, coords.latitude, coords.longitude)
          : null,
        measuredAt: loc.datetimeLast?.utc ?? null,
        provider: 'OpenAQ v3',
        pollutants,
      };
    }),
  );

  return {
    supported: true,
    provider: 'OpenAQ v3',
    stations,
    fetchedAt,
  };
}
