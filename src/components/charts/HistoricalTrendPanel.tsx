'use client';

import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Calendar, Info } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getAqiCategoryMeta } from '@/lib/aqi-utils';
import { cn } from '@/lib/utils';
import type { AirQualitySeriesResult } from '@/services/air-quality/air-quality.types';

interface HistoricalTrendPanelProps {
  history?: AirQualitySeriesResult;
  forecast?: AirQualitySeriesResult;
  historyLoading?: boolean;
  forecastLoading?: boolean;
  historyError?: string | null;
}

type TrendTab = 'historical-daily' | 'historical-hourly' | 'forecast-hourly';

interface ChartTooltipItem {
  payload: {
    label?: string;
    timeLabel?: string;
    aqi?: number | null;
    avgAqi?: number | null;
    maxAqi?: number | null;
    pm25?: number | null;
    avgPm25?: number | null;
  };
}

function SeriesTooltip({
  active,
  payload,
  mode,
}: {
  active?: boolean;
  payload?: ChartTooltipItem[];
  mode: TrendTab;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  const aqiVal = mode === 'historical-daily' ? item.avgAqi ?? null : item.aqi ?? null;
  const meta = aqiVal !== null ? getAqiCategoryMeta(aqiVal) : null;

  return (
    <div className="rounded-xl border border-[#e3eae5] bg-white px-3 py-2.5 shadow-md">
      <div className="text-[11px] font-bold text-[#1d302e]">
        {mode === 'historical-daily' ? item.label : item.timeLabel}
        {mode === 'forecast-hourly' ? ' · Forecast' : ' · Historical'}
      </div>
      <div className="mt-1 flex items-center gap-2 text-[12px]">
        {meta ? (
          <>
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: meta.color }}
            />
            <span className="font-bold text-[#1d302e]">
              {mode === 'historical-daily' ? `Avg AQI ${aqiVal}` : `AQI ${aqiVal}`}
            </span>
            <span className="text-[#6b7a74]">({meta.category})</span>
          </>
        ) : (
          <span className="text-[#7b8985]">AQI unavailable</span>
        )}
      </div>
      {mode === 'historical-daily' && item.maxAqi !== null && item.maxAqi !== undefined && (
        <div className="mt-0.5 text-[11px] text-[#7c8a84]">
          Peak daily AQI: {item.maxAqi}
        </div>
      )}
      {mode !== 'historical-daily' && item.pm25 !== null && item.pm25 !== undefined && (
        <div className="mt-0.5 text-[11px] text-[#7c8a84]">
          PM2.5: {item.pm25} µg/m³
        </div>
      )}
    </div>
  );
}

