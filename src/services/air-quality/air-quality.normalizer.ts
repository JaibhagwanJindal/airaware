import type { PollutantCode } from '@/types/air-quality';
import type {
  AirQualitySourceType,
  DailyTrendSummary,
  HourlyTrendPoint,
  NormalizedAirQualityReading,
  NormalizedPollutant,
} from './air-quality.types';
import {
  CPCB_STANDARD_LABEL,
  calculateCpcbSubIndex,
  calculateOverallCpcbAqi,
  subIndexToPollutantStatus,
} from './cpcb-aqi';

export interface RawPollutantInput {
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  so2: number | null;
  coMgPerM3: number | null;
  o3: number | null;
}

interface PollutantMeta {
  code: PollutantCode;
  name: string;
  unit: string;
  contextLabel: string;
  key: keyof RawPollutantInput;
}

const POLLUTANT_DEFS: readonly PollutantMeta[] = [
  {
    code: 'PM2.5',
    name: 'Fine Particulates',
    unit: 'µg/m³',
    contextLabel: 'Fine breathable particulate matter',
    key: 'pm25',
  },
  {
    code: 'PM10',
    name: 'Coarse Particulates',
    unit: 'µg/m³',
    contextLabel: 'Dust, smoke & suspended particles',
    key: 'pm10',
  },
  {
    code: 'NO₂',
    name: 'Nitrogen Dioxide',
    unit: 'µg/m³',
    contextLabel: 'Traffic & fuel combustion indicator',
    key: 'no2',
  },
  {
    code: 'SO₂',
    name: 'Sulfur Dioxide',
    unit: 'µg/m³',
    contextLabel: 'Industrial & fuel sulfur gas',
    key: 'so2',
  },
  {
    code: 'CO',
    name: 'Carbon Monoxide',
    unit: 'mg/m³',
    contextLabel: 'Incomplete combustion & exhaust',
    key: 'coMgPerM3',
  },
  {
    code: 'O₃',
    name: 'Ground-Level Ozone',
    unit: 'µg/m³',
    contextLabel: 'Photochemical urban oxidant',
    key: 'o3',
  },
] as const;

export function normalizePollutantsAndAqi(raw: RawPollutantInput) {
  const subIndices: Partial<Record<PollutantCode, number | null>> = {};

  const pollutants: NormalizedPollutant[] = POLLUTANT_DEFS.map((def) => {
    const rawVal = raw[def.key];
    const cleanVal =
      rawVal !== null && Number.isFinite(rawVal) && rawVal >= 0
        ? Math.round(rawVal * 100) / 100
        : null;
    const subIndex = calculateCpcbSubIndex(def.code, cleanVal);
    subIndices[def.code] = subIndex;

    return {
      code: def.code,
      name: def.name,
      value: cleanVal,
      unit: def.unit,
      subIndex,
      status: subIndexToPollutantStatus(subIndex),
      contextLabel: def.contextLabel,
      indicatorPercent:
        subIndex !== null ? Math.max(4, Math.min(100, Math.round((subIndex / 500) * 100))) : 0,
    };
  });

  const overall = calculateOverallCpcbAqi(subIndices);

  return {
    pollutants,
    overall,
  };
}

export function buildNormalizedReading(params: {
  latitude: number;
  longitude: number;
  locationName: string;
  raw: RawPollutantInput;
  measuredAt: string;
  fetchedAt: string;
  provider: string;
  sourceType: AirQualitySourceType;
  sourceAttribution: string;
  extraLimitations?: string[];
}): NormalizedAirQualityReading {
  const { pollutants, overall } = normalizePollutantsAndAqi(params.raw);
  const availableCount = pollutants.filter((p) => p.value !== null).length;
  const limitations: string[] = [...(params.extraLimitations ?? [])];

  if (overall.note) {
    limitations.push(overall.note);
  }
  if (availableCount < 6) {
    const missing = pollutants
      .filter((p) => p.value === null)
      .map((p) => p.code)
      .join(', ');
    limitations.push(`Unavailable pollutant readings: ${missing}.`);
  }

  return {
    latitude: params.latitude,
    longitude: params.longitude,
    locationName: params.locationName,
    aqi: overall.aqi,
    aqiCategory: overall.category,
    aqiStandard: CPCB_STANDARD_LABEL,
    prominentPollutant: overall.prominentPollutant,
    pollutants,
    measuredAt: params.measuredAt,
    fetchedAt: params.fetchedAt,
    provider: params.provider,
    sourceType: params.sourceType,
    sourceAttribution: params.sourceAttribution,
    dataQuality: {
      status:
        availableCount === 0
          ? 'unavailable'
          : params.sourceType === 'modelled'
            ? 'modelled'
            : 'live',
      availablePollutantCount: availableCount,
      limitations,
    },
  };
}

export function summarizeDailyTrends(
  hourly: readonly HourlyTrendPoint[],
): {
  daily: DailyTrendSummary[];
  comparison: {
    previousPeriodAvgAqi: number | null;
    deltaAqi: number | null;
    daysCovered: number;
  };
} {
  const byDate = new Map<string, HourlyTrendPoint[]>();
  for (const point of hourly) {
    const dateKey = point.timestamp.slice(0, 10);
    const list = byDate.get(dateKey) ?? [];
    list.push(point);
    byDate.set(dateKey, list);
  }

  const sortedDates = Array.from(byDate.keys()).sort();
  const daily: DailyTrendSummary[] = sortedDates.map((date) => {
    const entries = byDate.get(date) ?? [];
    const aqiVals = entries
      .map((e) => e.aqi)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    const pm25Vals = entries
      .map((e) => e.pm25)
      .filter((v): v is number => v !== null && Number.isFinite(v));

    const parsedDate = new Date(`${date}T00:00:00Z`);
    const label = Number.isNaN(parsedDate.getTime())
      ? date
      : parsedDate.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        });

    return {
      date,
      label,
      avgAqi:
        aqiVals.length > 0
          ? Math.round(aqiVals.reduce((a, b) => a + b, 0) / aqiVals.length)
          : null,
      maxAqi: aqiVals.length > 0 ? Math.max(...aqiVals) : null,
      minAqi: aqiVals.length > 0 ? Math.min(...aqiVals) : null,
      avgPm25:
        pm25Vals.length > 0
          ? Math.round((pm25Vals.reduce((a, b) => a + b, 0) / pm25Vals.length) * 10) / 10
          : null,
      sampleCount: entries.length,
    };
  });

  const validDaily = daily.filter(
    (d): d is DailyTrendSummary & { avgAqi: number } => d.avgAqi !== null,
  );
  if (validDaily.length < 2) {
    return {
      daily,
      comparison: {
        previousPeriodAvgAqi: null,
        deltaAqi: null,
        daysCovered: validDaily.length,
      },
    };
  }

  const latest = validDaily[validDaily.length - 1];
  const earlierDays = validDaily.slice(0, -1);
  const previousPeriodAvgAqi = Math.round(
    earlierDays.reduce((sum, item) => sum + item.avgAqi, 0) / earlierDays.length,
  );

  return {
    daily,
    comparison: {
      previousPeriodAvgAqi,
      deltaAqi: latest.avgAqi - previousPeriodAvgAqi,
      daysCovered: validDaily.length,
    },
  };
}
