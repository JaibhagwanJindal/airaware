import { getAqiCategoryMeta } from '@/lib/aqi-utils';

interface AqiGaugeProps {
  value: number;
  scaleLabel: string;
}

export function AqiGauge({ value, scaleLabel }: AqiGaugeProps) {
  const clamped = Math.max(0, Math.min(500, Math.round(value)));
  const meta = getAqiCategoryMeta(clamped);
  const angle = (clamped / 500) * 180;
  const rad = (angle * Math.PI) / 180;
  const pointerX = 130 - 74 * Math.cos(rad);
  const pointerY = 126 - 74 * Math.sin(rad);

  return (
    <div className="relative mx-auto w-full max-w-[240px]" aria-label={`Demo AQI ${clamped} (${meta.category})`}>
      <svg viewBox="0 0 260 148" role="img" aria-hidden="true" className="block w-full">
        <path
          d="M 28 126 A 102 102 0 0 1 232 126"
          fill="none"
          stroke="#e9efeb"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M 28 126 A 102 102 0 0 1 232 126"
          fill="none"
          stroke={meta.color}
          strokeWidth="18"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${Math.min(100, (clamped / 500) * 100)} 100`}
        />
        <line
          x1="130"
          y1="126"
          x2={pointerX}
          y2={pointerY}
          stroke="#1c3030"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="130" cy="126" r="6.5" fill="#1c3030" />
      </svg>
      <div className="absolute inset-x-0 bottom-1.5 text-center">
        <div className="font-[Manrope,sans-serif] text-[36px] font-extrabold leading-none tracking-[-0.04em] text-[#1d302e]">
          {clamped}
        </div>
        <div className="mt-1 text-[10.5px] font-medium text-[#7b8985]">
          {scaleLabel}
        </div>
      </div>
    </div>
  );
}
