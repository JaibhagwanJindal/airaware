'use client';

import { useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  LocateFixed,
  MapPin,
  Menu,
  RefreshCw,
  Search,
  User,
} from 'lucide-react';
import { useLocationSearchQuery } from '@/hooks/useAirAwareData';
import type { SelectedGeoLocation } from '@/hooks/useAirAwareData';
import { cn } from '@/lib/utils';
import type { NavSectionId } from '@/types/air-quality';
import { SIDEBAR_NAV_ITEMS } from './Sidebar';

export const QUICK_LOCATIONS: readonly SelectedGeoLocation[] = [
  { name: 'New Delhi, India', latitude: 28.6139, longitude: 77.209 },
  { name: 'Gurugram, India', latitude: 28.4595, longitude: 77.0266 },
  { name: 'Chandigarh, India', latitude: 30.7333, longitude: 76.7794 },
  { name: 'Ambala, India', latitude: 30.3782, longitude: 76.7767 },
  { name: 'Mumbai, India', latitude: 19.076, longitude: 72.8777 },
  { name: 'Bengaluru, India', latitude: 12.9716, longitude: 77.5946 },
] as const;

interface TopNavProps {
  activeNav: NavSectionId;
  selectedLocation: SelectedGeoLocation;
  onSelectLocation: (loc: SelectedGeoLocation) => void;
  dataMode: 'live' | 'demo';
  onChangeDataMode: (mode: 'live' | 'demo') => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  onOpenMobileMenu: () => void;
  onNavigateSettings: () => void;
}

interface NoticeItem {
  id: string;
  title: string;
  detail: string;
  unread: boolean;
}

