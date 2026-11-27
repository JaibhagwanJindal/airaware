'use client';

import { useState } from 'react';
import {
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  LocateFixed,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  RefreshCw,
  Search,
  User,
} from 'lucide-react';
import { useLocationSearchQuery } from '@/hooks/useAirAwareData';
import type { SelectedGeoLocation } from '@/hooks/useAirAwareData';
import { cn } from '@/lib/utils';
import type {
  NotificationRecord,
  SavedLocationRecord,
} from '@/services/user/user-data.service';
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
  savedLocations: readonly SavedLocationRecord[];
  onSaveCurrentLocation: () => void;
  dataMode: 'live' | 'demo';
  onChangeDataMode: (mode: 'live' | 'demo') => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  onOpenMobileMenu: () => void;
  onNavigateSettings: () => void;
  userEmail: string | null;
  userDisplayName: string | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  notifications: readonly NotificationRecord[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
}

export function TopNav({
  activeNav,
  selectedLocation,
  onSelectLocation,
  savedLocations,
  onSaveCurrentLocation,
  dataMode,
  onChangeDataMode,
  onRefresh,
  isRefreshing,
  onOpenMobileMenu,
  onNavigateSettings,
  userEmail,
  userDisplayName,
  onOpenAuth,
  onSignOut,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}: TopNavProps) {
  const [locationOpen, setLocationOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [geoPending, setGeoPending] = useState(false);

  const isAuthenticated = Boolean(userEmail);
  const searchQuery = useLocationSearchQuery(searchText);
  const activeTitle =
    SIDEBAR_NAV_ITEMS.find((item) => item.id === activeNav)?.label ?? 'Overview';

  const unreadCount = isAuthenticated
    ? notifications.filter((n) => n.readAt === null).length
    : 0;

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

  const initials = (userDisplayName || userEmail || 'A')
    .trim()
    .charAt(0)
    .toUpperCase();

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

      <div className="flex items-center gap-2 sm:gap-2.5">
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
            className="flex max-w-[175px] items-center gap-2 rounded-xl border border-[#e3eae5] bg-white px-3 py-2 text-[12px] font-medium text-[#34463f] transition-colors hover:border-[#cddad1] hover:bg-[#f8fbf9] sm:max-w-[230px]"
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
                <div className="mt-2 max-h-[160px] space-y-1 overflow-y-auto rounded-xl border border-[#edf2ee] bg-[#fafcfa] p-1.5">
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

              {isAuthenticated && savedLocations.length > 0 && (
                <div className="mt-3">
                  <div className="mb-1.5 text-[10.5px] font-semibold text-[#205d49]">
                    Saved locations
                  </div>
                  <div className="space-y-1">
                    {savedLocations.slice(0, 4).map((loc) => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => {
                          onSelectLocation({
                            name: loc.name,
                            latitude: loc.latitude,
                            longitude: loc.longitude,
                          });
                          setLocationOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg border border-[#e3eae5] bg-[#f7faf8] px-2.5 py-1.5 text-left text-[11.5px] font-medium text-[#1d302e] hover:bg-[#eaf4ee]"
                      >
                        <span className="truncate">{loc.name}</span>
                        {loc.isDefault && (
                          <span className="text-[10px] font-bold text-[#205d49]">
                            Default
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-3">
                <div className="mb-1.5 text-[10.5px] font-semibold text-[#7b8985]">
                  Quick cities
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {QUICK_LOCATIONS.map((city) => {
                    const active =
                      Math.abs(city.latitude - selectedLocation.latitude) <
                        0.01 &&
                      Math.abs(city.longitude - selectedLocation.longitude) <
                        0.01;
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
                        <span className="truncate">
                          {city.name.split(',')[0]}
                        </span>
                        {active && (
                          <Check size={12} className="shrink-0 text-[#205d49]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveCurrentLocation();
                    setLocationOpen(false);
                  }}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#205d49] bg-[#f4faf6] py-1.5 text-[11.5px] font-semibold text-[#205d49] hover:bg-[#eaf4ee]"
                >
                  <Bookmark size={12} />
                  <span>Save {selectedLocation.name.split(',')[0]}</span>
                </button>
              )}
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

        {/* Notifications Centre */}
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
                aria-label={`${unreadCount} unread notifications`}
                className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#e68b5c] px-1 text-[9px] font-bold text-white"
              >
                {unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div
              role="dialog"
              aria-label="Notification centre"
              className="absolute right-0 top-12 z-40 w-[320px] rounded-2xl border border-[#e3eae5] bg-white p-4 shadow-xl"
            >
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-[12.5px] font-bold text-[#1d302e]">
                  Notification Centre
                </span>
                {isAuthenticated && unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="text-[11px] font-semibold text-[#2e765d] hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {!isAuthenticated ? (
                <div className="space-y-2.5">
                  <p className="text-[11.5px] leading-relaxed text-[#6b7a74]">
                    Sign in to configure AQI threshold alerts and receive in-app notifications.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsOpen(false);
                      onOpenAuth();
                    }}
                    className="w-full rounded-xl bg-[#205d49] py-2 text-[11.5px] font-semibold text-white hover:bg-[#174636]"
                  >
                    Sign in for alerts
                  </button>
                </div>
              ) : notifications.length === 0 ? (
                <div className="space-y-2.5">
                  <p className="rounded-xl border border-dashed border-[#dce5de] bg-[#fafcfa] p-3 text-[11.5px] text-[#6b7a74]">
                    No alert notifications yet. Configure an AQI threshold under Settings.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsOpen(false);
                      onNavigateSettings();
                    }}
                    className="w-full rounded-xl bg-[#eaf4ee] py-2 text-[11.5px] font-semibold text-[#205d49] hover:bg-[#dcece2]"
                  >
                    Configure AQI Alerts
                  </button>
                </div>
              ) : (
                <div className="max-h-[260px] space-y-2 overflow-y-auto">
                  {notifications.map((notice) => {
                    const unread = notice.readAt === null;
                    return (
                      <div
                        key={notice.id}
                        className={cn(
                          'rounded-xl border p-2.5',
                          unread
                            ? 'border-[#dceae0] bg-[#f4faf6]'
                            : 'border-[#edf1ee] bg-[#fafbfa]',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-[12px] font-semibold text-[#1d302e]">
                            {notice.title}
                          </div>
                          {unread && (
                            <button
                              type="button"
                              onClick={() => onMarkNotificationRead(notice.id)}
                              className="shrink-0 text-[10px] font-semibold text-[#205d49] hover:underline"
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#6b7a74]">
                          {notice.message}
                        </p>
                        <div className="mt-1 text-[10px] text-[#8b9691]">
                          {new Date(notice.createdAt).toLocaleString()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Auth / Profile */}
        <div className="relative">
          {isAuthenticated ? (
            <button
              type="button"
              aria-label="User profile menu"
              aria-expanded={profileOpen}
              onClick={() => {
                const next = !profileOpen;
                closeAllPopovers();
                setProfileOpen(next);
              }}
              className="grid h-9 w-9 place-items-center rounded-full bg-[#205d49] text-[12px] font-bold text-white ring-1 ring-[#cce1d4] transition-colors hover:bg-[#174636]"
            >
              {initials}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#205d49] px-3 py-2 text-[12px] font-semibold text-white hover:bg-[#174636]"
            >
              <LogIn size={14} />
              <span>Sign in</span>
            </button>
          )}

          {profileOpen && isAuthenticated && (
            <div
              role="dialog"
              aria-label="Profile menu"
              className="absolute right-0 top-12 z-40 w-[260px] rounded-2xl border border-[#e3eae5] bg-white p-4 shadow-xl"
            >
              <div className="flex items-center gap-2.5 border-b border-[#edf1ee] pb-3">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-[#dcebe1] text-[13px] font-bold text-[#205d49]">
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[12.5px] font-bold text-[#1d302e]">
                    {userDisplayName || 'AirAware Member'}
                  </div>
                  <div className="truncate text-[11px] text-[#7c8a84]">
                    {userEmail}
                  </div>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onNavigateSettings();
                  }}
                  className="flex w-full items-center gap-2 rounded-xl bg-[#eaf4ee] px-3 py-2 text-[12px] font-semibold text-[#205d49] hover:bg-[#dcece2]"
                >
                  <User size={14} />
                  <span>Preferences &amp; Alerts</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onSignOut();
                  }}
                  className="flex w-full items-center gap-2 rounded-xl border border-[#e8eeea] px-3 py-2 text-[12px] font-semibold text-[#6c7b75] hover:bg-[#fdf2f0] hover:text-[#9e362c]"
                >
                  <LogOut size={14} />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
