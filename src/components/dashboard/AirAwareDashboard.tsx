'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Calendar, RefreshCw } from 'lucide-react';
import {
  buildVerifiedReadingContext,
  useAskAiMutation,
  useCurrentAirQualityQuery,
  useForecastAirQualityQuery,
  useGenerateAiInsightsMutation,
  useHistoricalAirQualityQuery,
  useIntegrationStatusQuery,
  useNearbyStationsQuery,
  type SelectedGeoLocation,
} from '@/hooks/useAirAwareData';
import {
  useDeleteAlertMutation,
  useDeleteSavedLocationMutation,
  useEvaluateAlertsMutation,
  useMarkNotificationsReadMutation,
  useNotificationsQuery,
  useSavedLocationsQuery,
  useSaveLocationMutation,
  useSetDefaultLocationMutation,
  useSupabaseAuth,
  useUpdateProfileMutation,
  useUpsertAlertMutation,
  useUserAlertsQuery,
  useUserProfileQuery,
} from '@/hooks/useAuthAndUserData';
import { getAqiCategoryMeta } from '@/lib/aqi-utils';
import type {
  AiConversationTurn,
  AiPreferenceContext,
} from '@/services/ai/ai-prompts';
import type { AiStructuredInsights } from '@/services/ai/ai.schemas';
import type {
  ChecklistAction,
  CommunityInitiative,
  DemoLocationSnapshot,
  EducationNote,
  NavSectionId,
  RecommendationItem,
} from '@/types/air-quality';
import { AuthModal } from '../auth/AuthModal';
import { AqiTrendChart } from '../charts/AqiTrendChart';
import { HistoricalTrendPanel } from '../charts/HistoricalTrendPanel';
import { Sidebar } from '../layout/Sidebar';
import { QUICK_LOCATIONS, TopNav } from '../layout/TopNav';
import { SavedLocationsPanel } from '../locations/SavedLocationsPanel';
import { PollutionMapCard } from '../maps/PollutionMapCard';
import { DailyChecklist } from '../recommendations/DailyChecklist';
import { RecommendationSection } from '../recommendations/RecommendationSection';
import { AiInsightCard } from './AiInsightCard';
import { AiInsightDrawer } from './AiInsightDrawer';
import { AqiOverviewCard, type AqiOverviewProps } from './AqiOverviewCard';
import { CommunitySection } from './CommunitySection';
import { PollutantGrid } from './PollutantGrid';
import {
  AirQualityView,
  CommunityView,
  InsightsView,
  RecommendationsView,
  SettingsView,
} from './SectionViews';

interface AirAwareDashboardProps {
  locations: readonly DemoLocationSnapshot[];
  recommendations: readonly RecommendationItem[];
  checklistActions: readonly ChecklistAction[];
  initiatives: readonly CommunityInitiative[];
  educationNotes: readonly EducationNote[];
}

function formatUtcTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  })} UTC`;
}

export function AirAwareDashboard({
  locations,
  recommendations,
  checklistActions,
  initiatives,
  educationNotes,
}: AirAwareDashboardProps) {
  const [activeNav, setActiveNav] = useState<NavSectionId>('overview');
  const [dataMode, setDataMode] = useState<'live' | 'demo'>('live');
  const [selectedGeo, setSelectedGeo] = useState<SelectedGeoLocation>(
    QUICK_LOCATIONS[0],
  );
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [completedChecklistIds, setCompletedChecklistIds] = useState<string[]>(
    [],
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const appliedDefaultRef = useRef<string | null>(null);

  const { user, signOut } = useSupabaseAuth();
  const isAuthenticated = Boolean(user);

  const profileQuery = useUserProfileQuery(isAuthenticated);
  const updateProfileMutation = useUpdateProfileMutation();
  const savedLocationsQuery = useSavedLocationsQuery(isAuthenticated);
  const saveLocationMutation = useSaveLocationMutation();
  const setDefaultLocationMutation = useSetDefaultLocationMutation();
  const deleteSavedLocationMutation = useDeleteSavedLocationMutation();
  const alertsQuery = useUserAlertsQuery(isAuthenticated);
  const upsertAlertMutation = useUpsertAlertMutation();
  const deleteAlertMutation = useDeleteAlertMutation();
  const evaluateAlertsMutation = useEvaluateAlertsMutation();
  const notificationsQuery = useNotificationsQuery(isAuthenticated);
  const markNotifReadMutation = useMarkNotificationsReadMutation();

  // Auto-select user's default saved location once upon login
  useEffect(() => {
    if (!user) {
      appliedDefaultRef.current = null;
      return;
    }
    const list = savedLocationsQuery.data?.locations;
    if (!list || list.length === 0) return;
    if (appliedDefaultRef.current === user.id) return;

    const preferred = list.find((l) => l.isDefault) ?? list[0];
    setSelectedGeo({
      name: preferred.name,
      latitude: preferred.latitude,
      longitude: preferred.longitude,
    });
    appliedDefaultRef.current = user.id;
  }, [user, savedLocationsQuery.data]);

  const locationKey = `${selectedGeo.latitude.toFixed(3)}:${selectedGeo.longitude.toFixed(3)}`;
  const [insightsByLocation, setInsightsByLocation] = useState<
    Record<string, { insights: AiStructuredInsights; model: string }>
  >({});

  const statusQuery = useIntegrationStatusQuery();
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
  const stationsQuery = useNearbyStationsQuery(selectedGeo, isLive);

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

  const verifiedContext = useMemo(() => {
    if (!liveReading) return null;
    return buildVerifiedReadingContext(liveReading, historyQuery.data);
  }, [liveReading, historyQuery.data]);

  const userProfile = profileQuery.data?.profile ?? null;

  const aiPreferences: AiPreferenceContext | undefined = useMemo(() => {
    if (!userProfile) return undefined;
    return {
      activities: userProfile.activityPreferences
        .activities as NonNullable<AiPreferenceContext>['activities'],
      sensitivityLevel: userProfile.activityPreferences.sensitivityLevel,
    };
  }, [userProfile]);

  const activeLiveInsights = insightsByLocation[locationKey] ?? null;

  const handleGenerateLiveInsights = () => {
    if (!verifiedContext) return;
    generateInsightsMutation.mutate(
      { reading: verifiedContext, preferences: aiPreferences },
      {
        onSuccess: (data) => {
          setInsightsByLocation((prev) => ({
            ...prev,
            [locationKey]: data,
          }));
        },
      },
    );
  };

  const handleAskLiveQuestion = async (params: {
    question: string;
    conversationId?: string;
    history?: AiConversationTurn[];
  }) => {
    if (!verifiedContext) {
      throw new Error('Live air-quality data is not loaded yet.');
    }
    return askAiMutation.mutateAsync({
      question: params.question,
      reading: verifiedContext,
      preferences: aiPreferences,
      conversationId: params.conversationId,
      history: params.history,
    });
  };

  const handleSaveCurrentLocation = () => {
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    saveLocationMutation.mutate({
      name: selectedGeo.name,
      latitude: selectedGeo.latitude,
      longitude: selectedGeo.longitude,
      isDefault: (savedLocationsQuery.data?.locations.length ?? 0) === 0,
    });
  };

  const handleToggleChecklist = (id: string) => {
    setCompletedChecklistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const overviewProps: AqiOverviewProps = useMemo(() => {
    if (!isLive) {
      return {
        locationName: demoSnapshot.name,
        aqi: demoSnapshot.aqi,
        aqiCategory: getAqiCategoryMeta(demoSnapshot.aqi).category,
        aqiScale: demoSnapshot.aqiScale,
        headline: demoSnapshot.headline,
        description: demoSnapshot.description,
        sourceLabel: 'Phase 1 Demo Dataset',
        sourceBadgeText: 'DEMO DATA',
        sourceBadgeTone: 'demo',
        timestampLabel: demoSnapshot.updatedLabel,
        limitations: [
          'Explicit Demo Mode active — switch to Live Data in the top bar for Open-Meteo readings.',
        ],
        isLoading: false,
      };
    }

    if (currentQuery.isLoading || !liveReading) {
      return {
        locationName: selectedGeo.name,
        aqi: null,
        aqiCategory: null,
        aqiScale: 'CPCB NAQI (0–500)',
        headline: currentQuery.isError
          ? 'Live air-quality provider unavailable'
          : 'Loading air-quality data…',
        description: currentQuery.isError
          ? currentQuery.error.message
          : 'Retrieving normalized pollutant concentrations for the selected coordinates.',
        sourceLabel: 'Open-Meteo Air Quality (CAMS)',
        sourceBadgeText: currentQuery.isError ? 'UNAVAILABLE' : 'LOADING',
        sourceBadgeTone: currentQuery.isError ? 'stale' : 'modelled',
        timestampLabel: 'Awaiting provider response',
        isLoading: currentQuery.isLoading,
      };
    }

    const freshness = liveReading.dataQuality.status;
    const badgeText =
      freshness === 'stale'
        ? 'STALE CACHE'
        : freshness === 'cached'
          ? 'CACHED · MODELLED'
          : liveReading.sourceType === 'station'
            ? 'STATION OBSERVATION'
            : 'MODELLED ESTIMATE';

    const badgeTone: AqiOverviewProps['sourceBadgeTone'] =
      freshness === 'stale'
        ? 'stale'
        : freshness === 'cached'
          ? 'cached'
          : liveReading.sourceType === 'station'
            ? 'live'
            : 'modelled';

    const meta =
      liveReading.aqi !== null ? getAqiCategoryMeta(liveReading.aqi) : null;

    return {
      locationName: liveReading.locationName,
      aqi: liveReading.aqi,
      aqiCategory: liveReading.aqiCategory,
      aqiScale: liveReading.aqiStandard,
      prominentPollutant: liveReading.prominentPollutant,
      headline: meta
        ? `${meta.category} air quality — ${meta.healthStatus.toLowerCase()}.`
        : 'Insufficient pollutant data to compute overall AQI.',
      description: meta
        ? meta.guidance
        : 'At least 3 pollutants including PM2.5 or PM10 are required by the CPCB NAQI standard.',
      sourceLabel: liveReading.provider,
      sourceBadgeText: badgeText,
      sourceBadgeTone: badgeTone,
      timestampLabel: `Measured ${formatUtcTimestamp(liveReading.measuredAt)} · Retrieved ${formatUtcTimestamp(liveReading.fetchedAt)}`,
      limitations: liveReading.dataQuality.limitations,
      isLoading: false,
    };
  }, [
    isLive,
    demoSnapshot,
    currentQuery.isLoading,
    currentQuery.isError,
    currentQuery.error,
    liveReading,
    selectedGeo.name,
  ]);

  const activePollutants = isLive
    ? liveReading?.pollutants ?? []
    : demoSnapshot.pollutants;

  const activeRecommendations: readonly RecommendationItem[] = useMemo(() => {
    if (isLive && activeLiveInsights?.insights.practicalRecommendations.length) {
      return activeLiveInsights.insights.practicalRecommendations.map(
        (rec, idx) => ({
          id: `ai-rec-${idx}`,
          ...rec,
        }),
      );
    }
    return recommendations;
  }, [isLive, activeLiveInsights, recommendations]);

  const recommendationSourceBadge =
    isLive && activeLiveInsights
      ? `Gemini AI (${activeLiveInsights.model})`
      : isLive
        ? 'Default Routine Templates'
        : 'Demo Sample Guidance';

  const insightBannerBadge = !isLive
    ? `Demo Insight · ${demoSnapshot.name}`
    : activeLiveInsights
      ? `Gemini AI · ${activeLiveInsights.model}`
      : `Live Readings Ready · ${selectedGeo.name}`;

  const insightBannerText = !isLive
    ? demoSnapshot.aiInsight.summary
    : activeLiveInsights
      ? activeLiveInsights.insights.summary
      : liveReading
        ? `Retrieved ${liveReading.aqi !== null ? `CPCB AQI ${liveReading.aqi} (${liveReading.aqiCategory})` : 'pollutant readings'} from ${liveReading.provider}. Open Gemini Explorer to generate a grounded explanation or ask activity questions.`
        : 'Loading verified readings before running AI interpretation.';

  const insightDrivers = !isLive
    ? demoSnapshot.aiInsight.drivers
    : activeLiveInsights
      ? activeLiveInsights.insights.keyPollutants
      : liveReading?.dataQuality.limitations ?? [
        'Retrieving verified environmental observations.',
      ];

  const savedLocations = savedLocationsQuery.data?.locations ?? [];
  const notifications = notificationsQuery.data?.notifications ?? [];
  const alerts = alertsQuery.data?.alerts ?? [];

  return (
    <div className="min-h-screen bg-[#f6f8f6] text-[#1d302e]">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenInsights={() => setInsightsOpen(true)}
      />

      <div className="flex min-h-screen flex-col lg:pl-[252px]">
        <TopNav
          activeNav={activeNav}
          selectedLocation={selectedGeo}
          onSelectLocation={(loc) => setSelectedGeo(loc)}
          savedLocations={savedLocations}
          onSaveCurrentLocation={handleSaveCurrentLocation}
          dataMode={dataMode}
          onChangeDataMode={setDataMode}
          onRefresh={() => setRefreshNonce((n) => n + 1)}
          isRefreshing={currentQuery.isFetching || historyQuery.isFetching}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigateSettings={() => setActiveNav('settings')}
          userEmail={user?.email ?? null}
          userDisplayName={userProfile?.displayName ?? null}
          onOpenAuth={() => setAuthModalOpen(true)}
          onSignOut={() => void signOut()}
          notifications={notifications}
          onMarkNotificationRead={(id) =>
            markNotifReadMutation.mutate({ notificationId: id })
          }
          onMarkAllNotificationsRead={() =>
            markNotifReadMutation.mutate({ markAll: true })
          }
        />

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-7 sm:py-7">
          {/* Header Banner */}
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#2e765d]">
                <span
                  className={`h-2 w-2 rounded-full ring-4 ${isLive
                    ? 'bg-[#2e765d] ring-[#dff0e5]'
                    : 'bg-[#d46c3b] ring-[#fdebe2]'
                    }`}
                  aria-hidden="true"
                />
                <span>
                  {isLive
                    ? 'Environmental Intelligence · Live Provider Connected'
                    : 'Environmental Intelligence · Explicit Demo Mode'}
                </span>
              </div>
              <h1 className="mt-2 font-[Manrope,sans-serif] text-[28px] font-extrabold tracking-[-0.03em] text-[#1d302e] sm:text-[34px]">
                Breathe a little <span className="text-[#2e765d]">smarter.</span>
              </h1>
              <p className="mt-1 text-[13.5px] text-[#6d7c76]">
                {isLive
                  ? 'Live air-quality intelligence and routine guidance for '
                  : 'Illustrative sample scenario for '}
                <strong className="font-semibold text-[#33463f]">
                  {isLive ? selectedGeo.name : demoSnapshot.name}
                </strong>
                {userProfile ? ` · Tailored for ${userProfile.displayName}` : ''}.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl border border-[#e3eae5] bg-white px-3.5 py-2 text-[12px] font-medium text-[#4a5b54]">
              <Calendar size={15} className="text-[#2e765d]" />
              <span>
                {isLive ? 'Open-Meteo CAMS · CPCB NAQI' : 'Demo Dataset'}
              </span>
            </div>
          </div>

          {isLive && currentQuery.isError && (
            <div
              role="alert"
              className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#efc8c4] bg-[#fdf3f2] p-4 text-[12.5px] text-[#8d3027]"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                <div>
                  <strong className="font-bold">
                    Could not load live air-quality readings
                  </strong>
                  <p className="mt-0.5 text-[12px]">
                    {currentQuery.error.message} AirAware will never display fake
                    readings as live data.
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
                  Open Demo Mode
                </button>
              </div>
            </div>
          )}

          {activeNav === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.12fr_0.88fr]">
                <AqiOverviewCard {...overviewProps} />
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
                    data={demoSnapshot.hourlyTrend}
                    trendSummary={demoSnapshot.trendSummary}
                  />
                )}
              </div>

              <SavedLocationsPanel
                isAuthenticated={isAuthenticated}
                savedLocations={savedLocations}
                isLoading={savedLocationsQuery.isLoading}
                currentGeo={selectedGeo}
                onSelectLocation={setSelectedGeo}
                onSaveCurrent={handleSaveCurrentLocation}
                onSetDefault={(id) => setDefaultLocationMutation.mutate(id)}
                onDelete={(id) => deleteSavedLocationMutation.mutate(id)}
                isSaving={saveLocationMutation.isPending}
                saveError={
                  saveLocationMutation.isError
                    ? saveLocationMutation.error.message
                    : null
                }
                onOpenAuth={() => setAuthModalOpen(true)}
              />

              <PollutantGrid
                pollutants={activePollutants}
                isLoading={isLive && currentQuery.isLoading}
                subtitle={
                  isLive
                    ? 'Normalized via CPCB NAQI · Missing sensors shown as Not available'
                    : 'Illustrative concentrations · Not live exposure readings'
                }
              />

              <AiInsightCard
                badgeLabel={insightBannerBadge}
                summaryText={insightBannerText}
                isLoading={generateInsightsMutation.isPending}
                buttonLabel={
                  isLive && !activeLiveInsights
                    ? 'Ask Gemini AI'
                    : 'Explore AI Insights'
                }
                onExplore={() => {
                  setInsightsOpen(true);
                  if (
                    isLive &&
                    verifiedContext &&
                    !activeLiveInsights &&
                    !generateInsightsMutation.isPending
                  ) {
                    handleGenerateLiveInsights();
                  }
                }}
              />

              {isLive && (
                <PollutionMapCard
                  latitude={selectedGeo.latitude}
                  longitude={selectedGeo.longitude}
                  locationName={selectedGeo.name}
                  aqi={overviewProps.aqi}
                  sourceLabel={overviewProps.sourceLabel}
                  stationsResult={stationsQuery.data}
                  stationsLoading={stationsQuery.isLoading}
                />
              )}

              <RecommendationSection
                items={activeRecommendations}
                sourceBadge={recommendationSourceBadge}
              />

              <DailyChecklist
                actions={checklistActions}
                completedIds={completedChecklistIds}
                onToggle={handleToggleChecklist}
                onReset={() => setCompletedChecklistIds([])}
              />

              <CommunitySection
                initiatives={initiatives}
                educationNotes={educationNotes}
                onExploreInsights={() => setInsightsOpen(true)}
              />
            </div>
          )}

          {activeNav === 'air-quality' && (
            <AirQualityView
              dataMode={dataMode}
              overviewProps={overviewProps}
              pollutants={activePollutants}
              pollutantsLoading={isLive && currentQuery.isLoading}
              selectedGeo={selectedGeo}
              onSelectLocation={setSelectedGeo}
              history={historyQuery.data}
              forecast={forecastQuery.data}
              historyLoading={historyQuery.isLoading}
              forecastLoading={forecastQuery.isLoading}
              historyError={
                historyQuery.isError ? historyQuery.error.message : null
              }
              demoHourly={demoSnapshot.hourlyTrend}
              demoTrendSummary={demoSnapshot.trendSummary}
              stationsResult={stationsQuery.data}
              stationsLoading={stationsQuery.isLoading}
              isAuthenticated={isAuthenticated}
              savedLocations={savedLocations}
              savedLoading={savedLocationsQuery.isLoading}
              onSaveCurrent={handleSaveCurrentLocation}
              onSetDefaultLocation={(id) => setDefaultLocationMutation.mutate(id)}
              onDeleteSavedLocation={(id) => deleteSavedLocationMutation.mutate(id)}
              saveLocPending={saveLocationMutation.isPending}
              saveLocError={
                saveLocationMutation.isError
                  ? saveLocationMutation.error.message
                  : null
              }
              onOpenAuth={() => setAuthModalOpen(true)}
            />
          )}

          {activeNav === 'insights' && (
            <InsightsView
              badgeLabel={insightBannerBadge}
              summaryText={insightBannerText}
              drivers={insightDrivers}
              locationName={isLive ? selectedGeo.name : demoSnapshot.name}
              onOpenDrawer={() => setInsightsOpen(true)}
            />
          )}

          {activeNav === 'recommendations' && (
            <RecommendationsView
              recommendations={activeRecommendations}
              sourceBadge={recommendationSourceBadge}
              checklistActions={checklistActions}
              completedIds={completedChecklistIds}
              onToggleChecklist={handleToggleChecklist}
              onResetChecklist={() => setCompletedChecklistIds([])}
            />
          )}

          {activeNav === 'community' && (
            <CommunityView
              initiatives={initiatives}
              educationNotes={educationNotes}
              onOpenInsights={() => setInsightsOpen(true)}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              status={statusQuery.data}
              dataMode={dataMode}
              onChangeDataMode={setDataMode}
              isAuthenticated={isAuthenticated}
              onOpenAuth={() => setAuthModalOpen(true)}
              profile={userProfile}
              onSaveProfile={(input) => updateProfileMutation.mutateAsync(input)}
              profileSaving={updateProfileMutation.isPending}
              currentGeo={selectedGeo}
              savedLocations={savedLocations}
              savedLoading={savedLocationsQuery.isLoading}
              onSelectLocation={setSelectedGeo}
              onSaveCurrent={handleSaveCurrentLocation}
              onSetDefaultLocation={(id) => setDefaultLocationMutation.mutate(id)}
              onDeleteSavedLocation={(id) => deleteSavedLocationMutation.mutate(id)}
              saveLocPending={saveLocationMutation.isPending}
              saveLocError={
                saveLocationMutation.isError
                  ? saveLocationMutation.error.message
                  : null
              }
              alerts={alerts}
              onUpsertAlert={(input) => upsertAlertMutation.mutateAsync(input)}
              onDeleteAlert={(id) => deleteAlertMutation.mutateAsync(id)}
              onEvaluateAlerts={() => evaluateAlertsMutation.mutateAsync()}
              alertSaving={upsertAlertMutation.isPending}
              alertEvaluating={evaluateAlertsMutation.isPending}
            />
          )}
        </main>

        <footer className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-2 border-t border-[#e7ede8] px-4 py-4 text-[11.5px] text-[#7c8a84] sm:px-7">
          <span>AirAware · Urban Air Quality Intelligence</span>
          <span>
            {isLive
              ? 'Air quality via Open-Meteo (CAMS) · Geocoding via GeoNames · Map © OpenStreetMap'
              : 'Explicit Demo Mode · Sample data only'}
          </span>
        </footer>
      </div>

      <AiInsightDrawer
        open={insightsOpen}
        onClose={() => setInsightsOpen(false)}
        dataMode={dataMode}
        demoLocation={demoSnapshot}
        liveContext={verifiedContext}
        liveInsights={activeLiveInsights?.insights ?? null}
        liveInsightsModel={activeLiveInsights?.model ?? null}
        liveInsightsLoading={generateInsightsMutation.isPending}
        liveInsightsError={
          generateInsightsMutation.isError
            ? generateInsightsMutation.error.message
            : null
        }
        onGenerateLiveInsights={handleGenerateLiveInsights}
        onAskLiveQuestion={handleAskLiveQuestion}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
