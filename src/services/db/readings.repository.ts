import type { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseAdminClient } from '@/lib/supabase/client';
import { summarizeDailyTrends } from '@/services/air-quality/air-quality.normalizer';
import type {
  AirQualitySeriesResult,
  HourlyTrendPoint,
  NormalizedAirQualityReading,
} from '@/services/air-quality/air-quality.types';
import { CPCB_STANDARD_LABEL } from '@/services/air-quality/cpcb-aqi';

export interface ReadingInsertRow {
  location_id: string;
  provider: string;
  source_type: NormalizedAirQualityReading['sourceType'];
  aqi_value: number | null;
  aqi_standard: string;
  aqi_category: string | null;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  so2: number | null;
  co: number | null;
  o3: number | null;
  unit_metadata: Record<string, string>;
  measured_at: string;
  fetched_at: string;
}

export function mapReadingToDatabaseRow(
  locationId: string,
  reading: NormalizedAirQualityReading,
): ReadingInsertRow {
  const findVal = (code: string) =>
    reading.pollutants.find((p) => p.code === code)?.value ?? null;

  const unitMetadata: Record<string, string> = {};
  for (const pollutant of reading.pollutants) {
    unitMetadata[pollutant.code] = pollutant.unit;
  }

  return {
    location_id: locationId,
    provider: reading.provider,
    source_type: reading.sourceType,
    aqi_value: reading.aqi,
    aqi_standard: reading.aqiStandard,
    aqi_category: reading.aqiCategory,
    pm25: findVal('PM2.5'),
    pm10: findVal('PM10'),
    no2: findVal('NO₂'),
    so2: findVal('SO₂'),
    co: findVal('CO'),
    o3: findVal('O₃'),
    unit_metadata: unitMetadata,
    measured_at: new Date(reading.measuredAt).toISOString(),
    fetched_at: new Date(reading.fetchedAt).toISOString(),
  };
}

async function resolveOrCreateLocationId(
  client: SupabaseClient,
  reading: NormalizedAirQualityReading,
): Promise<string | null> {
  const roundedLat = Math.round(reading.latitude * 1000) / 1000;
  const roundedLon = Math.round(reading.longitude * 1000) / 1000;

  const { data: existing } = await client
    .from('locations')
    .select('id')
    .gte('latitude', roundedLat - 0.001)
    .lte('latitude', roundedLat + 0.001)
    .gte('longitude', roundedLon - 0.001)
    .lte('longitude', roundedLon + 0.001)
    .limit(1)
    .maybeSingle();

  if (existing && typeof existing.id === 'string') {
    return existing.id;
  }

  const { data: inserted, error } = await client
    .from('locations')
    .insert({
      name: reading.locationName,
      latitude: roundedLat,
      longitude: roundedLon,
    })
    .select('id')
    .single();

  if (error || !inserted || typeof inserted.id !== 'string') {
    return null;
  }

  return inserted.id;
}

export async function persistReadingToSupabase(
  reading: NormalizedAirQualityReading,
): Promise<boolean> {
  const client = createSupabaseAdminClient();
  if (!client) return false;

  const locationId = await resolveOrCreateLocationId(client, reading);
  if (!locationId) return false;

  const row = mapReadingToDatabaseRow(locationId, reading);
  const { error } = await client
    .from('air_quality_readings')
    .upsert(row, {
      onConflict: 'location_id,provider,measured_at',
      ignoreDuplicates: true,
    });

  return !error;
}

export async function persistAiInsightToSupabase(params: {
  latitude: number;
  longitude: number;
  locationName: string;
  readingReference: string;
  insightType: 'overview' | 'qa';
  responseData: unknown;
  model: string;
}): Promise<boolean> {
  const client = createSupabaseAdminClient();
  if (!client) return false;

  const roundedLat = Math.round(params.latitude * 1000) / 1000;
  const roundedLon = Math.round(params.longitude * 1000) / 1000;

  const { data: loc } = await client
    .from('locations')
    .select('id')
    .gte('latitude', roundedLat - 0.001)
    .lte('latitude', roundedLat + 0.001)
    .gte('longitude', roundedLon - 0.001)
    .lte('longitude', roundedLon + 0.001)
    .limit(1)
    .maybeSingle();

  const { error } = await client.from('ai_insights').insert({
    location_id: loc && typeof loc.id === 'string' ? loc.id : null,
    reading_reference: params.readingReference,
    insight_type: params.insightType,
    response_data: params.responseData,
    model: params.model,
  });

  return !error;
}

export async function getStoredHistoricalSeries(
  latitude: number,
  longitude: number,
  days = 7,
): Promise<AirQualitySeriesResult | null> {
  const client = createSupabaseAdminClient();
  if (!client) return null;

  const roundedLat = Math.round(latitude * 1000) / 1000;
  const roundedLon = Math.round(longitude * 1000) / 1000;

  const { data: loc } = await client
    .from('locations')
    .select('id')
    .gte('latitude', roundedLat - 0.002)
    .lte('latitude', roundedLat + 0.002)
    .gte('longitude', roundedLon - 0.002)
    .lte('longitude', roundedLon + 0.002)
    .limit(1)
    .maybeSingle();

  if (!loc || typeof loc.id !== 'string') return null;

  const sinceIso = new Date(
    Date.now() - Math.max(1, days) * 24 * 60 * 60 * 1000,
  ).toISOString();

  const { data: rows, error } = await client
    .from('air_quality_readings')
    .select('measured_at, aqi_value, pm25, pm10, provider')
    .eq('location_id', loc.id)
    .gte('measured_at', sinceIso)
    .order('measured_at', { ascending: true })
    .limit(200);

  if (error || !rows || rows.length === 0) return null;

  const hourly: HourlyTrendPoint[] = rows.map((row) => {
    const ts = String(row.measured_at);
    const date = new Date(ts);
    const timeLabel = Number.isNaN(date.getTime())
      ? ts
      : date.toLocaleTimeString('en-US', {
          hour: 'numeric',
          hour12: true,
          timeZone: 'UTC',
        });

    return {
      timestamp: ts,
      timeLabel,
      aqi: typeof row.aqi_value === 'number' ? row.aqi_value : null,
      pm25: typeof row.pm25 === 'number' ? row.pm25 : null,
      pm10: typeof row.pm10 === 'number' ? row.pm10 : null,
      dataType: 'historical',
    };
  });

  const { daily, comparison } = summarizeDailyTrends(hourly);

  return {
    latitude,
    longitude,
    provider: 'Supabase Historical Archive',
    sourceType: 'historical',
    sourceAttribution: 'Persisted readings stored in Supabase PostgreSQL.',
    aqiStandard: CPCB_STANDARD_LABEL,
    fetchedAt: new Date().toISOString(),
    cached: true,
    stale: false,
    hourly,
    daily,
    comparison,
    limitations: [
      'Showing historical observations persisted in Supabase from prior AirAware queries.',
    ],
  };
}
