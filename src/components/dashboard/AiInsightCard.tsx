import { ArrowRight, Sparkles } from 'lucide-react';

interface AiInsightCardProps {
  badgeLabel: string;
  summaryText: string;
  buttonLabel?: string;
  isLoading?: boolean;
  onExplore: () => void;
}

export function AiInsightCard({
  badgeLabel,
  summaryText,
  buttonLabel = 'Explore AI Insights',
  isLoading = false,
  onExplore,
}: AiInsightCardProps) {
  return (
    <section
      aria-labelledby="ai-insight-heading"
      className="flex flex-col justify-between gap-4 rounded-2xl border border-[#d9e8dd] bg-gradient-to-r from-[#eef6f0] via-[#f4f9f5] to-[#ffffff] p-5 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3.5">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#205d49] shadow-2xs ring-1 ring-[#dfece2]">
          <Sparkles size={18} />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="ai-insight-heading"
              className="font-[Manrope,sans-serif] text-[14px] font-bold text-[#1d302e]"
            >
              AI-Powered Air Quality Insight
            </h2>
            <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#2e765d] ring-1 ring-[#dceae0]">
              {badgeLabel}
            </span>
          </div>
          {isLoading ? (
            <div className="mt-2 h-4 w-72 animate-pulse rounded bg-[#ddebe1]" />
          ) : (
            <p className="mt-1.5 max-w-3xl text-[12.5px] leading-relaxed text-[#4b5c55]">
              {summaryText}
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onExplore}
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#205d49] px-4 py-2.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#184838]"
      >
        <span>{buttonLabel}</span>
        <ArrowRight size={15} />
      </button>
    </section>
  );
}
