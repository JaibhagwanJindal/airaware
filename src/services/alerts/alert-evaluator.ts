import type { NormalizedAirQualityReading } from '@/services/air-quality/air-quality.types';

export type AlertFrequency = '1h' | '6h' | '24h';

export interface AlertRuleRecord {
  id: string;
  userId: string;
  locationId: string;
  locationName: string;
  aqiStandard: string;
  threshold: number;
  frequency: AlertFrequency;
  enabled: boolean;
  notificationChannel: 'in_app' | 'email' | 'both';
  lastTriggeredAt: string | null;
}

export interface AlertEvaluationOutcome {
  shouldTrigger: boolean;
  reason: string;
  notificationTitle?: string;
  notificationMessage?: string;
}

const MAX_READING_AGE_MS = 3 * 60 * 60 * 1000;

export function getCooldownMs(frequency: AlertFrequency): number {
  switch (frequency) {
    case '1h':
      return 60 * 60 * 1000;
    case '6h':
      return 6 * 60 * 60 * 1000;
    case '24h':
      return 24 * 60 * 60 * 1000;
  }
}

export function isReadingFreshForAlert(
  reading: NormalizedAirQualityReading,
  nowMs = Date.now(),
): { fresh: boolean; reason?: string } {
  if (reading.dataQuality.status === 'stale' || reading.dataQuality.status === 'unavailable') {
    return {
      fresh: false,
      reason: 'Reading is stale or unavailable; alerts never fire on stale data.',
    };
  }

  const measuredMs = new Date(reading.measuredAt).getTime();
  if (Number.isNaN(measuredMs)) {
    return { fresh: false, reason: 'Reading timestamp is invalid.' };
  }

  if (nowMs - measuredMs > MAX_READING_AGE_MS) {
    return {
      fresh: false,
      reason: 'Measurement is older than 3 hours; waiting for a fresh reading.',
    };
  }

  return { fresh: true };
}

export function evaluateAlertRule(
  rule: AlertRuleRecord,
  reading: NormalizedAirQualityReading,
  nowMs = Date.now(),
): AlertEvaluationOutcome {
  if (!rule.enabled) {
    return { shouldTrigger: false, reason: 'Alert rule is paused.' };
  }

  if (rule.aqiStandard !== reading.aqiStandard) {
    return {
      shouldTrigger: false,
      reason: `Standard mismatch (${rule.aqiStandard} vs ${reading.aqiStandard}).`,
    };
  }

  const freshness = isReadingFreshForAlert(reading, nowMs);
  if (!freshness.fresh) {
    return {
      shouldTrigger: false,
      reason: freshness.reason ?? 'Reading is not fresh.',
    };
  }

  if (reading.aqi === null || !Number.isFinite(reading.aqi)) {
    return {
      shouldTrigger: false,
      reason: 'Overall AQI is unavailable for this reading.',
    };
  }

  if (reading.aqi < rule.threshold) {
    return {
      shouldTrigger: false,
      reason: `Current AQI (${reading.aqi}) is below threshold (${rule.threshold}).`,
    };
  }

  if (rule.lastTriggeredAt) {
    const lastMs = new Date(rule.lastTriggeredAt).getTime();
    const cooldownMs = getCooldownMs(rule.frequency);
    if (!Number.isNaN(lastMs) && nowMs - lastMs < cooldownMs) {
      return {
        shouldTrigger: false,
        reason: `Cooldown active (${rule.frequency} window since last trigger).`,
      };
    }
  }

  const sourceTag =
    reading.sourceType === 'modelled'
      ? 'modelled estimate'
      : 'station observation';
  const prominent = reading.prominentPollutant
    ? ` Primary driver: ${reading.prominentPollutant}.`
    : '';

  return {
    shouldTrigger: true,
    reason: `AQI ${reading.aqi} reached threshold ${rule.threshold}.`,
    notificationTitle: `AQI Alert: ${rule.locationName} reached ${reading.aqi} (${reading.aqiCategory ?? 'Elevated'})`,
    notificationMessage: `${rule.locationName} recorded ${reading.aqi} on the ${reading.aqiStandard} scale (${sourceTag}), meeting your alert threshold of ${rule.threshold}.${prominent}`,
  };
}
