import type { AqiCategory, PollutantCode } from '@/types/air-quality';

export interface NormalizedPollutant {
  code: PollutantCode;
  name: string;
  value: number | null;
  unit: string;
  subIndex: number | null;
  status: 'Good' | 'Moderate' | 'Elevated' | 'High' | 'Unavailable';
  contextLabel: string;
  indicatorPercent: number;
}

export type AirQualitySourceType =
  | 'station'
  | 'modelled'
  | 'forecast'
  | 'historical';

export type DataFreshnessStatus =
  | 'live'
  | 'modelled'
  | 'cached'
  | 'stale'
  | 'unavailable';

export interface NormalizedAirQualityReading {
  latitude: number;
  longitude: number;
  locationName: string;
  aqi: number | null;
  aqiCategory: AqiCategory | null;
  aqiStandard: string;
  prominentPollutant: PollutantCode | null;
  pollutants: NormalizedPollutant[];
  measuredAt: string;
  fetchedAt: string;
  provider: string;
  sourceType: AirQualitySourceType;
  sourceAttribution: string;
  dataQuality: {
    status: DataFreshnessStatus;
    availablePollutantCount: number;
    limitations: string[];
  };
}

export interface HourlyTrendPoint {
  timestamp: string;
  timeLabel: string;
  aqi: number | null;
  pm25: number | null;
  pm10: number | null;
  dataType: 'historical' | 'forecast';
}

export interface DailyTrendSummary {
  date: string;
  label: string;
  avgAqi: number | null;
  maxAqi: number | null;
  minAqi: number | null;
  avgPm25: number | null;
  sampleCount: number;
}

export interface AirQualitySeriesResult {
  latitude: number;
  longitude: number;
  provider: string;
  sourceType: AirQualitySourceType;
  sourceAttribution: string;
  aqiStandard: string;
  fetchedAt: string;
  cached: boolean;
  stale: boolean;
  hourly: HourlyTrendPoint[];
  daily: DailyTrendSummary[];
  comparison: {
    previousPeriodAvgAqi: number | null;
    deltaAqi: number | null;
    daysCovered: number;
  };
  limitations: string[];
}

export interface NearbyStation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  distanceKm: number | null;
  measuredAt: string | null;
  provider: string;
  pollutants: Array<{
    code: string;
    value: number;
    unit: string;
  }>;
}

export interface NearbyStationsResult {
  supported: boolean;
  provider: string;
  reason?: string;
  stations: NearbyStation[];
  fetchedAt: string;
}

export interface AirQualityProvider {
  readonly id: string;
  readonly displayName: string;
  readonly sourceType: AirQualitySourceType;
  readonly attribution: string;
  getCurrentConditions(
    latitude: number,
    longitude: number,
    locationName?: string,
  ): Promise<NormalizedAirQualityReading>;
  getForecast(
    latitude: number,
    longitude: number,
  ): Promise<AirQualitySeriesResult>;
  getHistoricalConditions(
    latitude: number,
    longitude: number,
    days: number,
  ): Promise<AirQualitySeriesResult>;
}
