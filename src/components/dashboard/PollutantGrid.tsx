import { cn, formatPollutantValue } from '@/lib/utils';
import type { PollutantReading, PollutantStatus } from '@/types/air-quality';

interface PollutantGridProps {
  pollutants: readonly PollutantReading[];
}

const statusStyles: Record<
  PollutantStatus,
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
};

export function PollutantGrid({ pollutants }: PollutantGridProps) {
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
            Six tracked pollutants (sample values)
          </h2>
        </div>
        <span className="text-[11px] text-[#7c8a84]">
          Illustrative concentrations · Not live exposure readings
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {pollutants.map((item) => {
          const style = statusStyles[item.status];
          return (
            <div
              key={item.code}
              className="rounded-xl border border-[#ebf0ec] bg-[#fafcfa] p-3.5 transition-colors hover:border-[#d7e3da]"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-[Manrope,sans-serif] text-[13.5px] font-bold text-[#1d302e]">
                    {item.code}
                  </span>
                  <span className="ml-1.5 text-[11px] text-[#7b8985]">
                    {item.name}
                  </span>
                </div>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[10px] font-bold',
                    style.badge,
                  )}
                >
                  {item.status}
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline gap-1">
                <strong className="font-[Manrope,sans-serif] text-[22px] font-extrabold tracking-tight text-[#1d302e]">
                  {formatPollutantValue(item.value)}
                </strong>
                <span className="text-[11.5px] font-medium text-[#7c8a84]">
                  {item.unit}
                </span>
              </div>

              <div
                className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e6ece7]"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${item.indicatorPercent}%`,
                    backgroundColor: style.bar,
                  }}
                />
              </div>

              <p className="mt-2 text-[11px] text-[#6d7c76]">{item.contextLabel}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
