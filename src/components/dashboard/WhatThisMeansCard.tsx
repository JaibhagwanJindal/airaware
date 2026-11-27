'use client';

import { Activity, AlertCircle, RefreshCw, Sparkles } from 'lucide-react';
import type { AqiCategory, PollutantCode } from '@/types/air-quality';

interface WhatThisMeansCardProps {
  aqi: number | null;
  category: AqiCategory | null;
  dominantPollutant?: PollutantCode | null;
  locationName: string;
  aiExplanation?: string | null;
  isLoadingAi?: boolean;
  onRefreshAi?: () => void;
  isLive: boolean;
}

export function WhatThisMeansCard({
  aqi,
  dominantPollutant,
  locationName,
  aiExplanation,
  isLoadingAi = false,
  onRefreshAi,
}: WhatThisMeansCardProps) {
  // Built-in verified CPCB standard health interpretation if AI is loading or not generated yet
  const getDefaultExplanation = () => {
    if (aqi === null) {
      return `Waiting for air quality observations for ${locationName}.`;
    }
    if (aqi > 400) {
      return `Air quality in ${locationName} is in the Severe category (AQI ${aqi}). Fine particulates (${dominantPollutant || 'PM2.5'}) are dense enough to impact healthy people and seriously affect those with existing heart or respiratory conditions.`;
    }
    if (aqi > 300) {
      return `Air quality in ${locationName} is Very Poor (AQI ${aqi}). Respiratory illness can occur on prolonged exposure. People with lung or heart disease, children, and the elderly are at much greater risk.`;
    }
    if (aqi > 200) {
      return `Air quality in ${locationName} is Poor (AQI ${aqi}). Elevated ${dominantPollutant || 'PM2.5'} will cause breathing discomfort to most people on prolonged exertion, and marked discomfort to those with asthma or cardiac ailments.`;
    }
    if (aqi > 100) {
      return `Air quality in ${locationName} is Moderate (AQI ${aqi}). May cause breathing discomfort to people with sensitive lungs, children, and elderly on sustained outdoor exertion.`;
    }
    if (aqi > 50) {
      return `Air quality in ${locationName} is Satisfactory (AQI ${aqi}). Minor breathing discomfort may occur only for exceptionally sensitive people.`;
    }
    return `Air quality in ${locationName} is Good (AQI ${aqi}). Minimal health impact; safe for all outdoor activities.`;
  };

  const displayText = aiExplanation || getDefaultExplanation();

  return (
    <section
      aria-labelledby="what-this-means-heading"
      className="rounded-2xl border border-[#d6e4dc] bg-gradient-to-r from-[#f0f7f3] via-[#f7faf8] to-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-xl bg-white text-[#205d49] shadow-2xs ring-1 ring-[#e0ebe3]">
            <Sparkles size={16} />
          </div>
          <h2
            id="what-this-means-heading"
            className="font-[Manrope,sans-serif] text-[15px] font-bold text-[#142823]"
          >
            What Does This Mean For You?
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-md bg-white px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[#2e765d] ring-1 ring-[#dbe8df]">
            {aiExplanation ? 'Gemini Interpretation' : 'CPCB Health Guidance'}
          </span>
          {onRefreshAi && (
            <button
              type="button"
              onClick={onRefreshAi}
              disabled={isLoadingAi}
              title="Regenerate AI explanation"
              className="inline-flex items-center gap-1 rounded-lg border border-[#d7e4dc] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2b4138] hover:bg-[#f1f6f3] disabled:opacity-50"
            >
              <RefreshCw
                size={11}
                className={isLoadingAi ? 'animate-spin text-[#205d49]' : ''}
              />
              <span>{isLoadingAi ? 'Analyzing…' : 'AI Refresh'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-3.5">
        {isLoadingAi ? (
          <div className="space-y-2 py-1">
            <div className="h-4 w-5/6 animate-pulse rounded bg-[#e2ede6]" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-[#e2ede6]" />
          </div>
        ) : (
          <p className="text-[13.5px] leading-relaxed text-[#2c4038]">
            {displayText}
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[#e2ece5] pt-3 text-[11.5px] text-[#556960]">
        <div className="flex items-center gap-1.5">
          <Activity size={13} className="text-[#205d49]" />
          <span>
            Primary driver:{' '}
            <strong className="text-[#1d302e]">
              {dominantPollutant || 'Fine Particulates (PM2.5)'}
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <AlertCircle size={13} className="text-[#205d49]" />
          <span>
            Standard:{' '}
            <strong className="text-[#1d302e]">
              Indicative CPCB NAQI (0–500)
            </strong>
          </span>
        </div>
      </div>
    </section>
  );
}
