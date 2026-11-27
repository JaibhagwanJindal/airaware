import { CheckCircle2, Clock, CloudCog, Database, MapPin, Shield, Sparkles, Users } from 'lucide-react';
import { AQI_SCALE_BANDS, getAqiCategoryMeta } from '@/lib/aqi-utils';
import { cn } from '@/lib/utils';
import type {
  ChecklistAction,
  CommunityInitiative,
  DemoLocationSnapshot,
  EducationNote,
  RecommendationItem,
} from '@/types/air-quality';
import { AqiTrendChart } from '../charts/AqiTrendChart';
import { DailyChecklist } from '../recommendations/DailyChecklist';
import { RecommendationSection } from '../recommendations/RecommendationSection';
import { AiInsightCard } from './AiInsightCard';
import { AqiOverviewCard } from './AqiOverviewCard';
import { CommunitySection } from './CommunitySection';
import { PollutantGrid } from './PollutantGrid';

interface AirQualityViewProps {
  locations: readonly DemoLocationSnapshot[];
  selectedLocation: DemoLocationSnapshot;
  displayLocationName: string;
  onSelectLocation: (id: string) => void;
}

export function AirQualityView({
  locations,
  selectedLocation,
  displayLocationName,
  onSelectLocation,
}: AirQualityViewProps) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <AqiOverviewCard
          location={selectedLocation}
          displayLocationName={displayLocationName}
        />
        <AqiTrendChart
          data={selectedLocation.hourlyTrend}
          trendSummary={selectedLocation.trendSummary}
        />
      </div>

      <PollutantGrid pollutants={selectedLocation.pollutants} />

      <section className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
              Compare Sample Scenarios
            </span>
            <h2 className="mt-1 font-[Manrope,sans-serif] text-[18px] font-bold text-[#1d302e]">
              Switch between demo cities
            </h2>
          </div>
          <span className="text-[11px] text-[#7c8a84]">
            Illustrative city scenarios · Click any card to inspect
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {locations.map((loc) => {
            const meta = getAqiCategoryMeta(loc.aqi);
            const active = loc.id === selectedLocation.id;
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => onSelectLocation(loc.id)}
                className={cn(
                  'rounded-xl border p-4 text-left transition-all',
                  active
                    ? 'border-[#205d49] bg-[#f3f9f5] ring-1 ring-[#205d49]'
                    : 'border-[#e8eeea] bg-[#fafcfa] hover:border-[#cfdcd3]',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#1d302e]">
                    <MapPin size={13} className="text-[#2e765d]" />
                    {loc.name}
                  </span>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <strong className="font-[Manrope,sans-serif] text-[24px] font-extrabold text-[#1d302e]">
                    {loc.aqi}
                  </strong>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                    style={{ backgroundColor: meta.bgTint, color: meta.color }}
                  >
                    {meta.category}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-[#74837d]">{loc.seasonNote}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
        <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
          Reference Guide
        </span>
        <h2 className="mt-1 font-[Manrope,sans-serif] text-[18px] font-bold text-[#1d302e]">
          AQI Category Reference ({selectedLocation.aqiScale})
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
  location: DemoLocationSnapshot;
  displayLocationName: string;
  onOpenDrawer: () => void;
}

export function InsightsView({
  location,
  displayLocationName,
  onOpenDrawer,
}: InsightsViewProps) {
  return (
    <div className="space-y-5">
      <AiInsightCard
        insight={location.aiInsight}
        locationName={displayLocationName}
        onExplore={onOpenDrawer}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#2e765d]">
            <Sparkles size={14} />
            <span>Demo Scenario Drivers</span>
          </div>
          <h2 className="mt-1.5 font-[Manrope,sans-serif] text-[18px] font-bold text-[#1d302e]">
            Why the {displayLocationName} sample behaves this way
          </h2>
          <ul className="mt-4 space-y-3">
            {location.aiInsight.drivers.map((driver) => (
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
            How Phase 2 Gemini insights will work
          </h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-[#5c6c65]">
            AirAware separates pollution measurement from AI reasoning. Gemini never fabricates
            current AQI numbers; instead, it interprets verified provider readings alongside your
            household routine preferences.
          </p>
          <div className="mt-4 space-y-2.5 rounded-xl border border-[#e1ede4] bg-[#f4faf6] p-4 text-[12px] text-[#354740]">
            <div>
              <strong>1. Verified AQI Input:</strong> Live station readings + pollutant mix (Phase 2).
            </div>
            <div>
              <strong>2. Household Context:</strong> Commute mode, indoor filtration, sensitive ages.
            </div>
            <div>
              <strong>3. Explainable Guidance:</strong> Plain-language routine options with clear reasoning.
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenDrawer}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#205d49] px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#174636]"
          >
            <Sparkles size={15} />
            <span>Open Interactive Demo Explorer</span>
          </button>
        </section>
      </div>
    </div>
  );
}

interface RecommendationsViewProps {
  recommendations: readonly RecommendationItem[];
  checklistActions: readonly ChecklistAction[];
  completedIds: readonly string[];
  onToggleChecklist: (id: string) => void;
  onResetChecklist: () => void;
}

export function RecommendationsView({
  recommendations,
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
      <RecommendationSection items={recommendations} />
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
            PHASE 1 DEMO CONTENT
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

export function SettingsView() {
  const phase2Items = [
    {
      icon: CloudCog,
      title: 'Live Air-Quality Data Provider',
      status: 'Coming in Phase 2',
      description:
        'Provider-independent adapter for real station readings, timestamps, units, and geospatial search.',
    },
    {
      icon: Sparkles,
      title: 'Gemini Personalized Assistant',
      status: 'Coming in Phase 2',
      description:
        'Explains verified pollutant conditions and adapts daily schedules without inventing AQI numbers.',
    },
    {
      icon: Database,
      title: 'Supabase Profiles & Routine Persistence',
      status: 'Coming in Phase 2',
      description:
        'Saves household preferences, sensitive-member profiles, and completed impact streaks across devices.',
    },
    {
      icon: Shield,
      title: 'Authentication & Privacy Controls',
      status: 'Coming in Phase 2',
      description:
        'Optional family workspace accounts with transparent data-retention controls.',
    },
  ];

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
              Workspace Configuration
            </span>
            <h2 className="mt-1 font-[Manrope,sans-serif] text-[19px] font-bold text-[#1d302e]">
              Phase 1 Demo Environment
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf4ee] px-3 py-1 text-[11px] font-bold text-[#205d49]">
            <Clock size={13} />
            <span>No external API keys required</span>
          </span>
        </div>
        <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-[#65756f]">
          You are running the Phase 1 foundation of AirAware. All air-quality values, trends, and
          insights use structured local demo data so the interface can be explored offline or before
          live keys are configured.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {phase2Items.map(({ icon: Icon, title, status, description }) => (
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
                <span className="rounded-md bg-[#fff4ec] px-2 py-0.5 text-[10px] font-bold text-[#b7663c]">
                  {status}
                </span>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-[#65756f]">{description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
