'use client';

import { useState } from 'react';
import { ArrowRight, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import type { DemoLocationSnapshot } from '@/types/air-quality';

interface AiInsightDrawerProps {
  open: boolean;
  onClose: () => void;
  location: DemoLocationSnapshot;
  displayLocationName: string;
}

const DEMO_PROMPTS = [
  'How should we plan outdoor play or exercise?',
  'What helps keep indoor air cleaner tonight?',
  'How can our commute reduce emissions?',
] as const;

function buildDemoAssistantReply(
  question: string,
  location: DemoLocationSnapshot,
  displayLocationName: string,
): string {
  const lower = question.toLowerCase();
  if (lower.includes('indoor') || lower.includes('home') || lower.includes('room')) {
    return `For the ${displayLocationName} demo scenario (AQI ${location.aqi}), keep street-facing windows shut during morning and evening haze peaks, avoid incense or indoor smoke, and run a kitchen exhaust fan when cooking. Creating one clean-air sleeping room helps keep overnight exposure lower.`;
  }
  if (lower.includes('commute') || lower.includes('travel') || lower.includes('car')) {
    return `In the ${displayLocationName} demo scenario, try combining short errands into one trip, choosing shared transit or carpooling when practical, and setting vehicle cabin air to recirculate when moving through congested intersections.`;
  }
  return `For ${displayLocationName} (Demo AQI ${location.aqi}): ${location.aiInsight.routineFocus} Remember that these values are illustrative samples—always verify live local air readings before finalizing outdoor plans.`;
}

export function AiInsightDrawer({
  open,
  onClose,
  location,
  displayLocationName,
}: AiInsightDrawerProps) {
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState<string>(location.aiInsight.routineFocus);

  if (!open) return null;

  const handleSubmit = (promptText?: string) => {
    const text = (promptText ?? question).trim();
    if (!text) return;
    setReply(buildDemoAssistantReply(text, location, displayLocationName));
    if (!promptText) {
      setQuestion('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#14251f]/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="presentation"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="insight-drawer-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[440px] flex-col bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-[#e6ece7] px-5 py-4">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf4ee] text-[#205d49]">
            <Sparkles size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="insight-drawer-title"
              className="font-[Manrope,sans-serif] text-[15px] font-bold text-[#1d302e]"
            >
              AI Insights · Demo Explorer
            </h2>
            <p className="truncate text-[11px] text-[#7c8a84]">
              {displayLocationName} · Sample AQI {location.aqi}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI insights drawer"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#6c7b75] hover:bg-[#f2f6f3]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="rounded-xl border border-[#f2decb] bg-[#fff7ef] p-3.5 text-[11.5px] leading-relaxed text-[#8d522b]">
            <div className="flex items-center gap-1.5 font-bold">
              <Info size={14} />
              <span>Phase 1 Demo Explanation</span>
            </div>
            <p className="mt-1">{location.aiInsight.methodologyNote}</p>
          </div>

          <div className="rounded-xl border border-[#e6ece7] bg-[#f9fbf9] p-4">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#2e765d]">
              Scenario Breakdown
            </div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#35463f]">
              {location.aiInsight.summary}
            </p>
            <ul className="mt-3 space-y-2">
              {location.aiInsight.drivers.map((driver) => (
                <li
                  key={driver}
                  className="flex items-start gap-2 text-[12px] leading-relaxed text-[#54645e]"
                >
                  <CheckCircle2
                    size={14}
                    className="mt-0.5 shrink-0 text-[#2e765d]"
                  />
                  <span>{driver}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[#e1ede4] bg-[#f1f7f3] p-4">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#205d49]">
              Interactive Demo Q&amp;A
            </div>
            <p className="mt-2 rounded-xl bg-white p-3 text-[12px] leading-relaxed text-[#33443d] shadow-2xs">
              {reply}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {DEMO_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSubmit(prompt)}
                  className="rounded-full border border-[#d6e6da] bg-white px-3 py-1 text-[11px] font-medium text-[#205d49] transition-colors hover:bg-[#eaf4ee]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-[#e6ece7] p-4">
          <div className="flex items-center gap-2 rounded-xl border border-[#dce6de] bg-white p-1.5">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSubmit();
              }}
              placeholder="Ask about routines, indoor air, or travel…"
              aria-label="Ask demo assistant"
              className="min-w-0 flex-1 px-2.5 py-1.5 text-[12.5px] text-[#1d302e] outline-none"
            />
            <button
              type="button"
              onClick={() => handleSubmit()}
              aria-label="Send demo question"
              className="grid h-8 w-8 place-items-center rounded-lg bg-[#205d49] text-white hover:bg-[#174636]"
            >
              <ArrowRight size={16} />
            </button>
          </div>
          <p className="mt-2 text-center text-[10.5px] text-[#84918c]">
            Demo prototype · Not medical advice · Gemini API connects in Phase 2
          </p>
        </div>
      </section>
    </div>
  );
}
