import { cn, formatPollutantValue } from '@/lib/utils';
import type { PollutantCode } from '@/types/air-quality';

export interface PollutantDisplayItem {
  code: PollutantCode;
  name: string;
  value: number | null;
  unit: string;
  status: 'Good' | 'Moderate' | 'Elevated' | 'High' | 'Unavailable';
  contextLabel: string;
  indicatorPercent: number;
}

interface PollutantGridProps {
  pollutants: readonly PollutantDisplayItem[];
  subtitle?: string;
  isLoading?: boolean;
}

const statusStyles: Record<
  PollutantDisplayItem['status'],
  { badge: string; bar: string }
> = {
  Good: {
    badge: 'bg-[#eaf5ee] text-[#1f7a5a]',
    bar: '#2e765d',
  },
  Moderate: {
    badge: 'bg-[#fdf6e7] text-[#a5711c]',
    bar: '#c98e2b',
  },
  Elevated: {
    badge: 'bg-[#fff2ea] text-[#b75c2e]',
    bar: '#df7844',
  },
  High: {
    badge: 'bg-[#fdeceb] text-[#b03c32]',
    bar: '#c84a3e',
  },
  Unavailable: {
    badge: 'bg-[#f1f4f2] text-[#6d7c76]',
    bar: '#cbd5cf',
  },
};

export function PollutantGrid({
  pollutants,
  subtitle = 'Current concentrations · Not medical exposure advice',
  isLoading = false,
}: PollutantGridProps) {
  return (
    <section
      aria-labelledby="pollutant-breakdown-heading"
      className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
            Pollutant Breakdown
          </span>
          <h2
            id="pollutant-breakdown-heading"
            className="mt-1 font-[Manrope,sans-serif] text-[18px] font-bold tracking-[-0.02em] text-[#1d302e]"
          >
            Six tracked pollutants
          </h2>
        </div>
        <span className="text-[11px] text-[#7c8a84]">{subtitle}</span>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[118px] animate-pulse rounded-xl border border-[#ebf0ec] bg-[#f6f9f7]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pollutants.map((item) => {
            const style = statusStyles[item.status];
            const isAvailable =
              item.value !== null && Number.isFinite(item.value);
            return (
              <div
                key={item.code}
                className="rounded-xl border border-[#ebf0ec] bg-[#fafcfa] p-3.5 transition-colors hover:border-[#d7e3da]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-[Manrope,sans-serif] text-[13.5px] font-bold text-[#1d302e]">
                      {item.code}
                    </span>
                    <span className="ml-1.5 text-[11px] text-[#7b8985]">
                      {item.name}
                    </span>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold',
                      style.badge,
                    )}
                  >
                    {item.status}
                  </span>
                </div>

                <div className="mt-2.5 flex items-baseline gap-1.5">
                  {isAvailable ? (
                    <>
                      <strong className="font-[Manrope,sans-serif] text-[22px] font-extrabold tracking-tight text-[#1d302e]">
                        {formatPollutantValue(item.value as number)}
                      </strong>
                      <span className="text-[11.5px] font-medium text-[#7c8a84]">
                        {item.unit}
                      </span>
                    </>
                  ) : (
                    <span className="text-[13px] font-semibold text-[#7b8985]">
                      Not available
                    </span>
                  )}
                </div>

                <div
                  className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e6ece7]"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${isAvailable ? item.indicatorPercent : 0}%`,
                      backgroundColor: style.bar,
                    }}
                  />
                </div>

                <p className="mt-2 text-[11px] text-[#6d7c76]">
                  {item.contextLabel}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
