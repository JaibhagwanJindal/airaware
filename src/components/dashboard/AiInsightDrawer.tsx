'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  Loader2,
  MessageSquare,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AiConversationTurn,
  VerifiedReadingContext,
} from '@/services/ai/ai-prompts';
import type { AiAskResponse, AiStructuredInsights } from '@/services/ai/ai.schemas';
import type { DemoLocationSnapshot } from '@/types/air-quality';

interface AiInsightDrawerProps {
  open: boolean;
  onClose: () => void;
  dataMode: 'live' | 'demo';
  demoLocation: DemoLocationSnapshot;
  liveContext: VerifiedReadingContext | null;
  liveInsights: AiStructuredInsights | null;
  liveInsightsModel: string | null;
  liveInsightsLoading: boolean;
  liveInsightsError: string | null;
  onGenerateLiveInsights: () => void;
  onAskLiveQuestion: (params: {
    question: string;
    conversationId?: string;
    history?: AiConversationTurn[];
  }) => Promise<{
    response: AiAskResponse;
    model: string;
    conversationId?: string | null;
  }>;
}

const LIVE_PROMPTS = [
  'Is it safe to go for a morning run today?',
  'Which pollutants are contributing most right now?',
  'Should we keep windows closed or ventilate indoors?',
] as const;

function buildDemoAssistantReply(
  question: string,
  location: DemoLocationSnapshot,
): string {
  const lower = question.toLowerCase();
  if (lower.includes('indoor') || lower.includes('home') || lower.includes('window')) {
    return `For the ${location.name} demo scenario (AQI ${location.aqi}), keep street-facing windows shut during morning and evening haze peaks, avoid indoor smoke sources, and run a kitchen exhaust fan when cooking.`;
  }
  if (lower.includes('commute') || lower.includes('travel')) {
    return `In the ${location.name} demo scenario, combine short errands into one trip, use shared transit where practical, and enable cabin recirculation in heavy traffic.`;
  }
  return `For ${location.name} (Demo AQI ${location.aqi}): ${location.aiInsight.routineFocus}`;
}

