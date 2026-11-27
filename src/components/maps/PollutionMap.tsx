'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { getAqiCategoryMeta } from '@/lib/aqi-utils';
import type { NearbyStation } from '@/services/air-quality/air-quality.types';

interface PollutionMapProps {
  latitude: number;
  longitude: number;
  locationName: string;
  aqi: number | null;
  sourceLabel: string;
  stations: readonly NearbyStation[];
}

export function PollutionMap({
  latitude,
  longitude,
  locationName,
  aqi,
  sourceLabel,
  stations,
}: PollutionMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [latitude, longitude],
      zoom: 11,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [latitude, longitude]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    map.setView([latitude, longitude], 11, { animate: true });

    const color =
      aqi !== null ? getAqiCategoryMeta(aqi).color : '#5b6b64';
    const categoryText =
      aqi !== null ? getAqiCategoryMeta(aqi).category : 'Unavailable';

    const locationMarker = L.circleMarker([latitude, longitude], {
      radius: 12,
      color: '#ffffff',
      weight: 3,
      fillColor: color,
      fillOpacity: 0.95,
    });

    const popupEl = document.createElement('div');
    const titleEl = document.createElement('strong');
    titleEl.textContent = locationName;
    popupEl.appendChild(titleEl);
    popupEl.appendChild(document.createElement('br'));
    const aqiLine = document.createElement('span');
    aqiLine.textContent =
      aqi !== null
        ? `AQI ${aqi} (${categoryText})`
        : 'AQI unavailable';
    popupEl.appendChild(aqiLine);
    popupEl.appendChild(document.createElement('br'));
    const srcLine = document.createElement('small');
    srcLine.textContent = sourceLabel;
    popupEl.appendChild(srcLine);

    locationMarker.bindPopup(popupEl);
    locationMarker.addTo(group);

    for (const station of stations) {
      const stationMarker = L.circleMarker(
        [station.latitude, station.longitude],
        {
          radius: 8,
          color: '#205d49',
          weight: 2,
          fillColor: '#ffffff',
          fillOpacity: 0.95,
        },
      );

      const stationPopup = document.createElement('div');
      const stName = document.createElement('strong');
      stName.textContent = station.name;
      stationPopup.appendChild(stName);

      if (station.distanceKm !== null) {
        stationPopup.appendChild(document.createElement('br'));
        const dist = document.createElement('small');
        dist.textContent = `${station.distanceKm} km away · ${station.provider}`;
        stationPopup.appendChild(dist);
      }

      if (station.pollutants.length > 0) {
        stationPopup.appendChild(document.createElement('br'));
        const readings = document.createElement('small');
        readings.textContent = station.pollutants
          .slice(0, 4)
          .map((p) => `${p.code}: ${p.value} ${p.unit}`)
          .join(' · ');
        stationPopup.appendChild(readings);
      }

      stationMarker.bindPopup(stationPopup);
      stationMarker.addTo(group);
    }
  }, [latitude, longitude, locationName, aqi, sourceLabel, stations]);

  return (
    <div
      ref={containerRef}
      className="h-[300px] w-full rounded-xl border border-[#e2eae4]"
      aria-label={`Interactive air quality map centered on ${locationName}`}
    />
  );
}