export function HistoricalTrendPanel({
  history,
  forecast,
  historyLoading = false,
  forecastLoading = false,
  historyError = null,
}: HistoricalTrendPanelProps) {
  const [tab, setTab] = useState<TrendTab>('historical-daily');

  const isLoading =
    tab === 'forecast-hourly' ? forecastLoading : historyLoading;

  const dailyData = history?.daily.filter((d) => d.avgAqi !== null) ?? [];
  const recentHourlyHistory =
    history?.hourly.filter((h) => h.aqi !== null).slice(-24) ?? [];
  const forecastHourly =
    forecast?.hourly.filter((h) => h.aqi !== null).slice(0, 24) ?? [];

  const comparison = history?.comparison;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
              {tab === 'forecast-hourly'
                ? 'Modelled Forecast (Next 24h)'
                : 'Historical Observations'}
            </span>
            <h2 className="mt-1 font-[Manrope,sans-serif] text-[19px] font-bold tracking-[-0.02em] text-[#1d302e]">
              {tab === 'historical-daily'
                ? '7-day AQI summary'
                : tab === 'historical-hourly'
                  ? 'Recent 24-hour trend'
                  : 'Upcoming 24-hour forecast'}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Trend view selector"
            className="flex rounded-xl border border-[#e3eae5] bg-[#f7faf8] p-0.5 text-[11px]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'historical-daily'}
              onClick={() => setTab('historical-daily')}
              className={cn(
                'rounded-lg px-2.5 py-1 font-semibold transition-colors',
                tab === 'historical-daily'
                  ? 'bg-white text-[#205d49] shadow-2xs'
                  : 'text-[#6c7b75] hover:text-[#1d302e]',
              )}
            >
              7D History
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'historical-hourly'}
              onClick={() => setTab('historical-hourly')}
              className={cn(
                'rounded-lg px-2.5 py-1 font-semibold transition-colors',
                tab === 'historical-hourly'
                  ? 'bg-white text-[#205d49] shadow-2xs'
                  : 'text-[#6c7b75] hover:text-[#1d302e]',
              )}
            >
              24H Past
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'forecast-hourly'}
              onClick={() => setTab('forecast-hourly')}
              className={cn(
                'rounded-lg px-2.5 py-1 font-semibold transition-colors',
                tab === 'forecast-hourly'
                  ? 'bg-white text-[#205d49] shadow-2xs'
                  : 'text-[#6c7b75] hover:text-[#1d302e]',
              )}
            >
              24H Forecast
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#6d7c76]">
          <span className="inline-flex items-center gap-1.5">
            <Calendar size={13} className="text-[#2e765d]" />
            <span>
              {tab === 'forecast-hourly'
                ? 'Modelled forecast · Separated from historical records'
                : 'Historical CPCB AQI archive (UTC)'}
            </span>
          </span>
          {comparison &&
            comparison.deltaAqi !== null &&
            comparison.previousPeriodAvgAqi !== null &&
            tab !== 'forecast-hourly' && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold',
                  comparison.deltaAqi <= 0
                    ? 'bg-[#eaf5ee] text-[#1f7a5a]'
                    : 'bg-[#fff2ea] text-[#b45a2d]',
                )}
              >
                {comparison.deltaAqi <= 0 ? (
                  <ArrowDownRight size={12} />
                ) : (
                  <ArrowUpRight size={12} />
                )}
                <span>
                  {comparison.deltaAqi >= 0 ? '+' : ''}
                  {comparison.deltaAqi} vs prior {comparison.daysCovered - 1}d avg (
                  {comparison.previousPeriodAvgAqi})
                </span>
              </span>
            )}
        </div>

        {isLoading ? (
          <div className="mt-4 h-[215px] animate-pulse rounded-xl bg-[#f4f7f5]" />
        ) : historyError && tab !== 'forecast-hourly' ? (
          <div className="mt-4 flex h-[215px] items-center justify-center rounded-xl border border-dashed border-[#e8d5cc] bg-[#fffaf7] p-4 text-center text-[12px] text-[#9b5432]">
            {historyError}
          </div>
        ) : tab === 'historical-daily' ? (
          dailyData.length === 0 ? (
            <div className="mt-4 flex h-[215px] items-center justify-center rounded-xl border border-dashed border-[#dce5de] bg-[#fafcfa] p-4 text-center text-[12px] text-[#7b8985]">
              Insufficient historical observations to summarize daily trends.
            </div>
          ) : (
            <div className="mt-3 h-[215px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dailyData}
                  margin={{ top: 12, right: 12, left: -12, bottom: 4 }}
                >
                  <CartesianGrid stroke="#edf1ee" strokeDasharray="3 4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#7c8a84', fontSize: 11 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#7c8a84', fontSize: 11 }}
                    width={38}
                  />
                  <Tooltip content={<SeriesTooltip mode={tab} />} />
                  <Bar
                    dataKey="avgAqi"
                    fill="#2e765d"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )
        ) : (
          (() => {
            const series =
              tab === 'historical-hourly' ? recentHourlyHistory : forecastHourly;
            if (series.length === 0) {
              return (
                <div className="mt-4 flex h-[215px] items-center justify-center rounded-xl border border-dashed border-[#dce5de] bg-[#fafcfa] p-4 text-center text-[12px] text-[#7b8985]">
                  Hourly series is unavailable for this location right now.
                </div>
              );
            }
            return (
              <div className="mt-3 h-[215px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={series}
                    margin={{ top: 12, right: 16, left: -12, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id="liveTrendFill" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor={tab === 'forecast-hourly' ? '#d46c3b' : '#2e765d'}
                          stopOpacity={0.22}
                        />
                        <stop
                          offset="95%"
                          stopColor={tab === 'forecast-hourly' ? '#d46c3b' : '#2e765d'}
                          stopOpacity={0.01}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#edf1ee" strokeDasharray="3 4" vertical={false} />
                    <XAxis
                      dataKey="timeLabel"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#7c8a84', fontSize: 10.5 }}
                      interval={3}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#7c8a84', fontSize: 11 }}
                      width={38}
                    />
                    <Tooltip content={<SeriesTooltip mode={tab} />} />
                    <Area
                      type="monotone"
                      dataKey="aqi"
                      stroke={tab === 'forecast-hourly' ? '#d46c3b' : '#205d49'}
                      strokeWidth={2.5}
                      fill="url(#liveTrendFill)"
                      connectNulls={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            );
          })()
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#edf2ee] pt-3 text-[11px] text-[#7c8a84]">
        <span className="inline-flex items-center gap-1.5">
          <Info size={13} className="text-[#2e765d]" />
          <span>
            {tab === 'forecast-hourly'
              ? forecast?.limitations[0] ?? 'Modelled forecast curve'
              : history?.limitations[0] ?? 'Historical modelled archive'}
          </span>
        </span>
      </div>
    </article>
  );
}
