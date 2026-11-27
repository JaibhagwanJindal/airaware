import { AlertCircle, RefreshCw } from 'lucide-react';
import { AQI_SCALE_BANDS, getAqiCategoryMeta } from '@/lib/aqi-utils';
import { cn } from '@/lib/utils';
import type { AqiCategory, PollutantCode } from '@/types/air-quality';
import { AqiGauge } from './AqiGauge';

export interface AqiOverviewProps {
  locationName: string;
  aqi: number | null;
  aqiCategory: AqiCategory | null;
  aqiScale: string;
  prominentPollutant?: PollutantCode | null;
  headline: string;
  description: string;
  sourceLabel: string;
  sourceBadgeText: string;
  sourceBadgeTone?: 'demo' | 'modelled' | 'live' | 'cached' | 'stale';
  timestampLabel: string;
  limitations?: readonly string[];
  isLoading?: boolean;
}

const badgeToneClasses: Record<
  NonNullable<AqiOverviewProps['sourceBadgeTone']>,
  string
> = {
  demo: 'bg-[#fff4ec] text-[#b7663c]',
  modelled: 'bg-[#eef5fb] text-[#2b5c8a]',
  live: 'bg-[#eaf5ee] text-[#1f7a5a]',
  cached: 'bg-[#f2f5f3] text-[#4b5c55]',
  stale: 'bg-[#fdf6e7] text-[#a5711c]',
};

export function AqiOverviewCard({
  locationName,
  aqi,
  aqiCategory,
  aqiScale,
  prominentPollutant,
  headline,
  description,
  sourceLabel,
  sourceBadgeText,
  sourceBadgeTone = 'demo',
  timestampLabel,
  limitations = [],
  isLoading = false,
}: AqiOverviewProps) {
  const hasAqi = aqi !== null && Number.isFinite(aqi);
  const meta = hasAqi ? getAqiCategoryMeta(aqi) : null;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
              Current Air Quality · {locationName}
            </span>
            <h2 className="mt-1 font-[Manrope,sans-serif] text-[19px] font-bold tracking-[-0.02em] text-[#1d302e]">
              Air quality snapshot
            </h2>
          </div>
          <span
            className={cn(
              'rounded-md px-2.5 py-1 text-[10px] font-bold tracking-wide uppercase',
              badgeToneClasses[sourceBadgeTone],
            )}
          >
            {sourceBadgeText}
          </span>
        </div>

        {isLoading ? (
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="h-[150px] animate-pulse rounded-xl bg-[#f4f7f5]" />
            <div className="space-y-3">
              <div className="h-6 w-40 animate-pulse rounded-full bg-[#f4f7f5]" />
              <div className="h-5 w-full animate-pulse rounded bg-[#f4f7f5]" />
              <div className="h-12 w-full animate-pulse rounded bg-[#f4f7f5]" />
            </div>
          </div>
        ) : (
          <div className="mt-4 grid items-center gap-6 sm:grid-cols-[minmax(200px,0.9fr)_1.1fr]">
            <AqiGauge value={aqi} scaleLabel={aqiScale} />

            <div className="min-w-0">
              {meta ? (
                <div
                  className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-bold"
                  style={{
                    backgroundColor: meta.bgTint,
                    borderColor: meta.borderTint,
                    color: meta.color,
                  }}
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: meta.color }}
                    aria-hidden="true"
                  />
                  <span>{aqiCategory ?? meta.category}</span>
                  <span className="font-semibold opacity-80">
                    · {meta.healthStatus}
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#dce4df] bg-[#f4f7f5] px-3 py-1 text-[11.5px] font-bold text-[#5c6b64]">
                  <AlertCircle size={13} />
                  <span>AQI Unavailable</span>
                </div>
              )}

              <h3 className="mt-3 font-[Manrope,sans-serif] text-[16px] font-bold leading-snug text-[#1d302e]">
                {headline}
              </h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#6b7a74]">
                {description}
              </p>

              <div className="mt-3 space-y-1 text-[11px] text-[#7b8985]">
                <div className="flex items-center gap-1.5">
                  <RefreshCw size={12} className="shrink-0" />
                  <span>{timestampLabel}</span>
                </div>
                <div>
                  Source: <strong className="font-semibold text-[#475851]">{sourceLabel}</strong>
                  {prominentPollutant ? ` · Prominent pollutant: ${prominentPollutant}` : ''}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {limitations.length > 0 && (
        <div className="mt-4 rounded-xl border border-[#edf1ee] bg-[#fafcfa] px-3 py-2 text-[11px] leading-relaxed text-[#687872]">
          {limitations[0]}
        </div>
      )}

      {/* 6-tier AQI Scale legend */}
      <div className="mt-5 border-t border-[#edf2ee] pt-4">
        <div className="mb-2.5 flex items-center justify-between text-[11px] text-[#7b8985]">
          <span className="font-semibold text-[#54635d]">{aqiScale}</span>
          <span>6-band reference</span>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {AQI_SCALE_BANDS.map((band) => {
            const isCurrent = meta !== null && band.category === meta.category;
            return (
              <div
                key={band.category}
                className={cn(
                  'rounded-lg border px-2 py-1.5 text-center transition-colors',
                  isCurrent ? 'font-semibold shadow-2xs' : 'opacity-80',
                )}
                style={{
                  backgroundColor: band.bgTint,
                  borderColor: isCurrent ? band.color : band.borderTint,
                }}
              >
                <div
                  className="truncate text-[10.5px] font-bold"
                  style={{ color: band.color }}
                >
                  {band.category}
                </div>
                <div className="text-[9.5px] text-[#6d7c76]">
                  {band.rangeLabel}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </article>
  );
}
