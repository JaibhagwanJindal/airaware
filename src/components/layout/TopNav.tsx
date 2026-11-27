'use client';

import { useState } from 'react';
import { Bell, Check, ChevronDown, MapPin, Menu, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DemoLocationSnapshot, NavSectionId } from '@/types/air-quality';
import { SIDEBAR_NAV_ITEMS } from './Sidebar';

interface TopNavProps {
  activeNav: NavSectionId;
  locations: readonly DemoLocationSnapshot[];
  selectedLocation: DemoLocationSnapshot;
  customLocationLabel: string | null;
  onSelectLocation: (locationId: string) => void;
  onSetCustomLocation: (label: string) => void;
  onOpenMobileMenu: () => void;
  onNavigateSettings: () => void;
}

interface DemoNotice {
  id: string;
  title: string;
  detail: string;
  unread: boolean;
}

const initialNotices: DemoNotice[] = [
  {
    id: 'n-1',
    title: 'Phase 1 demo dataset active',
    detail: 'Displayed AQI and pollutant values are illustrative samples, not live sensor feeds.',
    unread: true,
  },
  {
    id: 'n-2',
    title: 'Live alerts arrive in Phase 2',
    detail: 'Location-based AQI threshold notifications will connect after provider integration.',
    unread: true,
  },
];

