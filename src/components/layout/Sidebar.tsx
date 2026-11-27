'use client';

import {
  Activity,
  ArrowRight,
  ChevronDown,
  Compass,
  Gauge,
  HeartPulse,
  Settings,
  Sparkles,
  Users,
  Wind,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { NavSectionId } from '@/types/air-quality';

export interface NavItemConfig {
  id: NavSectionId;
  label: string;
  icon: typeof Gauge;
  badgeDot?: boolean;
}

export const SIDEBAR_NAV_ITEMS: readonly NavItemConfig[] = [
  { id: 'overview', label: 'Overview', icon: Gauge },
  { id: 'air-quality', label: 'Air Quality', icon: Activity },
  { id: 'insights', label: 'Insights', icon: Sparkles },
  { id: 'recommendations', label: 'Recommendations', icon: Compass, badgeDot: true },
  { id: 'community', label: 'Community', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;

interface SidebarProps {
  activeNav: NavSectionId;
  onSelectNav: (id: NavSectionId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenInsights: () => void;
}

export function Sidebar({
  activeNav,
  onSelectNav,
  mobileOpen,
  onCloseMobile,
  onOpenInsights,
}: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#14251f]/40 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Primary sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col border-r border-[#e6ece7] bg-white px-4 pb-5 pt-6 transition-transform duration-200 lg:translate-x-0',
          mobileOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full',
        )}
      >
        <div className="mb-8 flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => {
              onSelectNav('overview');
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#205d49] text-white shadow-xs">
              <Wind size={19} />
            </span>
            <span className="font-[Manrope,sans-serif] text-[21px] font-extrabold tracking-[-0.04em] text-[#1d302e]">
              air<span className="text-[#2e765d]">aware</span>
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#6c7b75] hover:bg-[#f2f6f3] lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-3 pb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#84918c]">
          Airspace
        </div>

        <nav aria-label="Main navigation" className="space-y-1">
          {SIDEBAR_NAV_ITEMS.map(({ id, label, icon: Icon, badgeDot }) => {
            const isActive = activeNav === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  onSelectNav(id);
                  onCloseMobile();
                }}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] transition-colors',
                  isActive
                    ? 'bg-[#eaf4ee] font-bold text-[#1d5643]'
                    : 'font-medium text-[#64746e] hover:bg-[#f5f8f5] hover:text-[#1d302e]',
                )}
              >
                <Icon size={17} className={isActive ? 'text-[#205d49]' : 'text-[#7c8a84]'} />
                <span>{label}</span>
                {badgeDot && (
                  <span
                    className="ml-auto h-1.5 w-1.5 rounded-full bg-[#e68b5c]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3 pt-6">
          <div className="rounded-2xl border border-[#e2ece4] bg-[#f3f8f4] p-4">
            <div className="mb-2.5 grid h-8 w-8 place-items-center rounded-lg bg-white text-[#2e765d] shadow-2xs">
              <HeartPulse size={17} />
            </div>
            <p className="font-[Manrope,sans-serif] text-[13px] font-bold text-[#1d302e]">
              Air quality, made clear.
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[#6b7a74]">
              Explore sample explanations of how daily routines respond to smog conditions.
            </p>
            <button
              type="button"
              onClick={() => {
                onOpenInsights();
                onCloseMobile();
              }}
              className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-bold text-[#205d49] hover:text-[#174636]"
            >
              <span>Explore AI Insights</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onSelectNav('settings');
              onCloseMobile();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl border border-transparent p-2 text-left transition-colors hover:border-[#e6ece7] hover:bg-[#f8faf8]"
          >
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#e9e5d9] text-[12px] font-bold text-[#5e523e]">
              F
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12px] font-semibold text-[#1d302e]">
                Family workspace
              </div>
              <div className="truncate text-[10.5px] text-[#7c8a84]">
                Phase 1 demo mode
              </div>
            </div>
            <ChevronDown size={15} className="text-[#8a9690]" />
          </button>
        </div>
      </aside>
    </>
  );
}
