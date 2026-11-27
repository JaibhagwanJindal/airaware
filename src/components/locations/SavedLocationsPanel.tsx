'use client';

import { Bookmark, MapPin, Star, Trash2 } from 'lucide-react';
import type { SelectedGeoLocation } from '@/hooks/useAirAwareData';
import { cn } from '@/lib/utils';
import type { SavedLocationRecord } from '@/services/user/user-data.service';

interface SavedLocationsPanelProps {
  isAuthenticated: boolean;
  savedLocations: readonly SavedLocationRecord[];
  isLoading: boolean;
  currentGeo: SelectedGeoLocation;
  onSelectLocation: (loc: SelectedGeoLocation) => void;
  onSaveCurrent: () => void;
  onSetDefault: (id: string) => void;
  onDelete: (id: string) => void;
  isSaving: boolean;
  saveError: string | null;
  onOpenAuth: () => void;
}

export function SavedLocationsPanel({
  isAuthenticated,
  savedLocations,
  isLoading,
  currentGeo,
  onSelectLocation,
  onSaveCurrent,
  onSetDefault,
  onDelete,
  isSaving,
  saveError,
  onOpenAuth,
}: SavedLocationsPanelProps) {
  const alreadySaved = savedLocations.some(
    (loc) =>
      Math.abs(loc.latitude - currentGeo.latitude) < 0.01 &&
      Math.abs(loc.longitude - currentGeo.longitude) < 0.01,
  );

  return (
    <section
      aria-labelledby="saved-locations-heading"
      className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
            Saved Locations
          </span>
          <h2
            id="saved-locations-heading"
            className="mt-1 font-[Manrope,sans-serif] text-[18px] font-bold text-[#1d302e]"
          >
            Quick-switch locations
          </h2>
        </div>

        {isAuthenticated ? (
          <button
            type="button"
            onClick={onSaveCurrent}
            disabled={alreadySaved || isSaving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#205d49] px-3.5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#174636] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Bookmark size={14} />
            <span>
              {alreadySaved
                ? 'Current city saved'
                : isSaving
                  ? 'Saving…'
                  : `Save ${currentGeo.name.split(',')[0]}`}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#205d49] px-3.5 py-2 text-[12px] font-semibold text-[#205d49] hover:bg-[#eaf4ee]"
          >
            <Bookmark size={14} />
            <span>Sign in to save locations</span>
          </button>
        )}
      </div>

      {saveError && (
        <p className="mt-3 rounded-xl border border-[#efc8c4] bg-[#fdf3f2] p-2.5 text-[12px] text-[#9e362c]">
          {saveError}
        </p>
      )}

      {!isAuthenticated ? (
        <p className="mt-3 text-[12px] text-[#6d7c76]">
          Sign in with your AirAware account to save up to 10 cities, pick a default location, and
          sync your routine across devices.
        </p>
      ) : isLoading ? (
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="h-16 animate-pulse rounded-xl bg-[#f4f7f5]" />
          <div className="h-16 animate-pulse rounded-xl bg-[#f4f7f5]" />
        </div>
      ) : savedLocations.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-[#dce5de] bg-[#fafcfa] p-4 text-[12px] text-[#6d7c76]">
          No saved locations yet. Click &ldquo;Save {currentGeo.name.split(',')[0]}&rdquo; above
          to bookmark your first city.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {savedLocations.map((loc) => {
            const isCurrent =
              Math.abs(loc.latitude - currentGeo.latitude) < 0.01 &&
              Math.abs(loc.longitude - currentGeo.longitude) < 0.01;
            return (
              <div
                key={loc.id}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-xl border p-3 transition-colors',
                  isCurrent
                    ? 'border-[#205d49] bg-[#f3f9f5]'
                    : 'border-[#e8eeea] bg-[#fafcfa] hover:border-[#cfdcd3]',
                )}
              >
                <button
                  type="button"
                  onClick={() =>
                    onSelectLocation({
                      name: loc.name,
                      latitude: loc.latitude,
                      longitude: loc.longitude,
                    })
                  }
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#1d302e]">
                    <MapPin size={13} className="shrink-0 text-[#2e765d]" />
                    <span className="truncate">{loc.name}</span>
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-[#7c8a84]">
                    {loc.isDefault ? 'Preferred default' : 'Saved location'} ·{' '}
                    {loc.latitude.toFixed(2)}, {loc.longitude.toFixed(2)}
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSetDefault(loc.id)}
                    aria-label={
                      loc.isDefault
                        ? `${loc.name} is preferred default`
                        : `Set ${loc.name} as default`
                    }
                    title="Set as default location"
                    className={cn(
                      'grid h-7 w-7 place-items-center rounded-lg transition-colors',
                      loc.isDefault
                        ? 'bg-[#eaf4ee] text-[#205d49]'
                        : 'text-[#84918c] hover:bg-[#eef2ef]',
                    )}
                  >
                    <Star
                      size={13}
                      fill={loc.isDefault ? 'currentColor' : 'none'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(loc.id)}
                    aria-label={`Remove ${loc.name}`}
                    title="Remove saved location"
                    className="grid h-7 w-7 place-items-center rounded-lg text-[#84918c] hover:bg-[#fdf2f0] hover:text-[#b03c32]"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
