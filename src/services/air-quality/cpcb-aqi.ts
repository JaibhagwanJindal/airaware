import { getAqiCategoryMeta } from '@/lib/aqi-utils';
import type { AqiCategory, PollutantCode } from '@/types/air-quality';
import type { NormalizedPollutant } from './air-quality.types';

interface BreakpointBand {
  cLo: number;
  cHi: number;
  iLo: number;
  iHi: number;
}

/**
 * Official CPCB National Air Quality Index (NAQI) 0–500 breakpoint tables.
 * Units:
 * - PM2.5, PM10, NO2, SO2, O3: µg/m³
 * - CO: mg/m³
 */
export const CPCB_BREAKPOINTS: Record<PollutantCode, readonly BreakpointBand[]> = {
  'PM2.5': [
    { cLo: 0, cHi: 30, iLo: 0, iHi: 50 },
    { cLo: 30, cHi: 60, iLo: 51, iHi: 100 },
    { cLo: 60, cHi: 90, iLo: 101, iHi: 200 },
    { cLo: 90, cHi: 120, iLo: 201, iHi: 300 },
    { cLo: 120, cHi: 250, iLo: 301, iHi: 400 },
    { cLo: 250, cHi: 380, iLo: 401, iHi: 500 },
  ],
  PM10: [
    { cLo: 0, cHi: 50, iLo: 0, iHi: 50 },
    { cLo: 50, cHi: 100, iLo: 51, iHi: 100 },
    { cLo: 100, cHi: 250, iLo: 101, iHi: 200 },
    { cLo: 250, cHi: 350, iLo: 201, iHi: 300 },
    { cLo: 350, cHi: 430, iLo: 301, iHi: 400 },
    { cLo: 430, cHi: 550, iLo: 401, iHi: 500 },
  ],
  'NO₂': [
    { cLo: 0, cHi: 40, iLo: 0, iHi: 50 },
    { cLo: 40, cHi: 80, iLo: 51, iHi: 100 },
    { cLo: 80, cHi: 180, iLo: 101, iHi: 200 },
    { cLo: 180, cHi: 280, iLo: 201, iHi: 300 },
    { cLo: 280, cHi: 400, iLo: 301, iHi: 400 },
    { cLo: 400, cHi: 520, iLo: 401, iHi: 500 },
  ],
  'SO₂': [
    { cLo: 0, cHi: 40, iLo: 0, iHi: 50 },
    { cLo: 40, cHi: 80, iLo: 51, iHi: 100 },
    { cLo: 80, cHi: 380, iLo: 101, iHi: 200 },
    { cLo: 380, cHi: 800, iLo: 201, iHi: 300 },
    { cLo: 800, cHi: 1600, iLo: 301, iHi: 400 },
    { cLo: 1600, cHi: 2400, iLo: 401, iHi: 500 },
  ],
  CO: [
    { cLo: 0, cHi: 1.0, iLo: 0, iHi: 50 },
    { cLo: 1.0, cHi: 2.0, iLo: 51, iHi: 100 },
    { cLo: 2.0, cHi: 10.0, iLo: 101, iHi: 200 },
    { cLo: 10.0, cHi: 17.0, iLo: 201, iHi: 300 },
    { cLo: 17.0, cHi: 34.0, iLo: 301, iHi: 400 },
    { cLo: 34.0, cHi: 50.0, iLo: 401, iHi: 500 },
  ],
  'O₃': [
    { cLo: 0, cHi: 50, iLo: 0, iHi: 50 },
    { cLo: 50, cHi: 100, iLo: 51, iHi: 100 },
    { cLo: 100, cHi: 168, iLo: 101, iHi: 200 },
    { cLo: 168, cHi: 208, iLo: 201, iHi: 300 },
    { cLo: 208, cHi: 748, iLo: 301, iHi: 400 },
    { cLo: 748, cHi: 1000, iLo: 401, iHi: 500 },
  ],
};

export const CPCB_STANDARD_LABEL = 'Indicative CPCB NAQI (0–500)';

/**
 * Converts CO concentration from µg/m³ (returned by Open-Meteo) to mg/m³ (required by CPCB).
 * Returns null if input is null/invalid.
 */
export function convertMicrogramsToMilligramsPerCubicMeter(
  ugPerM3: number | null | undefined,
): number | null {
  if (ugPerM3 === null || ugPerM3 === undefined || !Number.isFinite(ugPerM3) || ugPerM3 < 0) {
    return null;
  }
  return Math.round((ugPerM3 / 1000) * 100) / 100;
}

export function calculateCpcbSubIndex(
  code: PollutantCode,
  concentration: number | null | undefined,
): number | null {
  if (
    concentration === null ||
    concentration === undefined ||
    !Number.isFinite(concentration) ||
    concentration < 0
  ) {
    return null;
  }

  const bands = CPCB_BREAKPOINTS[code];
  const lastBand = bands[bands.length - 1];
  if (concentration >= lastBand.cHi) {
    return 500;
  }

  const band =
    bands.find((b) => concentration >= b.cLo && concentration <= b.cHi) ??
    lastBand;
  const span = band.cHi - band.cLo;
  if (span <= 0) return band.iLo;

  const raw = ((band.iHi - band.iLo) / span) * (concentration - band.cLo) + band.iLo;
  return Math.max(0, Math.min(500, Math.round(raw)));
}

export function subIndexToPollutantStatus(
  subIndex: number | null,
): NormalizedPollutant['status'] {
  if (subIndex === null) return 'Unavailable';
  if (subIndex <= 50) return 'Good';
  if (subIndex <= 100) return 'Moderate';
  if (subIndex <= 200) return 'Elevated';
  return 'High';
}

export interface CpcbOverallResult {
  aqi: number | null;
  category: AqiCategory | null;
  prominentPollutant: PollutantCode | null;
  validCount: number;
  meetsMinimumRule: boolean;
  note: string | null;
}

/**
 * Computes CPCB NAQI overall AQI using the official maximum sub-index rule.
 * Minimum data rule: at least 3 valid pollutants AND at least one of PM2.5 or PM10.
 */
export function calculateOverallCpcbAqi(
  subIndices: Partial<Record<PollutantCode, number | null>>,
): CpcbOverallResult {
  const validEntries = (Object.entries(subIndices) as Array<[PollutantCode, number | null | undefined]>)
    .filter((entry): entry is [PollutantCode, number] =>
      typeof entry[1] === 'number' && Number.isFinite(entry[1]),
    );

  const hasParticulate =
    typeof subIndices['PM2.5'] === 'number' ||
    typeof subIndices['PM10'] === 'number';

  if (validEntries.length < 3 || !hasParticulate) {
    return {
      aqi: null,
      category: null,
      prominentPollutant: null,
      validCount: validEntries.length,
      meetsMinimumRule: false,
      note: 'CPCB AQI requires at least 3 valid pollutants including PM2.5 or PM10.',
    };
  }

  let maxEntry = validEntries[0];
  for (const entry of validEntries) {
    if (entry[1] > maxEntry[1]) {
      maxEntry = entry;
    }
  }

  const aqi = Math.max(0, Math.min(500, Math.round(maxEntry[1])));
  const category = getAqiCategoryMeta(aqi).category;

  return {
    aqi,
    category,
    prominentPollutant: maxEntry[0],
    validCount: validEntries.length,
    meetsMinimumRule: true,
    note: null,
  };
}
