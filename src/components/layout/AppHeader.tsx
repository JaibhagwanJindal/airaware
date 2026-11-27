'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
  Wind,
} from 'lucide-react';
import { useLocationSearchQuery } from '@/hooks/useAirAwareData';
import type { SelectedGeoLocation } from '@/hooks/useAirAwareData';
import { cn } from '@/lib/utils';

export const QUICK_LOCATIONS: readonly SelectedGeoLocation[] = [
  { name: 'New Delhi, India', latitude: 28.6139, longitude: 77.209 },
  { name: 'Gurugram, India', latitude: 28.4595, longitude: 77.0266 },
  { name: 'Chandigarh, India', latitude: 30.7333, longitude: 76.7794 },
  { name: 'Ambala, India', latitude: 30.3782, longitude: 76.7767 },
  { name: 'Mumbai, India', latitude: 19.076, longitude: 72.8777 },
  { name: 'Bengaluru, India', latitude: 12.9716, longitude: 77.5946 },
] as const;

interface AppHeaderProps {
  selectedLocation: SelectedGeoLocation;
  onSelectLocation: (loc: SelectedGeoLocation) => void;
  dataMode: 'live' | 'demo';
  onChangeDataMode: (mode: 'live' | 'demo') => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export function AppHeader({
  selectedLocation,
  onSelectLocation,
  dataMode,
  onChangeDataMode,
  onRefresh,
  isRefreshing,
}: AppHeaderProps) {
  const [locationOpen, setLocationOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [geoPending, setGeoPending] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const searchQuery = useLocationSearchQuery(submittedSearch);

  useEffect(() => {
    if (!locationOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLocationOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setLocationOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [locationOpen]);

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
          setGeoMessage('Location permission was denied. Please select a city manually.');
        } else {
          setGeoMessage('Unable to determine location. Please select a city manually.');
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 120_000 },
    );
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#e5ece7] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#205d49] text-white shadow-xs">
            <Wind size={20} strokeWidth={2.4} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-[Manrope,sans-serif] text-[18px] font-extrabold tracking-tight text-[#142823]">
                airaware
              </span>
              <span className="hidden rounded-full bg-[#eaf4ee] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#205d49] sm:inline-block">
                AI Assistant
              </span>
            </div>
            <p className="hidden text-[10.5px] text-[#63756d] sm:block">
              Winter Smog &amp; Urban Air Quality Guide
            </p>
          </div>
        </div>

        {/* Center / Right controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Location Selector */}
          <div className="relative" ref={popoverRef}>
            <button
              ref={triggerRef}
              type="button"
              onClick={() => setLocationOpen((o) => !o)}
              aria-expanded={locationOpen}
              aria-haspopup="dialog"
              aria-label={`Selected location: ${selectedLocation.name}`}
              className="flex items-center gap-2 rounded-xl border border-[#d6e3da] bg-[#f8faf9] px-3 py-1.5 text-[12.5px] font-semibold text-[#1d302e] transition-colors hover:border-[#205d49]/60 hover:bg-white"
            >
              <MapPin size={14} className="text-[#205d49]" />
              <span className="max-w-[140px] truncate sm:max-w-[200px]">
                {selectedLocation.name}
              </span>
              <ChevronDown size={13} className="text-[#7c8e86]" />
            </button>

            {locationOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-[#d7e4dc] bg-white p-3 shadow-xl z-50">
                <div className="flex items-center justify-between border-b border-[#edf2ee] pb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#63756d]">
                    Choose Location
                  </span>
                  <button
                    type="button"
                    onClick={handleUseMyLocation}
                    disabled={geoPending}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#205d49] hover:bg-[#edf5f0] disabled:opacity-50"
                  >
                    <LocateFixed size={12} />
                    <span>{geoPending ? 'Detecting…' : 'Use GPS'}</span>
                  </button>
                </div>

                {geoMessage && (
                  <div className="mt-2 rounded-md bg-[#fef3f2] p-2 text-[11px] text-[#b8382c]">
                    {geoMessage}
                  </div>
                )}

                {/* Submit-based search input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSubmittedSearch(searchText.trim());
                  }}
                  className="mt-2 flex items-center gap-1.5"
                >
                  <div className="relative flex-1">
                    <Search
                      size={13}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8b9c94]"
                    />
                    <input
                      type="text"
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="Search city & press Enter..."
                      aria-label="Search city"
                      className="w-full rounded-lg border border-[#d7e4dc] bg-[#fafcfb] py-1.5 pr-2.5 pl-8 text-[12px] text-[#1d302e] placeholder:text-[#8b9c94] focus:border-[#205d49] focus:outline-hidden"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searchText.trim().length < 2 || searchQuery.isFetching}
                    className="rounded-lg bg-[#205d49] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#184838] disabled:opacity-40"
                  >
                    {searchQuery.isFetching ? '…' : 'Go'}
                  </button>
                </form>

                {/* Search results or Quick locations */}
                <div className="mt-2.5 max-h-48 space-y-0.5 overflow-y-auto">
                  {submittedSearch && searchQuery.data && searchQuery.data.results.length > 0 ? (
                    searchQuery.data.results.map((loc) => (
                      <button
                        key={`${loc.latitude}-${loc.longitude}`}
                        type="button"
                        onClick={() => {
                          onSelectLocation({
                            name: loc.displayName || loc.name,
                            latitude: loc.latitude,
                            longitude: loc.longitude,
                          });
                          setLocationOpen(false);
                          setSearchText('');
                          setSubmittedSearch('');
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] hover:bg-[#edf5f0]"
                      >
                        <span className="truncate">{loc.displayName || loc.name}</span>
                        {(loc.displayName || loc.name) === selectedLocation.name && (
                          <Check size={13} className="text-[#205d49]" />
                        )}
                      </button>
                    ))
                  ) : submittedSearch && searchQuery.data && searchQuery.data.results.length === 0 ? (
                    <div className="px-2.5 py-2 text-[11.5px] text-[#6b7d75]">
                      No cities found for &ldquo;{submittedSearch}&rdquo;. Try another query.
                    </div>
                  ) : (
                    QUICK_LOCATIONS.map((loc) => (
                      <button
                        key={loc.name}
                        type="button"
                        onClick={() => {
                          onSelectLocation(loc);
                          setLocationOpen(false);
                        }}
                        className={cn(
                          'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-colors',
                          loc.name === selectedLocation.name
                            ? 'bg-[#edf5f0] font-semibold text-[#205d49]'
                            : 'text-[#33463f] hover:bg-[#f6f9f7]',
                        )}
                      >
                        <span>{loc.name}</span>
                        {loc.name === selectedLocation.name && (
                          <Check size={13} className="text-[#205d49]" />
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Live / Demo Mode switcher */}
          <div
            role="group"
            aria-label="Data source mode"
            className="flex rounded-xl border border-[#dce6df] bg-[#f5f8f6] p-0.5 text-[11px] font-semibold"
          >
            <button
              type="button"
              aria-pressed={dataMode === 'live'}
              onClick={() => onChangeDataMode('live')}
              className={cn(
                'rounded-lg px-2.5 py-1 transition-colors',
                dataMode === 'live'
                  ? 'bg-[#205d49] text-white shadow-2xs'
                  : 'text-[#63756d] hover:text-[#1d302e]',
              )}
            >
              Live
            </button>
            <button
              type="button"
              aria-pressed={dataMode === 'demo'}
              onClick={() => onChangeDataMode('demo')}
              className={cn(
                'rounded-lg px-2.5 py-1 transition-colors',
                dataMode === 'demo'
                  ? 'bg-[#96552e] text-white shadow-2xs'
                  : 'text-[#63756d] hover:text-[#1d302e]',
              )}
            >
              Demo
            </button>
          </div>

          {/* Refresh */}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh air quality data"
            title="Refresh air quality data"
            className="grid h-9 w-9 place-items-center rounded-xl border border-[#d6e3da] bg-white text-[#33463f] transition-colors hover:border-[#205d49] hover:text-[#205d49] disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={cn(isRefreshing && 'animate-spin text-[#205d49]')}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
