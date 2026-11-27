import type { AqiOverviewProps } from '@/components/dashboard/AqiOverviewCard';
import type { SelectedGeoLocation } from '@/hooks/useAirAwareData';
import { getAqiCategoryMeta } from '@/lib/aqi-utils';
import type { VerifiedReadingContext } from '@/services/ai/ai-prompts';
import type { NormalizedAirQualityReading } from '@/services/air-quality/air-quality.types';
import { CPCB_STANDARD_LABEL } from '@/services/air-quality/cpcb-aqi';
import type { DemoLocationSnapshot, PollutantReading } from '@/types/air-quality';

export interface OverviewBuilderInput {
  isLive: boolean;
  selectedGeo: SelectedGeoLocation;
  demoSnapshot?: DemoLocationSnapshot;
  liveReading: NormalizedAirQualityReading | null;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
}

/**
 * Normalizes live, loading, error, and explicit demo states into props for AqiOverviewCard.
 */
export function buildOverviewProps({
  isLive,
  selectedGeo,
  demoSnapshot,
  liveReading,
  isLoading,
  isError,
  errorMessage,
}: OverviewBuilderInput): AqiOverviewProps {
  if (!isLive) {
    const demoAqi = demoSnapshot?.aqi ?? 286;
    return {
      locationName: demoSnapshot?.name ?? selectedGeo.name,
      aqi: demoAqi,
      aqiCategory: getAqiCategoryMeta(demoAqi).category,
      aqiScale: demoSnapshot?.aqiScale ?? CPCB_STANDARD_LABEL,
      headline: demoSnapshot?.headline ?? 'Elevated winter smog scenario',
      description:
        demoSnapshot?.description ??
        'Particulate concentrations elevated during morning and evening hours.',
      sourceLabel: 'Demo Simulation Dataset',
      sourceBadgeText: 'DEMO DATA',
      sourceBadgeTone: 'demo',
      timestampLabel: demoSnapshot?.updatedLabel ?? 'Demonstration scenario',
      limitations: [
        'Explicit Demo Mode — Switch to Live Data in the header for Open-Meteo observations.',
      ],
      isLoading: false,
    };
  }

  if (isLoading || !liveReading) {
    return {
      locationName: selectedGeo.name,
      aqi: null,
      aqiCategory: null,
      aqiScale: CPCB_STANDARD_LABEL,
      headline: isError
        ? 'Live air-quality provider unavailable'
        : 'Connecting to live air sensors…',
      description: isError
        ? (errorMessage ?? 'Upstream provider request failed.')
        : 'Retrieving fresh atmospheric composition from Open-Meteo CAMS.',
      sourceLabel: 'Open-Meteo CAMS',
      sourceBadgeText: isError ? 'UNAVAILABLE' : 'LOADING',
      sourceBadgeTone: isError ? 'stale' : 'modelled',
      timestampLabel: 'Contacting data server…',
      isLoading,
    };
  }

  return {
    locationName: liveReading.locationName,
    aqi: liveReading.aqi,
    aqiCategory: liveReading.aqiCategory,
    aqiScale: liveReading.aqiStandard,
    prominentPollutant: liveReading.prominentPollutant,
    headline: `${liveReading.aqiCategory ?? 'Current'} Air Quality in ${liveReading.locationName}`,
    description: `Primary pollutant is ${liveReading.prominentPollutant ?? 'PM2.5'} with an index value of ${liveReading.aqi ?? 'N/A'}. Calculated under ${liveReading.aqiStandard}.`,
    sourceLabel: 'Open-Meteo Air Quality (Copernicus CAMS)',
    sourceBadgeText:
      liveReading.sourceType === 'station' ? 'LIVE SENSOR' : 'CAMS MODELLED',
    sourceBadgeTone: liveReading.sourceType === 'station' ? 'live' : 'modelled',
    timestampLabel: `Updated ${new Date(liveReading.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    limitations: liveReading.dataQuality.limitations,
    isLoading: false,
  };
}

/**
 * Builds a grounded demo VerifiedReadingContext when the user asks questions in Demo mode.
 */
export function buildDemoVerifiedContext(
  selectedGeo: SelectedGeoLocation,
  demoSnapshot?: DemoLocationSnapshot,
): VerifiedReadingContext {
  const demoAqi = demoSnapshot?.aqi ?? 286;
  const fallbackPollutants = demoSnapshot
    ? demoSnapshot.pollutants.map((p: PollutantReading) => ({
        code: p.code,
        name: p.name,
        value: p.value,
        unit: p.unit,
        status: p.status,
      }))
    : [];

  return {
    locationName: demoSnapshot?.name ?? selectedGeo.name,
    latitude: selectedGeo.latitude,
    longitude: selectedGeo.longitude,
    aqi: demoAqi,
    aqiCategory: getAqiCategoryMeta(demoAqi).category,
    aqiStandard: CPCB_STANDARD_LABEL,
    prominentPollutant: 'PM2.5',
    pollutants: fallbackPollutants,
    measuredAt: new Date().toISOString(),
    fetchedAt: new Date().toISOString(),
    provider: 'demo',
    sourceType: 'modelled',
    limitations: ['Demo mode simulation'],
  };
}
