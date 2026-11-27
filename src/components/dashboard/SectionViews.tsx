import { CheckCircle2, CloudCog, Database, Radio, Shield, Sparkles, Users } from 'lucide-react';
import type { SelectedGeoLocation } from '@/hooks/useAirAwareData';
import type { ServerIntegrationStatus } from '@/lib/env';
import { AQI_SCALE_BANDS } from '@/lib/aqi-utils';
import type {
  AirQualitySeriesResult,
  NearbyStationsResult,
} from '@/services/air-quality/air-quality.types';
import type {
  ChecklistAction,
  CommunityInitiative,
  EducationNote,
  RecommendationItem,
} from '@/types/air-quality';
import { AqiTrendChart } from '../charts/AqiTrendChart';
import { HistoricalTrendPanel } from '../charts/HistoricalTrendPanel';
import { PollutionMapCard } from '../maps/PollutionMapCard';
import { DailyChecklist } from '../recommendations/DailyChecklist';
import { RecommendationSection } from '../recommendations/RecommendationSection';
import { AiInsightCard } from './AiInsightCard';
import { AqiOverviewCard, type AqiOverviewProps } from './AqiOverviewCard';
import { CommunitySection } from './CommunitySection';
import { PollutantGrid, type PollutantDisplayItem } from './PollutantGrid';

interface AirQualityViewProps {
  dataMode: 'live' | 'demo';
  overviewProps: AqiOverviewProps;
  pollutants: readonly PollutantDisplayItem[];
  pollutantsLoading: boolean;
  selectedGeo: SelectedGeoLocation;
  history?: AirQualitySeriesResult;
  forecast?: AirQualitySeriesResult;
  historyLoading: boolean;
  forecastLoading: boolean;
  historyError: string | null;
  demoHourly?: ReadonlyArray<{ time: string; aqi: number; pm25: number }>;
  demoTrendSummary?: string;
  stationsResult?: NearbyStationsResult;
  stationsLoading: boolean;
}

