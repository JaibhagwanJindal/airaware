'use client';

import { ArrowDownRight, Info } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getAqiCategoryMeta } from '@/lib/aqi-utils';
import type { HourlyAqiPoint } from '@/types/air-quality';

interface AqiTrendChartProps {
  data: readonly HourlyAqiPoint[];
  trendSummary: string;
  dataLabel?: string;
  rangeLabel?: string;
  footerLabel?: string;
}

interface CustomTooltipPayloadItem {
  payload: HourlyAqiPoint;
}

function TrendTooltip({
  active,
  payload,
  dataLabel,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  dataLabel: string;
}) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const point = payload[0].payload;
  const meta = getAqiCategoryMeta(point.aqi);

  return (
    <div className="rounded-xl border border-[#e3eae5] bg-white px-3 py-2.5 shadow-md">
      <div className="text-[11px] font-bold text-[#1d302e]">
        {point.time} · {dataLabel}
      </div>
      <div className="mt-1 flex items-center gap-2 text-[12px]">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: meta.color }}
          aria-hidden="true"
        />
        <span className="font-bold text-[#1d302e]">AQI {point.aqi}</span>
        <span className="text-[#6b7a74]">({meta.category})</span>
      </div>
      <div className="mt-0.5 text-[11px] text-[#7c8a84]">
        PM2.5: {point.pm25} µg/m³
      </div>
    </div>
  );
}

export function AqiTrendChart({
  data,
  trendSummary,
  dataLabel = 'Demo curve',
  rangeLabel = '6 AM – 10 PM',
  footerLabel = 'Sample pattern · Not a live forecast',
}: AqiTrendChartProps) {
  return (
    <article className="flex flex-col rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
            Hourly AQI Trends
          </span>
          <h2 className="mt-1 font-[Manrope,sans-serif] text-[19px] font-bold tracking-[-0.02em] text-[#1d302e]">
            Daily air quality curve
          </h2>
        </div>
        <span
          title="Hourly AQI trend"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#f3f7f4] px-2.5 py-1 text-[10.5px] font-medium text-[#5c6b64]"
        >
          <Info size={12} />
          <span>{dataLabel}</span>
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between text-[11.5px] text-[#6d7c76]">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#2e765d]" aria-hidden="true" />
          <span>Hourly AQI (0–500 Scale)</span>
        </span>
        <span className="text-[10.5px] text-[#8b9691]">{rangeLabel}</span>
      </div>

      {data.length === 0 ? (
        <div className="mt-4 flex h-[210px] items-center justify-center rounded-xl border border-dashed border-[#dce5de] bg-[#fafcfa] p-4 text-center text-[12px] text-[#7b8985]">
          Hourly trend data is unavailable for this selection.
        </div>
      ) : (
        <div className="mt-3 h-[210px] w-full flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={[...data]}
              margin={{ top: 12, right: 16, left: -12, bottom: 4 }}
            >
              <defs>
                <linearGradient id="aqiAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2e765d" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#2e765d" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#edf1ee" strokeDasharray="3 4" vertical={false} />
              <XAxis
                dataKey="time"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#7c8a84', fontSize: 11 }}
                tickMargin={6}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#7c8a84', fontSize: 11 }}
                domain={[0, 'dataMax + 40']}
                width={38}
              />
              <Tooltip content={<TrendTooltip dataLabel={dataLabel} />} />
              <Area
                type="monotone"
                dataKey="aqi"
                stroke="#205d49"
                strokeWidth={2.5}
                fill="url(#aqiAreaFill)"
                activeDot={{ r: 5, fill: '#205d49', stroke: '#ffffff', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#edf2ee] pt-3 text-[11.5px]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#2e765d]">
          <ArrowDownRight size={15} />
          <span>{trendSummary}</span>
        </span>
        <span className="text-[#8b9691]">{footerLabel}</span>
      </div>
    </article>
  );
}
