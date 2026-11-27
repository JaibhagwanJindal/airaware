import { NextResponse } from 'next/server';
import { getServerEnv } from '@/lib/env';
import { createSupabaseAdminClient } from '@/lib/supabase/client';
import { getCurrentAirQuality } from '@/services/air-quality/air-quality.service';
import {
  evaluateAlertRule,
  type AlertFrequency,
} from '@/services/alerts/alert-evaluator';
import { sendAlertEmail } from '@/services/notifications/email.service';

async function handleScheduledEvaluation(request: Request) {
  const { cronSecret } = getServerEnv();
  if (!cronSecret) {
    return NextResponse.json(
      {
        error:
          'CRON_SECRET is not configured on the server. Scheduled alert evaluation is disabled.',
      },
      { status: 503 },
    );
  }

  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          'SUPABASE_SERVICE_ROLE_KEY is required for scheduled multi-user alert evaluation.',
      },
      { status: 503 },
    );
  }

  const { data: alerts, error } = await admin
    .from('airaware_alerts')
    .select(
      'id, user_id, location_id, aqi_standard, threshold, frequency, enabled, notification_channel, last_triggered_at, locations(name, latitude, longitude)',
    )
    .eq('enabled', true)
    .limit(100);

  if (error || !alerts) {
    return NextResponse.json(
      { error: 'Unable to query scheduled alert rules.' },
      { status: 500 },
    );
  }

  let triggered = 0;

  for (const row of alerts) {
    const loc = Array.isArray(row.locations)
      ? row.locations[0]
      : row.locations;
    if (!loc) continue;

    try {
      const { reading } = await getCurrentAirQuality({
        latitude: Number(loc.latitude),
        longitude: Number(loc.longitude),
        locationName: String(loc.name),
        forceRefresh: true,
      });

      const outcome = evaluateAlertRule(
        {
          id: String(row.id),
          userId: String(row.user_id),
          locationId: String(row.location_id),
          locationName: String(loc.name),
          aqiStandard: String(row.aqi_standard),
          threshold: Number(row.threshold),
          frequency: row.frequency as AlertFrequency,
          enabled: Boolean(row.enabled),
          notificationChannel: row.notification_channel as
            | 'in_app'
            | 'email'
            | 'both',
          lastTriggeredAt:
            typeof row.last_triggered_at === 'string'
              ? row.last_triggered_at
              : null,
        },
        reading,
      );

      if (
        outcome.shouldTrigger &&
        outcome.notificationTitle &&
        outcome.notificationMessage
      ) {
        if (
          row.notification_channel === 'in_app' ||
          row.notification_channel === 'both'
        ) {
          await admin.from('airaware_notifications').insert({
            user_id: row.user_id,
            type: 'aqi_alert',
            title: outcome.notificationTitle,
            message: outcome.notificationMessage,
            location_id: row.location_id,
            related_alert_id: row.id,
          });
        }

        if (
          row.notification_channel === 'email' ||
          row.notification_channel === 'both'
        ) {
          const { data: profile } = await admin
            .from('airaware_profiles')
            .select('email')
            .eq('id', row.user_id)
            .maybeSingle();

          if (profile && typeof profile.email === 'string' && profile.email) {
            await sendAlertEmail({
              to: profile.email,
              subject: outcome.notificationTitle,
              title: outcome.notificationTitle,
              message: outcome.notificationMessage,
              locationName: String(loc.name),
            });
          }
        }

        await admin
          .from('airaware_alerts')
          .update({
            last_triggered_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', row.id);

        triggered += 1;
      }
    } catch {
      // Skip individual rule cleanly when upstream AQI fails.
    }
  }

  return NextResponse.json(
    { evaluated: alerts.length, triggered },
    { status: 200 },
  );
}

export async function GET(request: Request) {
  return handleScheduledEvaluation(request);
}

export async function POST(request: Request) {
  return handleScheduledEvaluation(request);
}