export function AirQualityView({
  dataMode,
  overviewProps,
  pollutants,
  pollutantsLoading,
  selectedGeo,
  history,
  forecast,
  historyLoading,
  forecastLoading,
  historyError,
  demoHourly = [],
  demoTrendSummary = '',
  stationsResult,
  stationsLoading,
}: AirQualityViewProps) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.12fr_0.88fr]">
        <AqiOverviewCard {...overviewProps} />
        {dataMode === 'live' ? (
          <HistoricalTrendPanel
            history={history}
            forecast={forecast}
            historyLoading={historyLoading}
            forecastLoading={forecastLoading}
            historyError={historyError}
          />
        ) : (
          <AqiTrendChart data={demoHourly} trendSummary={demoTrendSummary} />
        )}
      </div>

      <PollutantGrid
        pollutants={pollutants}
        isLoading={pollutantsLoading}
        subtitle={
          dataMode === 'live'
            ? `CPCB sub-indices via ${overviewProps.sourceLabel}`
            : 'Illustrative concentrations · Not live exposure readings'
        }
      />

      <PollutionMapCard
        latitude={selectedGeo.latitude}
        longitude={selectedGeo.longitude}
        locationName={selectedGeo.name}
        aqi={overviewProps.aqi}
        sourceLabel={overviewProps.sourceLabel}
        stationsResult={stationsResult}
        stationsLoading={stationsLoading}
      />

      <section className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
        <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
          Reference Guide
        </span>
        <h2 className="mt-1 font-[Manrope,sans-serif] text-[18px] font-bold text-[#1d302e]">
          AQI Category Reference ({overviewProps.aqiScale})
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {AQI_SCALE_BANDS.map((band) => (
            <div
              key={band.category}
              className="rounded-xl border p-3.5"
              style={{ backgroundColor: band.bgTint, borderColor: band.borderTint }}
            >
              <div className="flex items-center justify-between">
                <strong className="text-[13px] font-bold" style={{ color: band.color }}>
                  {band.category}
                </strong>
                <span className="text-[11px] font-semibold text-[#5a6963]">
                  {band.rangeLabel}
                </span>
              </div>
              <div className="mt-1 text-[11.5px] font-semibold text-[#233733]">
                {band.healthStatus}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#586862]">
                {band.guidance}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

interface InsightsViewProps {
  badgeLabel: string;
  summaryText: string;
  drivers: readonly string[];
  locationName: string;
  onOpenDrawer: () => void;
}

export function InsightsView({
  badgeLabel,
  summaryText,
  drivers,
  locationName,
  onOpenDrawer,
}: InsightsViewProps) {
  return (
    <div className="space-y-5">
      <AiInsightCard
        badgeLabel={badgeLabel}
        summaryText={summaryText}
        onExplore={onOpenDrawer}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#2e765d]">
            <Sparkles size={14} />
            <span>Key Observations</span>
          </div>
          <h2 className="mt-1.5 font-[Manrope,sans-serif] text-[18px] font-bold text-[#1d302e]">
            Current conditions in {locationName}
          </h2>
          <ul className="mt-4 space-y-3">
            {drivers.map((driver) => (
              <li
                key={driver}
                className="flex items-start gap-2.5 rounded-xl border border-[#ebf0ec] bg-[#fafcfa] p-3.5 text-[12.5px] leading-relaxed text-[#42524c]"
              >
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#2e765d]" />
                <span>{driver}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
          <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
            Grounded AI Architecture
          </span>
          <h2 className="mt-1 font-[Manrope,sans-serif] text-[18px] font-bold text-[#1d302e]">
            How AirAware grounds Gemini responses
          </h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-[#5c6c65]">
            AirAware separates pollution measurement from AI reasoning. Gemini never invents AQI
            readings; it interprets verified provider measurements, units, timestamps, and
            historical deltas passed from server-side APIs.
          </p>
          <div className="mt-4 space-y-2.5 rounded-xl border border-[#e1ede4] bg-[#f4faf6] p-4 text-[12px] text-[#354740]">
            <div>
              <strong>1. Verified Readings:</strong> Open-Meteo CAMS + CPCB sub-index normalization.
            </div>
            <div>
              <strong>2. Structured Validation:</strong> Zod schemas validate every external and AI payload.
            </div>
            <div>
              <strong>3. Transparent Limits:</strong> Missing pollutants or modelled estimates are disclosed.
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenDrawer}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#205d49] px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#174636]"
          >
            <Sparkles size={15} />
            <span>Open Gemini Explorer</span>
          </button>
        </section>
      </div>
    </div>
  );
}

interface RecommendationsViewProps {
  recommendations: readonly RecommendationItem[];
  sourceBadge: string;
  checklistActions: readonly ChecklistAction[];
  completedIds: readonly string[];
  onToggleChecklist: (id: string) => void;
  onResetChecklist: () => void;
}

export function RecommendationsView({
  recommendations,
  sourceBadge,
  checklistActions,
  completedIds,
  onToggleChecklist,
  onResetChecklist,
}: RecommendationsViewProps) {
  return (
    <div className="space-y-5">
      <DailyChecklist
        actions={checklistActions}
        completedIds={completedIds}
        onToggle={onToggleChecklist}
        onReset={onResetChecklist}
      />
      <RecommendationSection items={recommendations} sourceBadge={sourceBadge} />
    </div>
  );
}

interface CommunityViewProps {
  initiatives: readonly CommunityInitiative[];
  educationNotes: readonly EducationNote[];
  onOpenInsights: () => void;
}

export function CommunityView({
  initiatives,
  educationNotes,
  onOpenInsights,
}: CommunityViewProps) {
  return (
    <div className="space-y-5">
      <CommunitySection
        initiatives={initiatives}
        educationNotes={educationNotes}
        onExploreInsights={onOpenInsights}
      />

      <section className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
              More Illustrative Initiatives
            </span>
            <h2 className="mt-1 font-[Manrope,sans-serif] text-[18px] font-bold text-[#1d302e]">
              Neighborhood playbook examples
            </h2>
          </div>
          <span className="rounded-md bg-[#f2f6f3] px-2 py-0.5 text-[10px] font-bold text-[#53645c]">
            ILLUSTRATIVE CONTENT
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {initiatives.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#e8eeea] bg-[#fafcfa] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2e765d]">
                  <Users size={13} />
                  {item.tag}
                </span>
              </div>
              <h3 className="mt-2 font-[Manrope,sans-serif] text-[14px] font-bold text-[#1d302e]">
                {item.title}
              </h3>
              <p className="mt-1 text-[12px] leading-relaxed text-[#65756f]">
                {item.description}
              </p>
              <p className="mt-2.5 rounded-lg bg-[#eef6f0] px-2.5 py-2 text-[11px] font-medium text-[#1f5944]">
                Try at home: {item.actionIdea}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function SettingsView({
  status,
  dataMode,
  onChangeDataMode,
}: {
  status?: ServerIntegrationStatus;
  dataMode: 'live' | 'demo';
  onChangeDataMode: (mode: 'live' | 'demo') => void;
}) {
  const cards = [
    {
      icon: CloudCog,
      title: 'Air Quality Provider',
      active: true,
      badge: status ? `${status.airQualityProvider} (Active)` : 'open-meteo',
      description:
        'Retrieves current, 7-day historical, and 24-hour forecast pollutant concentrations via Open-Meteo CAMS (modelled data, no API key required).',
    },
    {
      icon: Radio,
      title: 'OpenAQ v3 Physical Stations',
      active: Boolean(status?.openAqConfigured),
      badge: status?.openAqConfigured ? 'Configured' : 'Optional Key Needed',
      description:
        'Adds nearby physical ground monitoring station markers to the map when OPENAQ_API_KEY is configured in .env.local.',
    },
    {
      icon: Sparkles,
      title: 'Gemini AI Intelligence',
      active: Boolean(status?.geminiConfigured),
      badge: status?.geminiConfigured
        ? `Ready (${status.geminiModel})`
        : 'Needs GEMINI_API_KEY',
      description:
        'Generates grounded structured insights and answers activity questions strictly from verified readings.',
    },
    {
      icon: Database,
      title: 'Supabase PostgreSQL Persistence',
      active: Boolean(status?.supabaseServerWriteConfigured),
      badge: status?.supabaseServerWriteConfigured
        ? 'Connected'
        : 'Needs Supabase Keys',
      description:
        'Stores locations, historical AQI snapshots, and AI insights via server-side service role client.',
    },
    {
      icon: Shield,
      title: 'User Accounts & Profiles',
      active: false,
      badge: 'Planned for Phase 3',
      description:
        'Multi-location saved watchlists, personalized sensitivity profiles, and alert rules.',
    },
  ];

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
              Phase 2 Integrations &amp; Mode
            </span>
            <h2 className="mt-1 font-[Manrope,sans-serif] text-[19px] font-bold text-[#1d302e]">
              System Status &amp; Data Source Control
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeDataMode('live')}
              className={`rounded-xl px-3.5 py-2 text-[12px] font-semibold ${
                dataMode === 'live'
                  ? 'bg-[#205d49] text-white'
                  : 'border border-[#e2eae4] bg-white text-[#485952]'
              }`}
            >
              Live Provider Mode
            </button>
            <button
              type="button"
              onClick={() => onChangeDataMode('demo')}
              className={`rounded-xl px-3.5 py-2 text-[12px] font-semibold ${
                dataMode === 'demo'
                  ? 'bg-[#b7663c] text-white'
                  : 'border border-[#e2eae4] bg-white text-[#485952]'
              }`}
            >
              Phase 1 Demo Mode
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {cards.map(({ icon: Icon, title, active, badge, description }) => (
            <div
              key={title}
              className="rounded-xl border border-[#e8eeea] bg-[#fafcfa] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#eaf4ee] text-[#205d49]">
                    <Icon size={16} />
                  </span>
                  <h3 className="font-[Manrope,sans-serif] text-[13.5px] font-bold text-[#1d302e]">
                    {title}
                  </h3>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    active
                      ? 'bg-[#eaf5ee] text-[#1f7a5a]'
                      : 'bg-[#fff4ec] text-[#b7663c]'
                  }`}
                >
                  {badge}
                </span>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-[#65756f]">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