export function TopNav({
  activeNav,
  selectedLocation,
  onSelectLocation,
  dataMode,
  onChangeDataMode,
  onRefresh,
  isRefreshing,
  onOpenMobileMenu,
  onNavigateSettings,
}: TopNavProps) {
  const [locationOpen, setLocationOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [geoPending, setGeoPending] = useState(false);
  const [notices, setNotices] = useState<NoticeItem[]>([
    {
      id: 'n-live',
      title: 'Open-Meteo live & historical data active',
      detail:
        'Current readings and 7-day curves come from Open-Meteo (CAMS modelled estimates) normalized to CPCB NAQI.',
      unread: true,
    },
    {
      id: 'n-phase3',
      title: 'Push alerts & profiles arrive in Phase 3',
      detail:
        'Saved multi-location alert thresholds and household accounts are reserved for Phase 3.',
      unread: true,
    },
  ]);

  const searchQuery = useLocationSearchQuery(searchText);
  const activeTitle =
    SIDEBAR_NAV_ITEMS.find((item) => item.id === activeNav)?.label ?? 'Overview';
  const unreadCount = notices.filter((n) => n.unread).length;

  const closeAllPopovers = () => {
    setLocationOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);
  };

  const handleUseMyLocation = () => {
    setGeoMessage(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoMessage('Geolocation is not supported in this browser.');
      return;
    }

    setGeoPending(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoPending(false);
        const lat = Math.round(position.coords.latitude * 10000) / 10000;
        const lon = Math.round(position.coords.longitude * 10000) / 10000;
        onSelectLocation({
          name: `My Location (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
          latitude: lat,
          longitude: lon,
        });
        setLocationOpen(false);
      },
      (err) => {
        setGeoPending(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoMessage(
            'Location permission was denied. Please search for a city manually.',
          );
        } else if (err.code === err.TIMEOUT) {
          setGeoMessage(
            'Location request timed out. Please try again or search manually.',
          );
        } else {
          setGeoMessage(
            'Unable to determine your location. Please pick a city manually.',
          );
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 120_000 },
    );
  };

  return (
    <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between gap-3 border-b border-[#e6ece7] bg-white/95 px-4 backdrop-blur-xs sm:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#e6ece7] text-[#3a4b44] hover:bg-[#f4f7f4] lg:hidden"
        >
          <Menu size={18} />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-[12.5px] text-[#8b9691]">
          <span className="hidden sm:inline">Airspace</span>
          <span className="hidden text-[#c4ccc7] sm:inline">/</span>
          <strong className="truncate font-semibold text-[#233733]">
            {activeTitle}
          </strong>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Live / Demo explicit mode toggle */}
        <div
          role="group"
          aria-label="Data source mode"
          className="hidden rounded-xl border border-[#e3eae5] bg-[#f7faf8] p-0.5 text-[11px] md:flex"
        >
          <button
            type="button"
            onClick={() => onChangeDataMode('live')}
            className={cn(
              'rounded-lg px-2.5 py-1 font-semibold transition-colors',
              dataMode === 'live'
                ? 'bg-[#205d49] text-white'
                : 'text-[#64746e] hover:text-[#1d302e]',
            )}
          >
            Live Data
          </button>
          <button
            type="button"
            onClick={() => onChangeDataMode('demo')}
            className={cn(
              'rounded-lg px-2.5 py-1 font-semibold transition-colors',
              dataMode === 'demo'
                ? 'bg-[#b7663c] text-white'
                : 'text-[#64746e] hover:text-[#1d302e]',
            )}
          >
            Demo Mode
          </button>
        </div>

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
            className="flex max-w-[185px] items-center gap-2 rounded-xl border border-[#e3eae5] bg-white px-3 py-2 text-[12px] font-medium text-[#34463f] transition-colors hover:border-[#cddad1] hover:bg-[#f8fbf9] sm:max-w-[240px]"
          >
            <MapPin size={14} className="shrink-0 text-[#2e765d]" />
            <span className="truncate">{selectedLocation.name}</span>
            <ChevronDown size={14} className="shrink-0 text-[#86928c]" />
          </button>

          {locationOpen && (
            <div
              role="dialog"
              aria-label="Search or select location"
              className="absolute right-0 top-12 z-40 w-[320px] rounded-2xl border border-[#e3eae5] bg-white p-4 shadow-xl"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#6e7d77]">
                  Location Intelligence
                </span>
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={geoPending}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#eaf4ee] px-2.5 py-1 text-[11px] font-semibold text-[#205d49] hover:bg-[#dcece2] disabled:opacity-60"
                >
                  <LocateFixed size={12} />
                  <span>{geoPending ? 'Locating…' : 'Use My Location'}</span>
                </button>
              </div>

              {geoMessage && (
                <p className="mt-2 rounded-lg border border-[#f3d4c2] bg-[#fff5ef] px-2.5 py-1.5 text-[11px] text-[#9b4f28]">
                  {geoMessage}
                </p>
              )}

              <div className="relative mt-3">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-2.5 text-[#84918c]"
                />
                <input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search city (e.g. Gurugram, Chandigarh)…"
                  aria-label="Search city"
                  className="w-full rounded-xl border border-[#dce6de] py-2 pl-8 pr-3 text-[12px] text-[#1d302e] outline-none focus:border-[#2e765d]"
                />
              </div>

              {searchText.trim().length >= 2 && (
                <div className="mt-2 max-h-[170px] space-y-1 overflow-y-auto rounded-xl border border-[#edf2ee] bg-[#fafcfa] p-1.5">
                  {searchQuery.isLoading && (
                    <div className="px-2 py-2 text-[11.5px] text-[#7b8985]">
                      Searching GeoNames…
                    </div>
                  )}
                  {searchQuery.isError && (
                    <div className="px-2 py-2 text-[11.5px] text-[#a73a2f]">
                      Location search failed. Try a preset below.
                    </div>
                  )}
                  {searchQuery.data &&
                    searchQuery.data.results.length === 0 && (
                      <div className="px-2 py-2 text-[11.5px] text-[#7b8985]">
                        No matching cities found.
                      </div>
                    )}
                  {searchQuery.data?.results.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectLocation({
                          name: item.displayName,
                          latitude: item.latitude,
                          longitude: item.longitude,
                        });
                        setSearchText('');
                        setLocationOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] text-[#233733] hover:bg-[#eaf4ee]"
                    >
                      <span className="truncate pr-2">{item.displayName}</span>
                      <span className="shrink-0 text-[10px] text-[#7c8a84]">
                        {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-3">
                <div className="mb-1.5 text-[10.5px] font-semibold text-[#7b8985]">
                  Quick cities
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {QUICK_LOCATIONS.map((city) => {
                    const active =
                      Math.abs(city.latitude - selectedLocation.latitude) < 0.01 &&
                      Math.abs(city.longitude - selectedLocation.longitude) < 0.01;
                    return (
                      <button
                        key={city.name}
                        type="button"
                        onClick={() => {
                          onSelectLocation(city);
                          setLocationOpen(false);
                        }}
                        className={cn(
                          'flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-[11.5px] transition-colors',
                          active
                            ? 'border-[#205d49] bg-[#eaf4ee] font-semibold text-[#1d5643]'
                            : 'border-[#e8eeea] bg-white text-[#42524c] hover:bg-[#f7faf8]',
                        )}
                      >
                        <span className="truncate">{city.name.split(',')[0]}</span>
                        {active && <Check size={12} className="shrink-0 text-[#205d49]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="mt-3 text-[10px] text-[#84918c]">
                Geocoding powered by Open-Meteo &amp; GeoNames.
              </p>
            </div>
          )}
        </div>

        {/* Manual refresh */}
        {dataMode === 'live' && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh air quality readings"
            title="Refresh live readings"
            className="grid h-9 w-9 place-items-center rounded-xl border border-[#e3eae5] text-[#42534c] transition-colors hover:bg-[#f7faf8] disabled:opacity-50"
          >
            <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
          </button>
        )}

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
              aria-label="Notifications"
              className="absolute right-0 top-12 z-40 w-[300px] rounded-2xl border border-[#e3eae5] bg-white p-4 shadow-lg"
            >
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-[12px] font-bold text-[#1d302e]">
                  Notifications
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setNotices((prev) =>
                      prev.map((item) => ({ ...item, unread: false })),
                    )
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
              className="absolute right-0 top-12 z-40 w-[260px] rounded-2xl border border-[#e3eae5] bg-white p-4 shadow-lg"
            >
              <div className="flex items-center gap-2.5 border-b border-[#edf1ee] pb-3">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-[#dcebe1] text-[13px] font-bold text-[#205d49]">
                  A
                </div>
                <div>
                  <div className="text-[12.5px] font-bold text-[#1d302e]">
                    AirAware Workspace
                  </div>
                  <div className="text-[11px] text-[#7c8a84]">
                    Phase 2 · Live Intelligence
                  </div>
                </div>
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-[#6b7a74]">
                User accounts and saved family health profiles are planned for Phase 3.
              </p>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigateSettings();
                }}
                className="mt-3 w-full rounded-xl bg-[#eaf4ee] px-3 py-2 text-[12px] font-semibold text-[#205d49] hover:bg-[#dcece2]"
              >
                Check Integration Status
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
