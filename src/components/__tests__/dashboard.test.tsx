import { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AiInsightCard } from '@/components/dashboard/AiInsightCard';
import { PollutantGrid } from '@/components/dashboard/PollutantGrid';
import { DailyChecklist } from '@/components/recommendations/DailyChecklist';
import { RecommendationSection } from '@/components/recommendations/RecommendationSection';
import {
  demoChecklistActions,
  demoLocations,
  demoRecommendations,
} from '@/lib/demo-data';

function ChecklistHarness() {
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  return (
    <DailyChecklist
      actions={demoChecklistActions}
      completedIds={completedIds}
      onToggle={(id) =>
        setCompletedIds((prev) =>
          prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        )
      }
      onReset={() => setCompletedIds([])}
    />
  );
}

describe('DailyChecklist component', () => {
  it('toggles tasks, updates progress, and resets all tasks', () => {
    render(<ChecklistHarness />);

    const progress = screen.getByRole('progressbar', {
      name: /daily checklist completion/i,
    });
    expect(progress).toHaveAttribute('aria-valuenow', '0');

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(demoChecklistActions.length);

    fireEvent.click(checkboxes[0]);
    expect(checkboxes[0]).toHaveAttribute('aria-checked', 'true');
    expect(progress).toHaveAttribute('aria-valuenow', '20');

    fireEvent.click(checkboxes[1]);
    expect(progress).toHaveAttribute('aria-valuenow', '40');

    const resetBtn = screen.getByRole('button', { name: /reset checklist/i });
    fireEvent.click(resetBtn);
    expect(progress).toHaveAttribute('aria-valuenow', '0');
    expect(checkboxes[0]).toHaveAttribute('aria-checked', 'false');
  });
});

describe('RecommendationSection component', () => {
  it('filters cards when switching category tabs', () => {
    render(<RecommendationSection items={demoRecommendations} />);

    const tablist = screen.getByRole('tablist', { name: /recommendation categories/i });
    const travelTab = within(tablist).getByRole('tab', { name: 'Travel' });

    fireEvent.click(travelTab);
    expect(travelTab).toHaveAttribute('aria-selected', 'true');

    const expectedTravelTitles = demoRecommendations
      .filter((r) => r.category === 'Travel')
      .map((r) => r.title);

    for (const title of expectedTravelTitles) {
      expect(screen.getByText(title)).toBeInTheDocument();
    }

    const outdoorTitle = demoRecommendations.find(
      (r) => r.category === 'Outdoor Activities',
    )?.title;
    if (outdoorTitle) {
      expect(screen.queryByText(outdoorTitle)).not.toBeInTheDocument();
    }
  });
});

describe('PollutantGrid and AiInsightCard components', () => {
  it('renders all 6 pollutant cards and labels missing readings as Not available', () => {
    const sample = demoLocations[0].pollutants.map((p, idx) =>
      idx === 3
        ? { ...p, value: null, status: 'Unavailable' as const }
        : p,
    );
    render(<PollutantGrid pollutants={sample} />);

    for (const pollutant of sample) {
      expect(screen.getByText(pollutant.code)).toBeInTheDocument();
    }
    expect(screen.getByText('Not available')).toBeInTheDocument();
  });

  it('triggers Explore AI Insights callback when clicked', () => {
    const onExplore = vi.fn();
    const sample = demoLocations[0];
    render(
      <AiInsightCard
        badgeLabel={`Demo · ${sample.name}`}
        summaryText={sample.aiInsight.summary}
        onExplore={onExplore}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /explore ai insights/i }));
    expect(onExplore).toHaveBeenCalledTimes(1);
  });
});
