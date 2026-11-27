import { describe, expect, it, vi } from 'vitest';
import { GET as cronGet } from '@/app/api/cron/evaluate-alerts/route';
import { GET as alertsGet } from '@/app/api/user/alerts/route';
import { POST as evaluatePost } from '@/app/api/user/alerts/evaluate/route';
import { GET as notificationsGet } from '@/app/api/user/notifications/route';
import { GET as profileGet } from '@/app/api/user/profile/route';
import { GET as savedGet } from '@/app/api/user/saved-locations/route';
import {
  upsertAlertRequestSchema,
  userPreferencesSchema,
} from '@/lib/validation/phase3.schemas';
import { buildNormalizedReading } from '@/services/air-quality/air-quality.normalizer';
import {
  evaluateAlertRule,
  type AlertRuleRecord,
} from '@/services/alerts/alert-evaluator';
import { sendAlertEmail } from '@/services/notifications/email.service';

vi.mock('@/lib/supabase/server', () => ({
  getAuthenticatedSupabaseContext: vi.fn().mockResolvedValue({
    supabase: {},
    user: null,
  }),
}));

const BASE_RULE: AlertRuleRecord = {
  id: 'alert-1',
  userId: 'user-1',
  locationId: 'loc-1',
  locationName: 'New Delhi, India',
  aqiStandard: 'Indicative CPCB NAQI (0–500)',
  threshold: 200,
  frequency: '6h',
  enabled: true,
  notificationChannel: 'in_app',
  lastTriggeredAt: null,
};

function makeReading(overrides?: {
  pm25?: number | null;
  measuredAt?: string;
  stale?: boolean;
}) {
  const reading = buildNormalizedReading({
    latitude: 28.6139,
    longitude: 77.209,
    locationName: 'New Delhi, India',
    raw: {
      pm25: overrides?.pm25 === undefined ? 105 : overrides.pm25,
      pm10: 190,
      no2: 45,
      so2: 14,
      coMgPerM3: 1.5,
      o3: 22,
    },
    measuredAt: overrides?.measuredAt ?? '2026-11-27T12:00:00Z',
    fetchedAt: '2026-11-27T12:05:00Z',
    provider: 'Open-Meteo Air Quality (CAMS)',
    sourceType: 'modelled',
    sourceAttribution: 'Open-Meteo',
  });

  if (overrides?.stale) {
    reading.dataQuality.status = 'stale';
  }
  return reading;
}

describe('AQI alert evaluator rules', () => {
  const nowMs = new Date('2026-11-27T12:30:00Z').getTime();

  it('triggers when fresh reading meets or exceeds threshold', () => {
    const reading = makeReading({ pm25: 105 });
    const outcome = evaluateAlertRule(BASE_RULE, reading, nowMs);
    expect(outcome.shouldTrigger).toBe(true);
    expect(outcome.notificationTitle).toContain('New Delhi, India');
  });

  it('does not trigger on stale, aged, disabled, mismatched, or below-threshold readings', () => {
    const fresh = makeReading({ pm25: 50 });
    expect(evaluateAlertRule(BASE_RULE, fresh, nowMs).shouldTrigger).toBe(false);

    const stale = makeReading({ pm25: 140, stale: true });
    expect(evaluateAlertRule(BASE_RULE, stale, nowMs).shouldTrigger).toBe(false);

    const old = makeReading({
      pm25: 140,
      measuredAt: '2026-11-27T06:00:00Z',
    });
    expect(evaluateAlertRule(BASE_RULE, old, nowMs).shouldTrigger).toBe(false);

    const disabledRule: AlertRuleRecord = { ...BASE_RULE, enabled: false };
    expect(
      evaluateAlertRule(disabledRule, makeReading({ pm25: 140 }), nowMs)
        .shouldTrigger,
    ).toBe(false);

    const wrongStd: AlertRuleRecord = {
      ...BASE_RULE,
      aqiStandard: 'US EPA AQI',
    };
    expect(
      evaluateAlertRule(wrongStd, makeReading({ pm25: 140 }), nowMs)
        .shouldTrigger,
    ).toBe(false);
  });

  it('enforces cooldown window after lastTriggeredAt', () => {
    const withinCooldown: AlertRuleRecord = {
      ...BASE_RULE,
      frequency: '6h',
      lastTriggeredAt: '2026-11-27T10:00:00Z',
    };
    expect(
      evaluateAlertRule(withinCooldown, makeReading({ pm25: 140 }), nowMs)
        .shouldTrigger,
    ).toBe(false);

    const pastCooldown: AlertRuleRecord = {
      ...BASE_RULE,
      frequency: '6h',
      lastTriggeredAt: '2026-11-27T05:00:00Z',
    };
    expect(
      evaluateAlertRule(pastCooldown, makeReading({ pm25: 140 }), nowMs)
        .shouldTrigger,
    ).toBe(true);
  });
});

describe('Phase 3 validation schemas & security guards', () => {
  it('validates profile preferences and alert thresholds', () => {
    expect(
      userPreferencesSchema.safeParse({
        displayName: 'Jaimini Family',
        preferredAqiStandard: 'CPCB NAQI (0–500)',
        notificationPreferences: { inApp: true, email: false, frequency: '6h' },
        activityPreferences: {
          activities: ['walking', 'commute'],
          sensitivityLevel: 'sensitive',
        },
      }).success,
    ).toBe(true);

    expect(
      upsertAlertRequestSchema.safeParse({
        locationName: 'Gurugram',
        latitude: 28.4595,
        longitude: 77.0266,
        threshold: 20, // invalid below 50
        frequency: '6h',
        enabled: true,
        notificationChannel: 'in_app',
      }).success,
    ).toBe(false);
  });

  it('blocks unauthenticated requests on all user-scoped API routes with 401', async () => {
    expect((await profileGet()).status).toBe(401);
    expect((await savedGet()).status).toBe(401);
    expect((await alertsGet()).status).toBe(401);
    expect((await evaluatePost()).status).toBe(401);
    expect((await notificationsGet()).status).toBe(401);
  });

  it('protects scheduled cron endpoint with CRON_SECRET', async () => {
    const prev = process.env.CRON_SECRET;
    process.env.CRON_SECRET = 'test-cron-secret';
    try {
      const unauthorized = await cronGet(
        new Request('http://localhost:3000/api/cron/evaluate-alerts'),
      );
      expect(unauthorized.status).toBe(401);
    } finally {
      if (prev === undefined) {
        delete process.env.CRON_SECRET;
      } else {
        process.env.CRON_SECRET = prev;
      }
    }
  });

  it('handles missing Resend email credentials gracefully', async () => {
    const prevKey = process.env.RESEND_API_KEY;
    delete process.env.RESEND_API_KEY;
    try {
      const res = await sendAlertEmail({
        to: 'user@example.com',
        subject: 'Alert',
        title: 'AQI Alert',
        message: 'Sample message',
        locationName: 'New Delhi',
      });
      expect(res.sent).toBe(false);
    } finally {
      if (prevKey !== undefined) process.env.RESEND_API_KEY = prevKey;
    }
  });
});