export function TopNav({
  activeNav,
  locations,
  selectedLocation,
  customLocationLabel,
  onSelectLocation,
  onSetCustomLocation,
  onOpenMobileMenu,
  onNavigateSettings,
}: TopNavProps) {
  const [locationOpen, setLocationOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [customQuery, setCustomQuery] = useState('');
  const [notices, setNotices] = useState<DemoNotice[]>(initialNotices);

  const activeTitle =
    SIDEBAR_NAV_ITEMS.find((item) => item.id === activeNav)?.label ?? 'Overview';
  const displayLocation = customLocationLabel ?? selectedLocation.name;
  const unreadCount = notices.filter((n) => n.unread).length;

  const closeAllPopovers = () => {
    setLocationOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);
  };

  const handleApplyCustom = () => {
    const trimmed = customQuery.trim();
    if (!trimmed) return;
    onSetCustomLocation(trimmed);
    setCustomQuery('');
    setLocationOpen(false);
  };

  return (
    <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-[#e6ece7] bg-white/95 px-4 backdrop-blur-xs sm:px-7">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="grid h-9 w-9 place-items-center rounded-lg border border-[#e6ece7] text-[#3a4b44] hover:bg-[#f4f7f4] lg:hidden"
        >
          <Menu size={18} />
        </button>
        <div className="flex items-center gap-2 text-[12.5px] text-[#8b9691]">
          <span className="hidden sm:inline">Airspace</span>
          <span className="hidden text-[#c4ccc7] sm:inline">/</span>
          <strong className="font-semibold text-[#233733]">{activeTitle}</strong>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3.5">
        {/* Location selector */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={locationOpen}
            aria-haspopup="dialog"
            onClick={() => {
              const next = !locationOpen;
              closeAllPopovers();
              setLocationOpen(next);
            }}
            className="flex max-w-[200px] items-center gap-2 rounded-xl border border-[#e3eae5] bg-white px-3 py-2 text-[12px] font-medium text-[#34463f] transition-colors hover:border-[#cddad1] hover:bg-[#f8fbf9] sm:max-w-none"
          >
            <MapPin size={14} className="shrink-0 text-[#2e765d]" />
            <span className="truncate">{displayLocation}</span>
            <ChevronDown size={14} className="shrink-0 text-[#86928c]" />
          </button>

          {locationOpen && (
            <div
              role="dialog"
              aria-label="Select demo location"
              className="absolute right-0 top-12 z-40 w-[290px] rounded-2xl border border-[#e3eae5] bg-white p-4 shadow-lg"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#6e7d77]">
                  Demo Locations
                </span>
                <span className="rounded-md bg-[#fff4ec] px-1.5 py-0.5 text-[9.5px] font-bold text-[#b8673d]">
                  SAMPLE DATA
                </span>
              </div>

              <div className="space-y-1">
                {locations.map((loc) => {
                  const isSelected = !customLocationLabel && loc.id === selectedLocation.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        onSelectLocation(loc.id);
                        setLocationOpen(false);
                      }}
                      className={cn(
                        'flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[12px] transition-colors',
                        isSelected
                          ? 'bg-[#eaf4ee] font-semibold text-[#1d5643]'
                          : 'text-[#42524c] hover:bg-[#f5f8f5]',
                      )}
                    >
                      <span className="truncate pr-2">{loc.name}</span>
                      <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-[#7c8a84]">
                        <span>AQI {loc.aqi}</span>
                        {isSelected && <Check size={13} className="text-[#205d49]" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 border-t border-[#edf2ee] pt-3">
                <label
                  htmlFor="custom-demo-location"
                  className="block text-[11px] font-semibold text-[#42524c]"
                >
                  Preview custom label
                </label>
                <div className="mt-1.5 flex gap-1.5">
                  <input
                    id="custom-demo-location"
                    value={customQuery}
                    onChange={(e) => setCustomQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyCustom();
                    }}
                    placeholder="e.g. Chicago, IL"
                    className="min-w-0 flex-1 rounded-lg border border-[#dde6df] px-2.5 py-1.5 text-[12px] text-[#1d302e] outline-none focus:border-[#2e765d]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCustom}
                    className="rounded-lg bg-[#205d49] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#194a3a]"
                  >
                    Apply
                  </button>
                </div>
                <p className="mt-1.5 text-[10px] text-[#84918c]">
                  Custom label keeps sample demo metrics until live geocoding is added in Phase 2.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            onClick={() => {
              const next = !notificationsOpen;
              closeAllPopovers();
              setNotificationsOpen(next);
            }}
            className="relative grid h-9 w-9 place-items-center rounded-xl border border-transparent text-[#5e6e67] transition-colors hover:border-[#e3eae5] hover:bg-[#f7faf8]"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span
                className="absolute right-2 top-2 h-2 w-2 rounded-full border border-white bg-[#e68b5c]"
                aria-hidden="true"
              />
            )}
          </button>

          {notificationsOpen && (
            <div
              role="dialog"
              aria-label="Demo notifications"
              className="absolute right-0 top-12 z-40 w-[300px] rounded-2xl border border-[#e3eae5] bg-white p-4 shadow-lg"
            >
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-[12px] font-bold text-[#1d302e]">Notifications</span>
                <button
                  type="button"
                  onClick={() =>
                    setNotices((prev) => prev.map((item) => ({ ...item, unread: false })))
                  }
                  className="text-[11px] font-semibold text-[#2e765d] hover:underline"
                >
                  Mark all read
                </button>
              </div>
              <div className="space-y-2">
                {notices.map((notice) => (
                  <div
                    key={notice.id}
                    className={cn(
                      'rounded-xl border p-2.5',
                      notice.unread
                        ? 'border-[#dceae0] bg-[#f4faf6]'
                        : 'border-[#edf1ee] bg-[#fafbfa]',
                    )}
                  >
                    <div className="text-[12px] font-semibold text-[#1d302e]">
                      {notice.title}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#6b7a74]">
                      {notice.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User profile */}
        <div className="relative">
          <button
            type="button"
            aria-label="User profile menu"
            aria-expanded={profileOpen}
            onClick={() => {
              const next = !profileOpen;
              closeAllPopovers();
              setProfileOpen(next);
            }}
            className="grid h-9 w-9 place-items-center rounded-full bg-[#dcebe1] text-[12px] font-bold text-[#205d49] ring-1 ring-[#cce1d4] transition-colors hover:bg-[#cfe4d6]"
          >
            <User size={16} />
          </button>

          {profileOpen && (
            <div
              role="dialog"
              aria-label="Profile menu"
              className="absolute right-0 top-12 z-40 w-[250px] rounded-2xl border border-[#e3eae5] bg-white p-4 shadow-lg"
            >
              <div className="flex items-center gap-2.5 border-b border-[#edf1ee] pb-3">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-[#dcebe1] text-[13px] font-bold text-[#205d49]">
                  J
                </div>
                <div>
                  <div className="text-[12.5px] font-bold text-[#1d302e]">Demo Household</div>
                  <div className="text-[11px] text-[#7c8a84]">Local Phase 1 preview</div>
                </div>
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-[#6b7a74]">
                Saved family profiles, asthma/sensitivity preferences, and Supabase sync arrive in
                Phase 2.
              </p>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigateSettings();
                }}
                className="mt-3 w-full rounded-xl bg-[#eaf4ee] px-3 py-2 text-[12px] font-semibold text-[#205d49] hover:bg-[#dcece2]"
              >
                View Phase 1 Settings
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
