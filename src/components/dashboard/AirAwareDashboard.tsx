'use client';

import { useState } from 'react';
import { Calendar } from 'lucide-react';
import type {
  ChecklistAction,
  CommunityInitiative,
  DemoLocationSnapshot,
  EducationNote,
  NavSectionId,
  RecommendationItem,
} from '@/types/air-quality';
import { AqiTrendChart } from '../charts/AqiTrendChart';
import { Sidebar } from '../layout/Sidebar';
import { TopNav } from '../layout/TopNav';
import { DailyChecklist } from '../recommendations/DailyChecklist';
import { RecommendationSection } from '../recommendations/RecommendationSection';
import { AiInsightCard } from './AiInsightCard';
import { AiInsightDrawer } from './AiInsightDrawer';
import { AqiOverviewCard } from './AqiOverviewCard';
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

export function AirAwareDashboard({
  locations,
  recommendations,
  checklistActions,
  initiatives,
  educationNotes,
}: AirAwareDashboardProps) {
  const [activeNav, setActiveNav] = useState<NavSectionId>('overview');
  const [selectedLocationId, setSelectedLocationId] = useState<string>(
    locations[0]?.id ?? 'new-delhi',
  );
  const [customLocationLabel, setCustomLocationLabel] = useState<string | null>(null);
  const [completedChecklistIds, setCompletedChecklistIds] = useState<string[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [insightsOpen, setInsightsOpen] = useState(false);

  const selectedLocation =
    locations.find((loc) => loc.id === selectedLocationId) ?? locations[0];
  const displayLocationName = customLocationLabel ?? selectedLocation.name;

  const handleSelectLocation = (id: string) => {
    setSelectedLocationId(id);
    setCustomLocationLabel(null);
  };

  const handleToggleChecklist = (id: string) => {
    setCompletedChecklistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleResetChecklist = () => {
    setCompletedChecklistIds([]);
  };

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
          locations={locations}
          selectedLocation={selectedLocation}
          customLocationLabel={customLocationLabel}
          onSelectLocation={handleSelectLocation}
          onSetCustomLocation={setCustomLocationLabel}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigateSettings={() => setActiveNav('settings')}
        />

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-7 sm:py-7">
          {/* Header Banner */}
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#2e765d]">
                <span
                  className="h-2 w-2 rounded-full bg-[#4da474] ring-4 ring-[#e3f2e8]"
                  aria-hidden="true"
                />
                <span>Daily Environmental Intelligence · Demo Mode</span>
              </div>
              <h1 className="mt-2 font-[Manrope,sans-serif] text-[28px] font-extrabold tracking-[-0.03em] text-[#1d302e] sm:text-[34px]">
                Breathe a little <span className="text-[#2e765d]">smarter.</span>
              </h1>
              <p className="mt-1 text-[13.5px] text-[#6d7c76]">
                Illustrative air-quality snapshot and practical routine planning for{' '}
                <strong className="font-semibold text-[#33463f]">{displayLocationName}</strong>.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl border border-[#e3eae5] bg-white px-3.5 py-2 text-[12px] font-medium text-[#4a5b54]">
              <Calendar size={15} className="text-[#2e765d]" />
              <span>Phase 1 Prototype · Sample Dataset</span>
            </div>
          </div>

          {/* Active Section Content */}
          {activeNav === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.12fr_0.88fr]">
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

              <AiInsightCard
                insight={selectedLocation.aiInsight}
                locationName={displayLocationName}
                onExplore={() => setInsightsOpen(true)}
              />

              <RecommendationSection items={recommendations} />

              <DailyChecklist
                actions={checklistActions}
                completedIds={completedChecklistIds}
                onToggle={handleToggleChecklist}
                onReset={handleResetChecklist}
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
              locations={locations}
              selectedLocation={selectedLocation}
              displayLocationName={displayLocationName}
              onSelectLocation={handleSelectLocation}
            />
          )}

          {activeNav === 'insights' && (
            <InsightsView
              location={selectedLocation}
              displayLocationName={displayLocationName}
              onOpenDrawer={() => setInsightsOpen(true)}
            />
          )}

          {activeNav === 'recommendations' && (
            <RecommendationsView
              recommendations={recommendations}
              checklistActions={checklistActions}
              completedIds={completedChecklistIds}
              onToggleChecklist={handleToggleChecklist}
              onResetChecklist={handleResetChecklist}
            />
          )}

          {activeNav === 'community' && (
            <CommunityView
              initiatives={initiatives}
              educationNotes={educationNotes}
              onOpenInsights={() => setInsightsOpen(true)}
            />
          )}

          {activeNav === 'settings' && <SettingsView />}
        </main>

        <footer className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-2 border-t border-[#e7ede8] px-4 py-4 text-[11.5px] text-[#7c8a84] sm:px-7">
          <span>AirAware · Urban Air Quality Assistant</span>
          <span>Phase 1 Foundation · Illustrative demo data (live AQI &amp; Gemini connect in Phase 2)</span>
        </footer>
      </div>

      <AiInsightDrawer
        open={insightsOpen}
        onClose={() => setInsightsOpen(false)}
        location={selectedLocation}
        displayLocationName={displayLocationName}
      />
    </div>
  );
}
