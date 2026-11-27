'use client';

import { useState, type FormEvent } from 'react';
import { Bot, CheckCircle2, CornerDownLeft, Loader2, Sparkles } from 'lucide-react';
import type { VerifiedReadingContext } from '@/services/ai/ai-prompts';

interface InlineAskAiProps {
  reading: VerifiedReadingContext | null;
  onAsk: (question: string) => Promise<{
    answer: string;
    actionableTips: string[];
    cautions: string[];
    model: string;
  }>;
  isLive: boolean;
}

const QUICK_QUESTIONS = [
  'Can I go for an outdoor run today?',
  'What mask works best for PM2.5?',
  'Is it safe for children to play outside?',
  'How can I improve indoor air quality?',
] as const;

export function InlineAskAi({ reading, onAsk, isLive }: InlineAskAiProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    question: string;
    answer: string;
    actionableTips: string[];
    cautions: string[];
    model: string;
  } | null>(null);

  const handleAsk = async (queryText: string) => {
    const q = queryText.trim();
    if (!q) return;
    setError(null);
    setLoading(true);

    try {
      const res = await onAsk(q);
      setResult({
        question: q,
        answer: res.answer,
        actionableTips: res.actionableTips ?? [],
        cautions: res.cautions ?? [],
        model: res.model,
      });
      setQuestion('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to get answer from AI. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleAsk(question);
  };

  return (
    <section
      aria-labelledby="ask-airaware-heading"
      aria-busy={loading}
      className="rounded-2xl border border-[#d8e5dd] bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#eef6f1] text-[#205d49]">
            <Bot size={18} />
          </div>
          <div>
            <h2
              id="ask-airaware-heading"
              className="font-[Manrope,sans-serif] text-[15px] font-bold text-[#1d302e]"
            >
              Ask AirAware
            </h2>
            <p className="text-[12px] text-[#556961]">
              Grounded AI advice using your verified local air quality readings
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#f0f6f2] px-2.5 py-1 text-[11px] font-medium text-[#205d49]">
          <Sparkles size={12} />
          <span>Grounded Gemini Assistant</span>
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-4">
        <div className="relative flex items-center">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything about your local air quality or daily routine..."
            disabled={loading}
            aria-label="Ask about local air quality"
            className="w-full rounded-xl border border-[#d6e3da] bg-[#fafcfb] py-3 pr-24 pl-4 text-[13.5px] text-[#1d302e] placeholder:text-[#889790] focus:border-[#205d49] focus:bg-white focus:ring-2 focus:ring-[#205d49]/15 focus:outline-hidden"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="absolute right-1.5 inline-flex items-center gap-1.5 rounded-lg bg-[#205d49] px-3.5 py-1.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#184838] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <>
                <span>Ask</span>
                <CornerDownLeft size={13} />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Quick Prompt Chips */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-[#7a8c84]">Try asking:</span>
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => handleAsk(q)}
            disabled={loading}
            className="rounded-lg border border-[#e2ece5] bg-[#f7faf8] px-2.5 py-1 text-[11.5px] text-[#33463f] transition-colors hover:border-[#205d49] hover:bg-[#eef6f1] disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      <div aria-live="polite">
        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#efc8c4] bg-[#fdf3f2] p-3 text-[12.5px] text-[#8d3027]"
          >
            {error}
          </div>
        )}

        {/* Answer result */}
        {result && (
        <div className="mt-5 rounded-xl border border-[#cfe2d6] bg-[#f7faf8] p-4 text-[#1d302e]">
          <div className="flex items-center justify-between text-[11px] text-[#63766e]">
            <span className="font-semibold text-[#205d49]">
              Q: &ldquo;{result.question}&rdquo;
            </span>
            <span>Answered by {result.model || 'Gemini'}</span>
          </div>

          <p className="mt-2 text-[13px] leading-relaxed text-[#23352f]">
            {result.answer}
          </p>

          {result.actionableTips.length > 0 && (
            <div className="mt-3 space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2e765d]">
                Recommended Actions
              </span>
              <ul className="space-y-1">
                {result.actionableTips.map((tip, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-[12px] text-[#374942]"
                  >
                    <CheckCircle2
                      size={14}
                      className="mt-0.5 shrink-0 text-[#205d49]"
                    />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.cautions.length > 0 && (
            <div className="mt-3 rounded-lg bg-[#fff8eb] p-2.5 text-[11.5px] text-[#85531b]">
              <strong>Precaution:</strong> {result.cautions.join(' · ')}
            </div>
          )}

          {reading && (
            <div className="mt-3 border-t border-[#e0ebe3] pt-2 text-[10.5px] text-[#71827a]">
              Based on verified readings for {reading.locationName}: AQI{' '}
              {reading.aqi} ({reading.aqiCategory}), PM2.5{' '}
              {reading.pollutants.find((p: { code: string; value: number | null }) => p.code === 'PM2.5')?.value ?? 'N/A'}{' '}
              µg/m³. {isLive ? 'Real Open-Meteo CAMS data.' : 'Demo dataset.'}
            </div>
          )}
        </div>
      )}
      </div>
    </section>
  );
}
