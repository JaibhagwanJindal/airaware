'use client';

import { useMemo, useState } from 'react';
import {
  ChevronDown,
  Home,
  Sparkles,
  Sun,
  TrainFront,
  Wind,
} from 'lucide-react';
import { filterRecommendationsByCategory } from '@/lib/aqi-utils';
import { RECOMMENDATION_CATEGORIES } from '@/lib/demo-data';
import { cn } from '@/lib/utils';
import type {
  PriorityLevel,
  RecommendationCategory,
  RecommendationItem,
} from '@/types/air-quality';

interface RecommendationSectionProps {
  items: readonly RecommendationItem[];
  sourceBadge?: string;
}

const priorityClasses: Record<PriorityLevel, string> = {
  High: 'bg-[#fff1ea] text-[#b45a2d] border-[#f4d4c2]',
  Medium: 'bg-[#fdf6e7] text-[#9b6a1b] border-[#f0dfb8]',
  Low: 'bg-[#edf5ef] text-[#205d49] border-[#d3e5d7]',
};

function CategoryIcon({ category }: { category: RecommendationCategory }) {
  switch (category) {
    case 'Outdoor Activities':
      return <Sun size={17} />;
    case 'Indoor Protection':
      return <Wind size={17} />;
    case 'Travel':
      return <TrainFront size={17} />;
    case 'Home Environment':
      return <Home size={17} />;
  }
}

export function RecommendationSection({
  items,
  sourceBadge = 'Sample Routine Guidance',
}: RecommendationSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | RecommendationCategory
  >('All');

  const filtered = useMemo(
    () => filterRecommendationsByCategory(items, selectedCategory),
    [items, selectedCategory],
  );

  const tabs: Array<'All' | RecommendationCategory> = [
    'All',
    ...RECOMMENDATION_CATEGORIES,
  ];

  return (
    <section
      aria-labelledby="recommendations-heading"
      className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
            Personalized Recommendations · {sourceBadge}
          </span>
          <h2
            id="recommendations-heading"
            className="mt-1 font-[Manrope,sans-serif] text-[19px] font-bold tracking-[-0.02em] text-[#1d302e]"
          >
            Practical everyday adjustments
          </h2>
          <p className="mt-0.5 text-[12px] text-[#7b8985]">
            Informational guidance tailored by routine category — not medical advice.
          </p>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Recommendation categories"
        className="mt-4 flex flex-wrap gap-2"
      >
        {tabs.map((tab) => {
          const active = selectedCategory === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(tab)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-[12px] transition-colors',
                active
                  ? 'border-[#205d49] bg-[#eaf4ee] font-bold text-[#1d5643]'
                  : 'border-[#e3eae5] bg-white font-medium text-[#64746e] hover:bg-[#f7faf8]',
              )}
            >
              {tab}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {filtered.map((item) => (
          <article
            key={item.id}
            className="flex flex-col rounded-xl border border-[#e8eeea] bg-[#fcfdfc] p-4 transition-colors hover:border-[#d3e2d7]"
          >
            <div className="flex items-start gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#eef5f0] text-[#205d49]">
                <CategoryIcon category={item.category} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7c8a84]">
                    {item.category}
                  </span>
                  <span
                    className={cn(
                      'rounded-md border px-2 py-0.5 text-[10px] font-bold',
                      priorityClasses[item.priority],
                    )}
                  >
                    {item.priority} priority
                  </span>
                </div>
                <h3 className="mt-1 font-[Manrope,sans-serif] text-[14px] font-bold text-[#1d302e]">
                  {item.title}
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-[#65756f]">
                  {item.description}
                </p>
              </div>
            </div>

            <details className="group mt-3 border-t border-[#edf2ee] pt-2.5 text-[11.5px]">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 font-semibold text-[#205d49]">
                <span>Why this helps</span>
                <ChevronDown
                  size={14}
                  className="transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="mt-2 leading-relaxed text-[#5c6c65]">
                {item.whyItHelps}
              </p>
              <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-[#eef6f0] p-2.5 text-[11px] leading-relaxed text-[#1f5944]">
                <Sparkles size={13} className="mt-0.5 shrink-0" />
                <span>{item.impactNote}</span>
              </div>
            </details>
          </article>
        ))}
      </div>
    </section>
  );
}
