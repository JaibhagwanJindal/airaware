import { ArrowRight, Bike, BookOpen, Leaf, ShieldCheck, TrainFront, Users } from 'lucide-react';
import type { CommunityInitiative, EducationNote } from '@/types/air-quality';

interface CommunitySectionProps {
  initiatives: readonly CommunityInitiative[];
  educationNotes: readonly EducationNote[];
  onExploreInsights: () => void;
}

export function CommunitySection({
  initiatives,
  educationNotes,
  onExploreInsights,
}: CommunitySectionProps) {
  return (
    <section
      aria-labelledby="community-heading"
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
    >
      <article className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
            Community &amp; Environmental Impact
          </span>
          <span className="rounded-md bg-[#f2f6f3] px-2 py-0.5 text-[10px] font-bold text-[#53645c]">
            ILLUSTRATIVE EXAMPLES
          </span>
        </div>
        <h2
          id="community-heading"
          className="mt-1 font-[Manrope,sans-serif] text-[18px] font-bold tracking-[-0.02em] text-[#1d302e]"
        >
          Shared habits travel further
        </h2>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#6b7a74]">
          Lower-emission routines help most when neighbors, schools, and households adopt small
          changes together. Impact indicators below are qualitative examples for Phase 1.
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2.5 border-y border-[#edf2ee] py-3.5">
          <div className="space-y-1">
            <Bike size={17} className="text-[#205d49]" />
            <div className="text-[12px] font-bold text-[#1d302e]">Trip smarter</div>
            <div className="text-[11px] text-[#7c8a84]">Combine short errands</div>
          </div>
          <div className="space-y-1">
            <TrainFront size={17} className="text-[#205d49]" />
            <div className="text-[12px] font-bold text-[#1d302e]">Share rides</div>
            <div className="text-[11px] text-[#7c8a84]">Carpool or transit</div>
          </div>
          <div className="space-y-1">
            <ShieldCheck size={17} className="text-[#205d49]" />
            <div className="text-[12px] font-bold text-[#1d302e]">Protect indoors</div>
            <div className="text-[11px] text-[#7c8a84]">Cut indoor smoke</div>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {initiatives.slice(0, 2).map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#ebf0ec] bg-[#f9fbf9] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#1d302e]">
                  <Users size={13} className="text-[#2e765d]" />
                  {item.title}
                </span>
                <span className="rounded-full bg-[#eaf4ee] px-2 py-0.5 text-[10px] font-semibold text-[#205d49]">
                  {item.tag}
                </span>
              </div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-[#65756f]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </article>

      <article className="flex flex-col justify-between rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
              Environmental Awareness
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2e765d]">
              <Leaf size={13} />
              <span>Educational Guide</span>
            </span>
          </div>
          <h2 className="mt-1 font-[Manrope,sans-serif] text-[18px] font-bold tracking-[-0.02em] text-[#1d302e]">
            Understanding winter air patterns
          </h2>

          <div className="mt-4 space-y-3">
            {educationNotes.map((note) => (
              <div
                key={note.id}
                className="rounded-xl border border-[#ebf0ec] bg-[#fafcfa] p-3.5"
              >
                <div className="flex items-center gap-2 text-[12.5px] font-bold text-[#1d302e]">
                  <BookOpen size={14} className="shrink-0 text-[#2e765d]" />
                  <span>{note.title}</span>
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[#65756f]">
                  {note.summary}
                </p>
                <p className="mt-1.5 text-[11px] font-semibold text-[#205d49]">
                  Key takeaway: {note.takeaway}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#edf2ee] pt-3.5">
          <span className="text-[11px] text-[#84918c]">
            Example educational content · No fabricated community stats
          </span>
          <button
            type="button"
            onClick={onExploreInsights}
            className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#205d49] hover:text-[#164233]"
          >
            <span>Open AI guide</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </article>
    </section>
  );
}