export function AiInsightDrawer({
  open,
  onClose,
  dataMode,
  demoLocation,
  liveContext,
  liveInsights,
  liveInsightsModel,
  liveInsightsLoading,
  liveInsightsError,
  onGenerateLiveInsights,
  onAskLiveQuestion,
}: AiInsightDrawerProps) {
  const [question, setQuestion] = useState('');
  const [demoReply, setDemoReply] = useState<string>(
    demoLocation.aiInsight.routineFocus,
  );
  const [askLoading, setAskLoading] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | undefined>(
    undefined,
  );
  const [turns, setTurns] = useState<
    Array<{
      role: 'user' | 'assistant';
      content: string;
      details?: AiAskResponse;
    }>
  >([]);

  if (!open) return null;

  const handleSubmit = async (promptText?: string) => {
    const text = (promptText ?? question).trim();
    if (!text) return;

    if (dataMode === 'demo') {
      setDemoReply(buildDemoAssistantReply(text, demoLocation));
      if (!promptText) setQuestion('');
      return;
    }

    if (!liveContext) {
      setAskError(
        'Live air-quality data is not loaded yet. Wait for readings before asking Gemini.',
      );
      return;
    }

    setAskError(null);
    setAskLoading(true);
    const historySlice: AiConversationTurn[] = turns
      .slice(-4)
      .map((t) => ({ role: t.role, content: t.content }));

    try {
      const result = await onAskLiveQuestion({
        question: text,
        conversationId,
        history: historySlice,
      });
      if (result.conversationId) {
        setConversationId(result.conversationId);
      }
      setTurns((prev) => [
        ...prev,
        { role: 'user', content: text },
        {
          role: 'assistant',
          content: result.response.answer,
          details: result.response,
        },
      ]);
      if (!promptText) setQuestion('');
    } catch (err) {
      setAskError(
        err instanceof Error
          ? err.message
          : 'Unable to reach Gemini right now.',
      );
    } finally {
      setAskLoading(false);
    }
  };

  const titleLocation =
    dataMode === 'live'
      ? liveContext?.locationName ?? 'Selected Location'
      : demoLocation.name;

  const titleAqi =
    dataMode === 'live'
      ? liveContext?.aqi !== null && liveContext?.aqi !== undefined
        ? `AQI ${liveContext.aqi}`
        : 'AQI unavailable'
      : `Sample AQI ${demoLocation.aqi}`;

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
        className="flex h-full w-full max-w-[470px] flex-col bg-white shadow-2xl"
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
              {dataMode === 'live'
                ? 'Gemini Environmental Intelligence'
                : 'AI Insights · Demo Explorer'}
            </h2>
            <p className="truncate text-[11px] text-[#7c8a84]">
              {titleLocation} · {titleAqi}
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
          {dataMode === 'demo' ? (
            <>
              <div className="rounded-xl border border-[#f2decb] bg-[#fff7ef] p-3.5 text-[11.5px] leading-relaxed text-[#8d522b]">
                <div className="flex items-center gap-1.5 font-bold">
                  <Info size={14} />
                  <span>Demo Mode Active</span>
                </div>
                <p className="mt-1">{demoLocation.aiInsight.methodologyNote}</p>
              </div>

              <div className="rounded-xl border border-[#e6ece7] bg-[#f9fbf9] p-4">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#2e765d]">
                  Scenario Breakdown
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#35463f]">
                  {demoLocation.aiInsight.summary}
                </p>
                <ul className="mt-3 space-y-2">
                  {demoLocation.aiInsight.drivers.map((driver) => (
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
                  Demo Q&amp;A
                </div>
                <p className="mt-2 rounded-xl bg-white p-3 text-[12px] leading-relaxed text-[#33443d] shadow-2xs">
                  {demoReply}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#e1ede4] bg-[#f4faf6] p-3.5">
                <div className="text-[11.5px] text-[#2c463b]">
                  <strong className="block font-bold text-[#205d49]">
                    Grounded in verified readings
                  </strong>
                  <span>
                    Personalized to your routine preferences without inventing values.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onGenerateLiveInsights}
                  disabled={!liveContext || liveInsightsLoading}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#205d49] px-3 py-2 text-[11.5px] font-semibold text-white hover:bg-[#174636] disabled:opacity-50"
                >
                  {liveInsightsLoading ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Sparkles size={13} />
                  )}
                  <span>{liveInsights ? 'Refresh AI' : 'Analyze Air'}</span>
                </button>
              </div>

              {liveInsightsLoading && (
                <div className="space-y-2.5 rounded-xl border border-[#e6ece7] p-4">
                  <div className="h-4 w-44 animate-pulse rounded bg-[#eef3ef]" />
                  <div className="h-16 w-full animate-pulse rounded bg-[#f4f7f5]" />
                  <div className="h-12 w-full animate-pulse rounded bg-[#f4f7f5]" />
                </div>
              )}

              {liveInsightsError && (
                <div className="rounded-xl border border-[#efc8c4] bg-[#fdf3f2] p-3.5 text-[12px] leading-relaxed text-[#9e362c]">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle size={14} />
                    <span>Gemini Analysis Unavailable</span>
                  </div>
                  <p className="mt-1">{liveInsightsError}</p>
                </div>
              )}

              {liveInsights && !liveInsightsLoading && (
                <div className="space-y-3 rounded-xl border border-[#e6ece7] bg-[#fafcfa] p-4 text-[12px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#2e765d]">
                      Gemini Explanation
                    </span>
                    {liveInsightsModel && (
                      <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-[#6b7a74] ring-1 ring-[#e2eae4]">
                        {liveInsightsModel}
                      </span>
                    )}
                  </div>
                  <p className="font-medium leading-relaxed text-[#1d302e]">
                    {liveInsights.summary}
                  </p>
                  <p className="leading-relaxed text-[#4f6059]">
                    {liveInsights.currentConditions}
                  </p>
                  <div>
                    <div className="font-bold text-[#1d302e]">Key Pollutants</div>
                    <ul className="mt-1.5 space-y-1">
                      {liveInsights.keyPollutants.map((kp) => (
                        <li
                          key={kp}
                          className="flex items-start gap-1.5 text-[#54645e]"
                        >
                          <CheckCircle2
                            size={13}
                            className="mt-0.5 shrink-0 text-[#2e765d]"
                          />
                          <span>{kp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg bg-[#eef6f0] p-2.5 text-[#1f5944]">
                    <strong>Activity guidance:</strong>{' '}
                    {liveInsights.activityGuidance}
                  </div>
                  <div className="text-[11px] text-[#6d7c76]">
                    <strong>Trend context:</strong>{' '}
                    {liveInsights.historicalComparison}
                  </div>
                  <div className="text-[11px] text-[#7c8a84]">
                    <strong>Limitations:</strong> {liveInsights.dataLimitations}
                  </div>
                </div>
              )}

              {/* Live multi-turn Q&A section */}
              <div className="rounded-xl border border-[#e1ede4] bg-[#f4faf6] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#205d49]">
                    <MessageSquare size={12} />
                    <span>Conversation Assistant</span>
                  </span>
                  {turns.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setTurns([]);
                        setConversationId(undefined);
                      }}
                      className="text-[10.5px] font-semibold text-[#5c6c65] hover:underline"
                    >
                      New topic
                    </button>
                  )}
                </div>

                {turns.length > 0 && (
                  <div className="mt-3 space-y-2.5">
                    {turns.map((turn, idx) =>
                      turn.role === 'user' ? (
                        <div
                          key={idx}
                          className="ml-6 rounded-xl bg-[#205d49] px-3 py-2 text-[12px] text-white"
                        >
                          {turn.content}
                        </div>
                      ) : (
                        <div
                          key={idx}
                          className="space-y-1.5 rounded-xl bg-white p-3 text-[12px] shadow-2xs"
                        >
                          <p className="leading-relaxed text-[#1d302e]">
                            {turn.content}
                          </p>
                          {turn.details && (
                            <>
                              <div className="border-t border-[#edf2ee] pt-1.5 text-[11px] text-[#5c6c65]">
                                <strong>Observations:</strong>{' '}
                                {turn.details.supportingObservations.join(' · ')}
                              </div>
                              <div className="text-[11px] text-[#205d49]">
                                <strong>Precautions:</strong>{' '}
                                {turn.details.precautions.join(' · ')}
                              </div>
                              <div className="text-[10.5px] text-[#7c8a84]">
                                {turn.details.dataLimitations}
                              </div>
                            </>
                          )}
                        </div>
                      ),
                    )}
                  </div>
                )}

                {askLoading && (
                  <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-white p-3 text-[12px] text-[#54645e]">
                    <Loader2 size={14} className="animate-spin text-[#205d49]" />
                    <span>Analyzing verified readings with Gemini…</span>
                  </div>
                )}

                {askError && (
                  <p className="mt-2.5 rounded-xl border border-[#efc8c4] bg-[#fdf3f2] p-3 text-[11.5px] text-[#9e362c]">
                    {askError}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {LIVE_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={askLoading}
                      onClick={() => void handleSubmit(prompt)}
                      className="rounded-full border border-[#d6e6da] bg-white px-3 py-1 text-[11px] font-medium text-[#205d49] transition-colors hover:bg-[#eaf4ee] disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="border-t border-[#e6ece7] p-4">
          <div className="flex items-center gap-2 rounded-xl border border-[#dce6de] bg-white p-1.5">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSubmit();
              }}
              placeholder="Ask e.g. Is it safe for a morning run today?"
              aria-label="Ask environmental assistant"
              className="min-w-0 flex-1 px-2.5 py-1.5 text-[12.5px] text-[#1d302e] outline-none"
            />
            <button
              type="button"
              disabled={askLoading}
              onClick={() => void handleSubmit()}
              aria-label="Send question"
              className="grid h-8 w-8 place-items-center rounded-lg bg-[#205d49] text-white hover:bg-[#174636] disabled:opacity-50"
            >
              <ArrowRight size={16} />
            </button>
          </div>
          <p className="mt-2 text-center text-[10.5px] text-[#84918c]">
            Informational guidance only · Not medical advice
          </p>
        </div>
      </section>
    </div>
  );
}
