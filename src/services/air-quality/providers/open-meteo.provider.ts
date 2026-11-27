import { z } from 'zod';
import {
  buildNormalizedReading,
  normalizePollutantsAndAqi,
  summarizeDailyTrends,
} from '../air-quality.normalizer';
import type {
  AirQualityProvider,
  AirQualitySeriesResult,
  HourlyTrendPoint,
  NormalizedAirQualityReading,
} from '../air-quality.types';
import {
  CPCB_STANDARD_LABEL,
  convertMicrogramsToMilligramsPerCubicMeter,
} from '../cpcb-aqi';

const OPEN_METEO_AQ_BASE = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const POLLUTANT_PARAMS =
  'pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,ozone';

const nullableNumberArray = z.array(z.number().nullable()).optional();

const openMeteoResponseSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string().optional(),
  current: z
    .object({
      time: z.string(),
      pm2_5: z.number().nullable().optional(),
      pm10: z.number().nullable().optional(),
      nitrogen_dioxide: z.number().nullable().optional(),
      sulphur_dioxide: z.number().nullable().optional(),
      carbon_monoxide: z.number().nullable().optional(),
      ozone: z.number().nullable().optional(),
    })
    .optional(),
  hourly: z
    .object({
      time: z.array(z.string()),
      pm2_5: nullableNumberArray,
      pm10: nullableNumberArray,
      nitrogen_dioxide: nullableNumberArray,
      sulphur_dioxide: nullableNumberArray,
      carbon_monoxide: nullableNumberArray,
      ozone: nullableNumberArray,
    })
    .optional(),
});

function formatHourLabel(isoTime: string): string {
  const date = new Date(isoTime);
  if (Number.isNaN(date.getTime())) {
    return isoTime.slice(11, 16) || isoTime;
  }
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    hour12: true,
    timeZone: 'UTC',
  });
}

function toIsoUtc(timeStr: string): string {
  if (timeStr.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(timeStr)) {
    return timeStr;
  }
  return `${timeStr}:00Z`.replace(/:00:00Z$/, ':00Z');
}

export class OpenMeteoAirQualityProvider implements AirQualityProvider {
  readonly id = 'open-meteo';
  readonly displayName = 'Open-Meteo Air Quality (CAMS)';
  readonly sourceType = 'modelled' as const;
  readonly attribution =
    'Modelled air-quality data via Open-Meteo Air Quality API (Copernicus CAMS).';

