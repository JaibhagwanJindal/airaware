import { getAqiCategoryMeta } from '@/lib/aqi-utils';

interface AqiGaugeProps {
  value: number | null;
  scaleLabel: string;
}

export function AqiGauge({ value, scaleLabel }: AqiGaugeProps) {
  const hasValue = value !== null && Number.isFinite(value);
  const clamped = hasValue ? Math.max(0, Math.min(500, Math.round(value))) : 0;
  const meta = getAqiCategoryMeta(clamped);
  const ratio = hasValue ? clamped / 500 : 0;
  const angle = ratio * 180;
  const rad = (angle * Math.PI) / 180;
  const radius = 100;
  const centerX = 130;
  const centerY = 124;
  const markerX = centerX - radius * Math.cos(rad);
  const markerY = centerY - radius * Math.sin(rad);

  return (
    <div
      className="relative mx-auto w-full max-w-[248px] select-none"
      aria-label={
        hasValue ? `AQI ${clamped} (${meta.category})` : 'AQI unavailable'
      }
    >
      <svg
        viewBox="0 0 260 144"
        role="img"
        aria-hidden="true"
        className="block w-full overflow-visible"
      >
        <path
          d={`M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${centerX + radius} ${centerY}`}
          fill="none"
          stroke="#e8efeb"
          strokeWidth="16"
          strokeLinecap="round"
        />
        {hasValue && (
          <>
            <path
              d={`M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${centerX + radius} ${centerY}`}
              fill="none"
              stroke={meta.color}
              strokeWidth="16"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${Math.max(2, ratio * 100)} 100`}
            />
            <circle
              cx={markerX}
              cy={markerY}
              r="7.5"
              fill="#ffffff"
              stroke={meta.color}
              strokeWidth="4"
            />
          </>
        )}
      </svg>

      <div className="pointer-events-none absolute inset-x-0 bottom-2 flex flex-col items-center justify-end text-center">
        <div className="font-[Manrope,sans-serif] text-[38px] font-extrabold leading-none tracking-[-0.04em] text-[#1d302e]">
          {hasValue ? clamped : '—'}
        </div>
        <div className="mt-1.5 max-w-[165px] truncate text-[10.5px] font-semibold text-[#6b7a74]">
          {scaleLabel}
        </div>
      </div>
    </div>
  );
}
