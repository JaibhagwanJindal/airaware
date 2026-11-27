import { getServerEnv } from '@/lib/env';
import {
  getStoredHistoricalSeries,
  persistReadingToSupabase,
} from '@/services/db/readings.repository';
import { airQualityCache } from './air-quality.cache';
import type {
  AirQualityProvider,
  AirQualitySeriesResult,
  NearbyStationsResult,
  NormalizedAirQualityReading,
} from './air-quality.types';
import { OpenMeteoAirQualityProvider } from './providers/open-meteo.provider';
import { fetchNearbyOpenAqStations } from './providers/openaq.provider';

const CURRENT_TTL_MS = 10 * 60 * 1000;
const SERIES_TTL_MS = 20 * 60 * 1000;
const STATIONS_TTL_MS = 15 * 60 * 1000;

export function getActiveAirQualityProvider(): AirQualityProvider {
  const { airQualityProvider } = getServerEnv();
  switch (airQualityProvider) {
    case 'open-meteo':
    default:
      return new OpenMeteoAirQualityProvider();
  }
}

export interface CurrentConditionsResult {
  reading: NormalizedAirQualityReading;
  cached: boolean;
  stale: boolean;
  persisted: boolean;
}

export async function getCurrentAirQuality(params: {
  latitude: number;
  longitude: number;
  locationName?: string;
  forceRefresh?: boolean;
}): Promise<CurrentConditionsResult> {
  const provider = getActiveAirQualityProvider();
  const cacheKey = airQualityCache.buildKey(
    provider.id,
    'current',
    params.latitude,
    params.longitude,
  );

  const cachedEntry = params.forceRefresh
    ? null
    : airQualityCache.get<NormalizedAirQualityReading>(cacheKey);

  if (cachedEntry && !cachedEntry.stale) {
    const reading: NormalizedAirQualityReading = {
      ...cachedEntry.value,
      locationName: params.locationName?.trim() || cachedEntry.value.locationName,
      dataQuality: {
        ...cachedEntry.value.dataQuality,
        status: 'cached',
      },
    };
    return {
      reading,
      cached: true,
      stale: false,
      persisted: false,
    };
  }

  try {
    const reading = await provider.getCurrentConditions(
      params.latitude,
      params.longitude,
      params.locationName,
    );
    airQualityCache.set(cacheKey, reading, CURRENT_TTL_MS);

    const persisted = await persistReadingToSupabase(reading).catch(() => false);
    return {
      reading,
      cached: false,
      stale: false,
      persisted,
    };
  } catch (error) {
    if (cachedEntry) {
      const staleReading: NormalizedAirQualityReading = {
        ...cachedEntry.value,
        locationName: params.locationName?.trim() || cachedEntry.value.locationName,
        dataQuality: {
          ...cachedEntry.value.dataQuality,
          status: 'stale',
          limitations: [
            ...cachedEntry.value.dataQuality.limitations,
            'Live provider request failed; showing last cached reading (stale).',
          ],
        },
      };
      return {
        reading: staleReading,
        cached: true,
        stale: true,
        persisted: false,
      };
    }
    throw error;
  }
}

export async function getForecastAirQuality(params: {
  latitude: number;
  longitude: number;
  forceRefresh?: boolean;
}): Promise<AirQualitySeriesResult> {
  const provider = getActiveAirQualityProvider();
  const cacheKey = airQualityCache.buildKey(
    provider.id,
    'forecast',
    params.latitude,
    params.longitude,
  );

  const cachedEntry = params.forceRefresh
    ? null
    : airQualityCache.get<AirQualitySeriesResult>(cacheKey);
  if (cachedEntry && !cachedEntry.stale) {
    return { ...cachedEntry.value, cached: true, stale: false };
  }

  try {
    const result = await provider.getForecast(params.latitude, params.longitude);
    airQualityCache.set(cacheKey, result, SERIES_TTL_MS);
    return result;
  } catch (error) {
    if (cachedEntry) {
      return {
        ...cachedEntry.value,
        cached: true,
        stale: true,
        limitations: [
          ...cachedEntry.value.limitations,
          'Forecast refresh failed; displaying cached data.',
        ],
      };
    }
    throw error;
  }
}

export async function getHistoricalAirQuality(params: {
  latitude: number;
  longitude: number;
  days: number;
  forceRefresh?: boolean;
}): Promise<AirQualitySeriesResult> {
  const provider = getActiveAirQualityProvider();
  const cacheKey = airQualityCache.buildKey(
    provider.id,
    'history',
    params.latitude,
    params.longitude,
    String(params.days),
  );

  const cachedEntry = params.forceRefresh
    ? null
    : airQualityCache.get<AirQualitySeriesResult>(cacheKey);
  if (cachedEntry && !cachedEntry.stale) {
    return { ...cachedEntry.value, cached: true, stale: false };
  }

  try {
    const result = await provider.getHistoricalConditions(
      params.latitude,
      params.longitude,
      params.days,
    );
    airQualityCache.set(cacheKey, result, SERIES_TTL_MS);
    return result;
  } catch (error) {
    // Fallback to persisted Supabase historical readings if configured and available
    const dbFallback = await getStoredHistoricalSeries(
      params.latitude,
      params.longitude,
      params.days,
    ).catch(() => null);
    if (dbFallback && dbFallback.hourly.length > 0) {
      return dbFallback;
    }

    if (cachedEntry) {
      return {
        ...cachedEntry.value,
        cached: true,
        stale: true,
        limitations: [
          ...cachedEntry.value.limitations,
          'Historical archive refresh failed; displaying cached data.',
        ],
      };
    }
    throw error;
  }
}

export async function getNearbyMonitoringStations(params: {
  latitude: number;
  longitude: number;
  forceRefresh?: boolean;
}): Promise<NearbyStationsResult> {
  const cacheKey = airQualityCache.buildKey(
    'openaq',
    'stations',
    params.latitude,
    params.longitude,
  );

  const cached = params.forceRefresh
    ? null
    : airQualityCache.get<NearbyStationsResult>(cacheKey);
  if (cached && !cached.stale) {
    return cached.value;
  }

  const result = await fetchNearbyOpenAqStations(params.latitude, params.longitude);
  airQualityCache.set(cacheKey, result, STATIONS_TTL_MS);
  return result;
}