  private async fetchOpenMeteo(query: URLSearchParams) {
    const url = `${OPEN_METEO_AQ_BASE}?${query.toString()}`;
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(9000),
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`Open-Meteo provider returned HTTP ${response.status}`);
    }

    const json: unknown = await response.json();
    const parsed = openMeteoResponseSchema.safeParse(json);
    if (!parsed.success) {
      throw new Error('Open-Meteo response failed schema validation');
    }
    return parsed.data;
  }

  async getCurrentConditions(
    latitude: number,
    longitude: number,
    locationName?: string,
  ): Promise<NormalizedAirQualityReading> {
    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: POLLUTANT_PARAMS,
      timezone: 'UTC',
    });

    const data = await this.fetchOpenMeteo(params);
    if (!data.current) {
      throw new Error('Open-Meteo response did not include current air quality');
    }

    const fetchedAt = new Date().toISOString();
    const current = data.current;

    return buildNormalizedReading({
      latitude: data.latitude,
      longitude: data.longitude,
      locationName:
        locationName?.trim() ||
        `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`,
      raw: {
        pm25: current.pm2_5 ?? null,
        pm10: current.pm10 ?? null,
        no2: current.nitrogen_dioxide ?? null,
        so2: current.sulphur_dioxide ?? null,
        coMgPerM3: convertMicrogramsToMilligramsPerCubicMeter(
          current.carbon_monoxide,
        ),
        o3: current.ozone ?? null,
      },
      measuredAt: toIsoUtc(current.time),
      fetchedAt,
      provider: this.displayName,
      sourceType: this.sourceType,
      sourceAttribution: this.attribution,
      extraLimitations: [
        'Modelled grid estimate (not a direct physical ground station reading).',
        'CPCB AQI is calculated from current hourly concentrations (CO converted from µg/m³ to mg/m³) rather than 24-hour regulatory averages.',
      ],
    });
  }

  async getForecast(
    latitude: number,
    longitude: number,
  ): Promise<AirQualitySeriesResult> {
    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      hourly: POLLUTANT_PARAMS,
      forecast_days: '2',
      timezone: 'UTC',
    });

    const data = await this.fetchOpenMeteo(params);
    const fetchedAt = new Date().toISOString();
    const nowMs = Date.now();

    const hourly = this.parseHourlyPoints(data.hourly, 'forecast').filter(
      (pt) => new Date(pt.timestamp).getTime() >= nowMs - 3600_000,
    ).slice(0, 24);

    const { daily, comparison } = summarizeDailyTrends(hourly);

    return {
      latitude: data.latitude,
      longitude: data.longitude,
      provider: this.displayName,
      sourceType: 'forecast',
      sourceAttribution: this.attribution,
      aqiStandard: CPCB_STANDARD_LABEL,
      fetchedAt,
      cached: false,
      stale: false,
      hourly,
      daily,
      comparison,
      limitations: [
        'Modelled hourly air-quality forecast (next 24 hours, UTC). Forecasts carry atmospheric uncertainty.',
      ],
    };
  }

  async getHistoricalConditions(
    latitude: number,
    longitude: number,
    days = 7,
  ): Promise<AirQualitySeriesResult> {
    const safeDays = Math.max(1, Math.min(7, Math.round(days)));
    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      hourly: POLLUTANT_PARAMS,
      past_days: String(safeDays),
      forecast_days: '1',
      timezone: 'UTC',
    });

    const data = await this.fetchOpenMeteo(params);
    const fetchedAt = new Date().toISOString();
    const nowMs = Date.now();

    const hourly = this.parseHourlyPoints(data.hourly, 'historical').filter(
      (pt) => new Date(pt.timestamp).getTime() <= nowMs,
    );

    const { daily, comparison } = summarizeDailyTrends(hourly);

    return {
      latitude: data.latitude,
      longitude: data.longitude,
      provider: this.displayName,
      sourceType: 'historical',
      sourceAttribution: this.attribution,
      aqiStandard: CPCB_STANDARD_LABEL,
      fetchedAt,
      cached: false,
      stale: false,
      hourly,
      daily,
      comparison,
      limitations: [
        'Modelled historical hourly archive from Open-Meteo / CAMS (UTC). Missing intervals are omitted rather than interpolated.',
      ],
    };
  }

  private parseHourlyPoints(
    hourly: z.infer<typeof openMeteoResponseSchema>['hourly'],
    dataType: 'historical' | 'forecast',
  ): HourlyTrendPoint[] {
    if (!hourly || hourly.time.length === 0) {
      return [];
    }

    return hourly.time.map((rawTime, index) => {
      const pm25 = hourly.pm2_5?.[index] ?? null;
      const pm10 = hourly.pm10?.[index] ?? null;
      const no2 = hourly.nitrogen_dioxide?.[index] ?? null;
      const so2 = hourly.sulphur_dioxide?.[index] ?? null;
      const coMgPerM3 = convertMicrogramsToMilligramsPerCubicMeter(
        hourly.carbon_monoxide?.[index],
      );
      const o3 = hourly.ozone?.[index] ?? null;

      const { overall } = normalizePollutantsAndAqi({
        pm25,
        pm10,
        no2,
        so2,
        coMgPerM3,
        o3,
      });

      const timestamp = toIsoUtc(rawTime);
      return {
        timestamp,
        timeLabel: formatHourLabel(timestamp),
        aqi: overall.aqi,
        pm25: pm25 !== null ? Math.round(pm25 * 10) / 10 : null,
        pm10: pm10 !== null ? Math.round(pm10 * 10) / 10 : null,
        dataType,
      };
    });
  }
}
