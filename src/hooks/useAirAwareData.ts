'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import type { ServerIntegrationStatus } from '@/lib/env';
import type {
  AiConversationTurn,
  AiPreferenceContext,
  VerifiedReadingContext,
} from '@/services/ai/ai-prompts';
import type { AiAskResponse, AiStructuredInsights } from '@/services/ai/ai.schemas';
import type {
  AirQualitySeriesResult,
  NearbyStationsResult,
  NormalizedAirQualityReading,
} from '@/services/air-quality/air-quality.types';
import type { LocationSearchResult } from '@/services/locations/location.service';

export interface SelectedGeoLocation {
  name: string;
  latitude: number;
  longitude: number;
}

export interface CurrentApiResponse {
  reading: NormalizedAirQualityReading;
  cached: boolean;
  stale: boolean;
  persisted: boolean;
}

async function fetchJsonOrThrow<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(body.error || `Request failed with status ${res.status}`);
  }
  return body as T;
}

export function useIntegrationStatusQuery() {
  return useQuery({
    queryKey: ['integration-status'],
    queryFn: () => fetchJsonOrThrow<ServerIntegrationStatus>('/api/status'),
    staleTime: 60 * 1000,
  });
}

export function useCurrentAirQualityQuery(
  location: SelectedGeoLocation,
  enabled: boolean,
  refreshNonce: number,
) {
  return useQuery({
    queryKey: [
      'air-quality-current',
      location.latitude.toFixed(3),
      location.longitude.toFixed(3),
      location.name,
      refreshNonce,
    ],
    enabled,
    queryFn: () => {
      const params = new URLSearchParams({
        lat: String(location.latitude),
        lon: String(location.longitude),
        name: location.name,
        refresh: refreshNonce > 0 ? 'true' : 'false',
      });
      return fetchJsonOrThrow<CurrentApiResponse>(
        `/api/air-quality/current?${params.toString()}`,
      );
    },
  });
}

export function useHistoricalAirQualityQuery(
  location: SelectedGeoLocation,
  days: number,
  enabled: boolean,
  refreshNonce: number,
) {
  return useQuery({
    queryKey: [
      'air-quality-history',
      location.latitude.toFixed(3),
      location.longitude.toFixed(3),
      days,
      refreshNonce,
    ],
    enabled,
    queryFn: () => {
      const params = new URLSearchParams({
        lat: String(location.latitude),
        lon: String(location.longitude),
        days: String(days),
      });
      return fetchJsonOrThrow<AirQualitySeriesResult>(
        `/api/air-quality/history?${params.toString()}`,
      );
    },
  });
}

export function useForecastAirQualityQuery(
  location: SelectedGeoLocation,
  enabled: boolean,
  refreshNonce: number,
) {
  return useQuery({
    queryKey: [
      'air-quality-forecast',
      location.latitude.toFixed(3),
      location.longitude.toFixed(3),
      refreshNonce,
    ],
    enabled,
    queryFn: () => {
      const params = new URLSearchParams({
        lat: String(location.latitude),
        lon: String(location.longitude),
      });
      return fetchJsonOrThrow<AirQualitySeriesResult>(
        `/api/air-quality/forecast?${params.toString()}`,
      );
    },
  });
}

export function useNearbyStationsQuery(
  location: SelectedGeoLocation,
  enabled: boolean,
) {
  return useQuery({
    queryKey: [
      'nearby-stations',
      location.latitude.toFixed(3),
      location.longitude.toFixed(3),
    ],
    enabled,
    queryFn: () => {
      const params = new URLSearchParams({
        lat: String(location.latitude),
        lon: String(location.longitude),
      });
      return fetchJsonOrThrow<NearbyStationsResult>(
        `/api/locations/nearby-stations?${params.toString()}`,
      );
    },
  });
}

export function useLocationSearchQuery(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: ['location-search', trimmed.toLowerCase()],
    enabled: trimmed.length >= 2,
    queryFn: () => {
      const params = new URLSearchParams({ q: trimmed, count: '6' });
      return fetchJsonOrThrow<LocationSearchResult>(
        `/api/locations/search?${params.toString()}`,
      );
    },
  });
}

export function buildVerifiedReadingContext(
  reading: NormalizedAirQualityReading,
  history?: AirQualitySeriesResult,
): VerifiedReadingContext {
  return {
    locationName: reading.locationName,
    latitude: reading.latitude,
    longitude: reading.longitude,
    aqi: reading.aqi,
    aqiCategory: reading.aqiCategory,
    aqiStandard: reading.aqiStandard,
    prominentPollutant: reading.prominentPollutant,
    pollutants: reading.pollutants.map((p) => ({
      code: p.code,
      name: p.name,
      value: p.value,
      unit: p.unit,
      status: p.status,
    })),
    measuredAt: reading.measuredAt,
    fetchedAt: reading.fetchedAt,
    provider: reading.provider,
    sourceType: reading.sourceType,
    limitations: reading.dataQuality.limitations,
    historicalSummary: history ? history.comparison : undefined,
  };
}

export function useGenerateAiInsightsMutation() {
  return useMutation({
    mutationFn: (payload: {
      reading: VerifiedReadingContext;
      preferences?: AiPreferenceContext;
    }) =>
      fetchJsonOrThrow<{ insights: AiStructuredInsights; model: string }>(
        '/api/ai/insights',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      ),
  });
}

export function useAskAiMutation() {
  return useMutation({
    mutationFn: (payload: {
      question: string;
      reading: VerifiedReadingContext;
      preferences?: AiPreferenceContext;
      conversationId?: string;
      history?: AiConversationTurn[];
    }) =>
      fetchJsonOrThrow<{
        response: AiAskResponse;
        model: string;
        conversationId?: string | null;
      }>('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
  });
}
