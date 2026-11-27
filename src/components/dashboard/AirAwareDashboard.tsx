'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { AqiTrendChart } from '@/components/charts/AqiTrendChart';
import { HistoricalTrendPanel } from '@/components/charts/HistoricalTrendPanel';
import {
  AqiOverviewCard,
  type AqiOverviewProps,
} from '@/components/dashboard/AqiOverviewCard';
import { InlineAskAi } from '@/components/dashboard/InlineAskAi';
import { PollutantGrid } from '@/components/dashboard/PollutantGrid';
import { WhatShouldIDoGrid } from '@/components/dashboard/WhatShouldIDoGrid';
import { WhatThisMeansCard } from '@/components/dashboard/WhatThisMeansCard';
import { AppHeader, QUICK_LOCATIONS } from '@/components/layout/AppHeader';
import { PollutionMapCard } from '@/components/maps/PollutionMapCard';
import {
  buildVerifiedReadingContext,
  useAskAiMutation,
  useCurrentAirQualityQuery,
  useForecastAirQualityQuery,
  useGenerateAiInsightsMutation,
  useHistoricalAirQualityQuery,
  useNearbyStationsQuery,
  type SelectedGeoLocation,
} from '@/hooks/useAirAwareData';
import {
  buildDemoVerifiedContext,
  buildOverviewProps,
} from '@/lib/dashboard-helpers';
import { readLocalJson, writeLocalJson } from '@/lib/storage';
import type { VerifiedReadingContext } from '@/services/ai/ai-prompts';
import type { NormalizedPollutant } from '@/services/air-quality/air-quality.types';
import type {
  ChecklistAction,
  CommunityInitiative,
  DemoLocationSnapshot,
  EducationNote,
  PollutantReading,
  RecommendationItem,
} from '@/types/air-quality';

export interface AirAwareDashboardProps {
  locations?: readonly DemoLocationSnapshot[];
  recommendations?: readonly RecommendationItem[];
  checklistActions?: readonly ChecklistAction[];
  initiatives?: readonly CommunityInitiative[];
  educationNotes?: readonly EducationNote[];
}

const LOCATION_STORAGE_KEY = 'airaware:selected-location';

function isValidGeoLocation(value: unknown): value is SelectedGeoLocation {
  return Boolean(
    value &&
      typeof value === 'object' &&
      'name' in value &&
      'latitude' in value &&
      'longitude' in value &&
      typeof (value as SelectedGeoLocation).name === 'string' &&
      typeof (value as SelectedGeoLocation).latitude === 'number' &&
      typeof (value as SelectedGeoLocation).longitude === 'number',
  );
}

