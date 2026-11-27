'use client';

import dynamic from 'next/dynamic';
import { MapPin, Radio } from 'lucide-react';
import type { NearbyStationsResult } from '@/services/air-quality/air-quality.types';

const DynamicPollutionMap = dynamic(
  () => import('./PollutionMap').then((mod) => mod.PollutionMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[300px] w-full items-center justify-center rounded-xl border border-[#e6ece7] bg-[#f7faf8] text-[12px] text-[#7b8985]">
        Loading interactive map…
      </div>
    ),
  },
);

interface PollutionMapCardProps {
  latitude: number;
  longitude: number;
  locationName: string;
  aqi: number | null;
  sourceLabel: string;
  stationsResult?: NearbyStationsResult;
  stationsLoading?: boolean;
}

export function PollutionMapCard({
  latitude,
  longitude,
  locationName,
  aqi,
  sourceLabel,
  stationsResult,
  stationsLoading = false,
}: PollutionMapCardProps) {
  const stations = stationsResult?.stations ?? [];

  return (
    <section
      aria-labelledby="pollution-map-heading"
      className="rounded-2xl border border-[#e6ece7] bg-white p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#7c8a84]">
            Location Intelligence &amp; Map
          </span>
          <h2
            id="pollution-map-heading"
            className="mt-1 font-[Manrope,sans-serif] text-[18px] font-bold text-[#1d302e]"
          >
            {locationName} ({latitude.toFixed(3)}, {longitude.toFixed(3)})
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef6f0] px-2.5 py-1 text-[11px] font-semibold text-[#205d49]">
          <MapPin size={12} />
          <span>OpenStreetMap</span>
        </span>
      </div>

      <DynamicPollutionMap
        latitude={latitude}
        longitude={longitude}
        locationName={locationName}
        aqi={aqi}
        sourceLabel={sourceLabel}
        stations={stations}
      />

      <div className="mt-4 rounded-xl border border-[#ebf0ec] bg-[#fafcfa] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#1d302e]">
            <Radio size={14} className="text-[#2e765d]" />
            <span>Nearby Monitoring Stations</span>
          </span>
          {stationsLoading && (
            <span className="text-[11px] text-[#7c8a84]">Checking…</span>
          )}
        </div>

        {!stationsLoading && stationsResult && !stationsResult.supported && (
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#6b7a74]">
            {stationsResult.reason}
          </p>
        )}

        {!stationsLoading &&
          stationsResult?.supported &&
          stations.length === 0 && (
            <p className="mt-1.5 text-[11.5px] text-[#6b7a74]">
              No physical monitoring stations returned within 25 km of these coordinates.
            </p>
          )}

        {stations.length > 0 && (
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {stations.map((station) => (
              <div
                key={station.id}
                className="rounded-lg border border-[#e3eae5] bg-white p-2.5 text-[11.5px]"
              >
                <div className="font-bold text-[#1d302e]">{station.name}</div>
                <div className="mt-0.5 text-[10.5px] text-[#7c8a84]">
                  {station.distanceKm !== null
                    ? `${station.distanceKm} km away`
                    : 'Distance unavailable'}{' '}
                  · {station.provider}
                </div>
                {station.pollutants.length > 0 && (
                  <div className="mt-1 text-[10.5px] text-[#205d49]">
                    {station.pollutants
                      .slice(0, 3)
                      .map((p) => `${p.code}: ${p.value} ${p.unit}`)
                      .join(' · ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
