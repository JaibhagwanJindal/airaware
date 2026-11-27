import { RefreshCw } from 'lucide-react';
import { AQI_SCALE_BANDS, getAqiCategoryMeta } from '@/lib/aqi-utils';
import { cn } from '@/lib/utils';
import type { DemoLocationSnapshot } from '@/types/air-quality';
import { AqiGauge } from './AqiGauge';

interface AqiOverviewCardProps {
  location: DemoLocationSnapshot;
  displayLocationName: string;
}

export function AqiOverviewCard({ location, displayLocationName }: AqiOverviewCardProps) {
  const meta = getAqiCategoryMeta(location.aqi);

  return (
    <article className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
            Current Air Quality · {displayLocationName}
          </span>
          <h2 className="mt-1 font-[Manrope,sans-serif] text-[19px] font-bold tracking-[-0.02em] text-[#1d302e]">
            Today&apos;s air snapshot
          </h2>
        </div>
        <span className="rounded-md bg-[#fff4ec] px-2 py-1 text-[10px] font-bold tracking-wide text-[#b7663c]">
          DEMO DATA
        </span>
      </div>

      <div className="mt-4 grid items-center gap-5 sm:grid-cols-[minmax(190px,0.9fr)_1.1fr]">
        <AqiGauge value={location.aqi} scaleLabel={location.aqiScale} />

        <div>
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11.5px] font-bold"
            style={{
              backgroundColor: meta.bgTint,
              borderColor: meta.borderTint,
              color: meta.color,
            }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: meta.color }}
              aria-hidden="true"
            />
            <span>{meta.category}</span>
            <span className="opacity-75">· {meta.healthStatus}</span>
          </div>

          <h3 className="mt-3 font-[Manrope,sans-serif] text-[16px] font-bold leading-snug text-[#1d302e]">
            {location.headline}
          </h3>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#6b7a74]">
            {location.description}
          </p>

          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#84918c]">
            <RefreshCw size={12} className="shrink-0" />
            <span>{location.updatedLabel}</span>
          </div>
        </div>
      </div>

      {/* 6-tier AQI Scale legend */}
      <div className="mt-5 border-t border-[#edf2ee] pt-4">
        <div className="mb-2 flex items-center justify-between text-[10.5px] text-[#7b8985]">
          <span className="font-semibold text-[#54635d]">Demo AQI Scale ({location.aqiScale})</span>
          <span>6-band reference</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          {AQI_SCALE_BANDS.map((band) => {
            const isCurrent = band.category === meta.category;
            return (
              <div
                key={band.category}
                className={cn(
                  'rounded-lg border px-2 py-1.5 text-center transition-colors',
                  isCurrent ? 'ring-1 ring-offset-1' : 'opacity-80',
                )}
                style={{
                  backgroundColor: band.bgTint,
                  borderColor: band.borderTint,
                  ...(isCurrent ? { boxShadow: `0 0 0 1px ${band.color}` } : {}),
                }}
              >
                <div
                  className="truncate text-[10.5px] font-bold"
                  style={{ color: band.color }}
                >
                  {band.category}
                </div>
                <div className="text-[9.5px] text-[#6d7c76]">{band.rangeLabel}</div>
              </div>
            );
          })}
        </div>
      </div>
    </article>
  );
}