export function AirAwareDashboard({
  locations = [],
}: AirAwareDashboardProps) {
  const [dataMode, setDataMode] = useState<'live' | 'demo'>('live');
  const [selectedGeo, setSelectedGeo] = useState<SelectedGeoLocation>(
    QUICK_LOCATIONS[0],
  );
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [showMap, setShowMap] = useState(false);
  const [liveAiExplanation, setLiveAiExplanation] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const saved = readLocalJson(LOCATION_STORAGE_KEY, isValidGeoLocation);
    if (saved) setSelectedGeo(saved);
  }, []);

  const handleSelectGeo = (loc: SelectedGeoLocation) => {
    setSelectedGeo(loc);
    setLiveAiExplanation(null);
    writeLocalJson(LOCATION_STORAGE_KEY, loc);
  };

  const isLive = dataMode === 'live';

  const currentQuery = useCurrentAirQualityQuery(
    selectedGeo,
    isLive,
    refreshNonce,
  );
  const historyQuery = useHistoricalAirQualityQuery(
    selectedGeo,
    7,
    isLive,
    refreshNonce,
  );
  const forecastQuery = useForecastAirQualityQuery(
    selectedGeo,
    isLive,
    refreshNonce,
  );
  const stationsQuery = useNearbyStationsQuery(selectedGeo, isLive && showMap);

  const generateInsightsMutation = useGenerateAiInsightsMutation();
  const askAiMutation = useAskAiMutation();

  const demoSnapshot = useMemo(() => {
    const firstWord = selectedGeo.name.split(',')[0].trim().toLowerCase();
    return (
      locations.find((loc) => loc.name.toLowerCase().includes(firstWord)) ??
      locations[0]
    );
  }, [locations, selectedGeo.name]);

  const liveReading = currentQuery.data?.reading ?? null;

  const verifiedContext: VerifiedReadingContext | null = useMemo(() => {
    if (!liveReading) return null;
    return buildVerifiedReadingContext(liveReading, historyQuery.data);
  }, [liveReading, historyQuery.data]);

  const handleRefreshAi = () => {
    if (!verifiedContext) return;
    generateInsightsMutation.mutate(
      { reading: verifiedContext },
      {
        onSuccess: (data) => {
          setLiveAiExplanation(data.insights.summary);
        },
        onError: () => {
          setLiveAiExplanation(null);
        },
      },
    );
  };

  const handleAsk = async (question: string) => {
    if (isLive && !verifiedContext) {
      throw new Error(
        'Still loading live air-quality observations. Please wait a moment.',
      );
    }

    const contextToUse =
      verifiedContext ?? buildDemoVerifiedContext(selectedGeo, demoSnapshot);

    const res = await askAiMutation.mutateAsync({
      question,
      reading: contextToUse,
    });

    return {
      answer: res.response.answer,
      actionableTips: res.response.supportingObservations,
      cautions: res.response.precautions,
      model: res.model,
    };
  };

  const overviewProps: AqiOverviewProps = useMemo(
    () =>
      buildOverviewProps({
        isLive,
        selectedGeo,
        demoSnapshot,
        liveReading,
        isLoading: currentQuery.isLoading,
        isError: currentQuery.isError,
        errorMessage: currentQuery.error?.message,
      }),
    [
      isLive,
      selectedGeo,
      demoSnapshot,
      liveReading,
      currentQuery.isLoading,
      currentQuery.isError,
      currentQuery.error?.message,
    ],
  );

  const activePollutants: readonly (PollutantReading | NormalizedPollutant)[] =
    useMemo(() => {
      if (isLive && liveReading) return liveReading.pollutants;
      return demoSnapshot?.pollutants ?? [];
    }, [isLive, liveReading, demoSnapshot]);

  return (
    <div className="min-h-screen bg-[#f8faf9] text-[#1d302e]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#205d49] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <AppHeader
        selectedLocation={selectedGeo}
        onSelectLocation={handleSelectGeo}
        dataMode={dataMode}
        onChangeDataMode={(m) => {
          setDataMode(m);
          setLiveAiExplanation(null);
        }}
        onRefresh={() => setRefreshNonce((n) => n + 1)}
        isRefreshing={currentQuery.isFetching}
      />

      <main
        id="main-content"
        className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-[Manrope,sans-serif] text-[22px] font-extrabold tracking-tight text-[#142823] sm:text-[26px]">
            Air Quality in {selectedGeo.name}
          </h1>
          <span className="text-[12px] font-medium text-[#556961]">
            {isLive
              ? 'Real-time environmental intelligence & guidance'
              : 'Explicit Demo Mode · Illustrative scenario'}
          </span>
        </div>
        {isLive && currentQuery.isError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#efc8c4] bg-[#fdf3f2] p-4 text-[12.5px] text-[#8d3027]"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <div>
                <strong className="font-bold">
                  Could not connect to live air-quality provider
                </strong>
                <p className="mt-0.5 text-[12px]">
                  {currentQuery.error.message}. AirAware will never fabricate
                  fake numbers.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRefreshNonce((n) => n + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#8d3027] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#73251e]"
              >
                <RefreshCw size={13} />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={() => setDataMode('demo')}
                className="rounded-xl border border-[#dfb5b0] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#8d3027] hover:bg-[#faf0ef]"
              >
                View Demo Mode
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <AqiOverviewCard {...overviewProps} />

          <div className="flex flex-col justify-between gap-5">
            <WhatThisMeansCard
              aqi={overviewProps.aqi}
              category={overviewProps.aqiCategory}
              dominantPollutant={overviewProps.prominentPollutant}
              locationName={selectedGeo.name}
              aiExplanation={liveAiExplanation}
              isLoadingAi={generateInsightsMutation.isPending}
              onRefreshAi={
                isLive && verifiedContext ? handleRefreshAi : undefined
              }
              isLive={isLive}
            />

            <div className="rounded-2xl border border-[#e2ede6] bg-white p-4 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6b7d75]">
                24-Hour Pollution Trend (CPCB Scale)
              </span>
              <div className="mt-2">
                {isLive ? (
                  <HistoricalTrendPanel
                    history={historyQuery.data}
                    forecast={forecastQuery.data}
                    historyLoading={historyQuery.isLoading}
                    forecastLoading={forecastQuery.isLoading}
                    historyError={
                      historyQuery.isError ? historyQuery.error.message : null
                    }
                  />
                ) : (
                  <AqiTrendChart
                    data={demoSnapshot?.hourlyTrend ?? []}
                    trendSummary={
                      demoSnapshot?.trendSummary ??
                      'Smog peaks in early morning hours.'
                    }
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        <WhatShouldIDoGrid
          aqi={overviewProps.aqi}
          aqiCategory={overviewProps.aqiCategory}
        />

        <InlineAskAi
          reading={verifiedContext}
          onAsk={handleAsk}
          isLive={isLive}
        />

        <section aria-labelledby="pollutant-data-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2ebe4] pt-5">
            <div>
              <h2
                id="pollutant-data-heading"
                className="font-[Manrope,sans-serif] text-[15px] font-bold text-[#1d302e]"
              >
                Tracked Pollutant Breakdown
              </h2>
              <p className="text-[12px] text-[#5e7068]">
                Real-time concentrations converted to Indicative CPCB NAQI
                sub-indices
              </p>
            </div>

            {isLive && (
              <button
                type="button"
                aria-expanded={showMap}
                onClick={() => setShowMap((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6e3da] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#205d49] hover:bg-[#edf5f0]"
              >
                <MapPin size={14} />
                <span>
                  {showMap ? 'Hide Station Map' : 'Show Station Map'}
                </span>
                {showMap ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            )}
          </div>

          <PollutantGrid
            pollutants={activePollutants}
            isLoading={isLive && currentQuery.isLoading}
            subtitle={
              isLive
                ? 'Copernicus Atmosphere Monitoring Service (CAMS) · 0–500 Sub-Index'
                : 'Illustrative demonstration values'
            }
          />

          {isLive && showMap && (
            <div className="mt-4">
              <PollutionMapCard
                latitude={selectedGeo.latitude}
                longitude={selectedGeo.longitude}
                locationName={selectedGeo.name}
                aqi={overviewProps.aqi}
                sourceLabel={overviewProps.sourceLabel}
                stationsResult={stationsQuery.data}
                stationsLoading={stationsQuery.isLoading}
              />
            </div>
          )}
        </section>
      </main>

      <footer className="mt-12 border-t border-[#e3ece6] bg-white py-6 text-center text-[12px] text-[#71827a]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#205d49]">airaware</span>
            <span>·</span>
            <span>Environmental AI Assistant for Winter Smog</span>
          </div>
          <span>
            Data: Open-Meteo CAMS &amp; OpenAQ · Index: Indicative CPCB NAQI ·
            Map: OpenStreetMap
          </span>
        </div>
      </footer>
    </div>
  );
}
