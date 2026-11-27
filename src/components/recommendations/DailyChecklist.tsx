'use client';

import { Check, RotateCcw } from 'lucide-react';
import { calculateChecklistProgress } from '@/lib/aqi-utils';
import { cn } from '@/lib/utils';
import type { ChecklistAction } from '@/types/air-quality';

interface DailyChecklistProps {
  actions: readonly ChecklistAction[];
  completedIds: readonly string[];
  onToggle: (id: string) => void;
  onReset: () => void;
}

export function DailyChecklist({
  actions,
  completedIds,
  onToggle,
  onReset,
}: DailyChecklistProps) {
  const progress = calculateChecklistProgress(actions, completedIds);

  return (
    <section
      aria-labelledby="daily-checklist-heading"
      className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
            Daily Action Checklist
          </span>
          <h2
            id="daily-checklist-heading"
            className="mt-1 font-[Manrope,sans-serif] text-[19px] font-bold tracking-[-0.02em] text-[#1d302e]"
          >
            Your cleaner-air routine
          </h2>
          <p className="mt-0.5 text-[12px] text-[#7b8985]">
            Track practical household steps for today. Saved locally in your browser session.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="min-w-[150px]">
            <div className="flex items-baseline justify-between text-[11.5px]">
              <span className="font-medium text-[#6b7a74]">Progress</span>
              <span className="font-[Manrope,sans-serif] font-bold text-[#205d49]">
                {progress.completedCount} / {progress.totalCount} ({progress.percentage}%)
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress.percentage}
              aria-label="Daily checklist completion"
              className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#e8efea]"
            >
              <div
                className="h-full rounded-full bg-[#2e765d] transition-all duration-300"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onReset}
            disabled={progress.completedCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2eae4] bg-white px-3 py-2 text-[11.5px] font-semibold text-[#485952] transition-colors hover:bg-[#f5f8f5] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw size={13} />
            <span>Reset checklist</span>
          </button>
        </div>
      </div>

      <ul className="mt-4 space-y-2.5">
        {actions.map((action) => {
          const checked = completedIds.includes(action.id);
          return (
            <li key={action.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => onToggle(action.id)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors',
                  checked
                    ? 'border-[#cfe2d5] bg-[#f4faf6]'
                    : 'border-[#e8eeea] bg-white hover:border-[#d3e2d7]',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors',
                    checked
                      ? 'border-[#205d49] bg-[#205d49] text-white'
                      : 'border-[#c8d4cc] bg-white text-transparent',
                  )}
                >
                  <Check size={13} />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      'block text-[13px] font-semibold',
                      checked
                        ? 'text-[#6c7d76] line-through'
                        : 'text-[#1d302e]',
                    )}
                  >
                    {action.title}
                  </span>
                  <span className="mt-0.5 block text-[11.5px] text-[#76857f]">
                    {action.category} · {action.estimatedTime} — {action.impactSummary}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
