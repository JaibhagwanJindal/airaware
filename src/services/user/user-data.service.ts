import type { SupabaseClient, User } from '@supabase/supabase-js';
import type {
  SaveLocationInput,
  UpsertAlertInput,
  UserPreferencesInput,
} from '@/lib/validation/phase3.schemas';
import { getCurrentAirQuality } from '@/services/air-quality/air-quality.service';
import {
  evaluateAlertRule,
  type AlertFrequency,
  type AlertRuleRecord,
} from '@/services/alerts/alert-evaluator';
import { sendAlertEmail } from '@/services/notifications/email.service';

export const MAX_SAVED_LOCATIONS_PER_USER = 10;

export interface UserProfileRecord {
  id: string;
  displayName: string;
  email: string | null;
  preferredLocationId: string | null;
  preferredAqiStandard: string;
  notificationPreferences: {
    inApp: boolean;
    email: boolean;
    frequency: AlertFrequency;
  };
  activityPreferences: {
    activities: string[];
    sensitivityLevel: 'standard' | 'sensitive' | 'respiratory_precaution';
  };
}

export interface SavedLocationRecord {
  id: string;
  locationId: string;
  name: string;
  latitude: number;
  longitude: number;
  country: string | null;
  region: string | null;
  label: string | null;
  isDefault: boolean;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  type: 'aqi_alert' | 'system';
  title: string;
  message: string;
  locationId: string | null;
  relatedAlertId: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  title: string;
  locationName: string | null;
  updatedAt: string;
}

export async function resolveOrCreateSharedLocation(
  supabase: SupabaseClient,
  input: {
    name: string;
    latitude: number;
    longitude: number;
    country?: string | null;
    region?: string | null;
  },
): Promise<{ id: string; name: string; latitude: number; longitude: number }> {
  const roundedLat = Math.round(input.latitude * 1000) / 1000;
  const roundedLon = Math.round(input.longitude * 1000) / 1000;

  const { data: existing } = await supabase
    .from('locations')
    .select('id, name, latitude, longitude')
    .gte('latitude', roundedLat - 0.001)
    .lte('latitude', roundedLat + 0.001)
    .gte('longitude', roundedLon - 0.001)
    .lte('longitude', roundedLon + 0.001)
    .limit(1)
    .maybeSingle();

  if (existing && typeof existing.id === 'string') {
    return {
      id: existing.id,
      name: String(existing.name),
      latitude: Number(existing.latitude),
      longitude: Number(existing.longitude),
    };
  }

  const { data: inserted, error } = await supabase
    .from('locations')
    .insert({
      name: input.name,
      latitude: roundedLat,
      longitude: roundedLon,
      country: input.country ?? null,
      region: input.region ?? null,
    })
    .select('id, name, latitude, longitude')
    .single();

  if (error || !inserted) {
    throw new Error(error?.message || 'Unable to store location record.');
  }

  return {
    id: String(inserted.id),
    name: String(inserted.name),
    latitude: Number(inserted.latitude),
    longitude: Number(inserted.longitude),
  };
}

export async function getOrCreateProfile(
  supabase: SupabaseClient,
  user: User,
): Promise<UserProfileRecord> {
  const { data: existing } = await supabase
    .from('airaware_profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (existing) {
    return mapProfileRow(existing, user.email ?? null);
  }

  const fallbackName =
    (typeof user.user_metadata?.display_name === 'string' &&
      user.user_metadata.display_name.trim()) ||
    user.email?.split('@')[0] ||
    'AirAware Member';

  const { data: created, error } = await supabase
    .from('airaware_profiles')
    .upsert(
      {
        id: user.id,
        display_name: fallbackName,
        email: user.email ?? null,
      },
      { onConflict: 'id' },
    )
    .select('*')
    .single();

  if (error || !created) {
    throw new Error(error?.message || 'Unable to initialize user profile.');
  }

  return mapProfileRow(created, user.email ?? null);
}

function mapProfileRow(
  row: Record<string, unknown>,
  fallbackEmail: string | null,
): UserProfileRecord {
  const notif = (row.notification_preferences ?? {}) as Record<string, unknown>;
  const act = (row.activity_preferences ?? {}) as Record<string, unknown>;
  return {
    id: String(row.id),
    displayName: String(row.display_name || 'AirAware Member'),
    email: typeof row.email === 'string' ? row.email : fallbackEmail,
    preferredLocationId:
      typeof row.preferred_location_id === 'string'
        ? row.preferred_location_id
        : null,
    preferredAqiStandard: String(
      row.preferred_aqi_standard || 'CPCB NAQI (0–500)',
    ),
    notificationPreferences: {
      inApp: notif.inApp !== false,
      email: notif.email === true,
      frequency:
        notif.frequency === '1h' ||
        notif.frequency === '6h' ||
        notif.frequency === '24h'
          ? notif.frequency
          : '6h',
    },
    activityPreferences: {
      activities: Array.isArray(act.activities)
        ? act.activities.map(String)
        : ['walking', 'commute'],
      sensitivityLevel:
        act.sensitivityLevel === 'sensitive' ||
        act.sensitivityLevel === 'respiratory_precaution'
          ? act.sensitivityLevel
          : 'standard',
    },
  };
}

export async function updateUserProfile(
  supabase: SupabaseClient,
  user: User,
  input: UserPreferencesInput,
): Promise<UserProfileRecord> {
  const { data, error } = await supabase
    .from('airaware_profiles')
    .upsert(
      {
        id: user.id,
        display_name: input.displayName,
        email: user.email ?? null,
        preferred_location_id: input.preferredLocationId ?? null,
        preferred_aqi_standard: input.preferredAqiStandard,
        notification_preferences: input.notificationPreferences,
        activity_preferences: input.activityPreferences,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Unable to update user preferences.');
  }

  return mapProfileRow(data, user.email ?? null);
}

export async function listSavedLocations(
  supabase: SupabaseClient,
  userId: string,
): Promise<SavedLocationRecord[]> {
  const { data, error } = await supabase
    .from('airaware_saved_locations')
    .select(
      'id, label, is_default, created_at, location_id, locations(id, name, latitude, longitude, country, region)',
    )
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  return data
    .map((row) => {
      const loc = Array.isArray(row.locations)
        ? row.locations[0]
        : row.locations;
      if (!loc) return null;
      return {
        id: String(row.id),
        locationId: String(row.location_id),
        name: String(loc.name),
        latitude: Number(loc.latitude),
        longitude: Number(loc.longitude),
        country: typeof loc.country === 'string' ? loc.country : null,
        region: typeof loc.region === 'string' ? loc.region : null,
        label: typeof row.label === 'string' ? row.label : null,
        isDefault: Boolean(row.is_default),
        createdAt: String(row.created_at),
      };
    })
    .filter((item): item is SavedLocationRecord => item !== null);
}

export async function saveUserLocation(
  supabase: SupabaseClient,
  user: User,
  input: SaveLocationInput,
): Promise<SavedLocationRecord[]> {
  const existingList = await listSavedLocations(supabase, user.id);
  const sharedLoc = await resolveOrCreateSharedLocation(supabase, input);

  const alreadySaved = existingList.some(
    (item) => item.locationId === sharedLoc.id,
  );
  if (!alreadySaved && existingList.length >= MAX_SAVED_LOCATIONS_PER_USER) {
    throw new Error(
      `You can save up to ${MAX_SAVED_LOCATIONS_PER_USER} locations. Remove one before adding another.`,
    );
  }

  if (input.isDefault) {
    await supabase
      .from('airaware_saved_locations')
      .update({ is_default: false })
      .eq('user_id', user.id);
  }

  const { error } = await supabase
    .from('airaware_saved_locations')
    .upsert(
      {
        user_id: user.id,
        location_id: sharedLoc.id,
        label: input.label ?? null,
        is_default: input.isDefault || existingList.length === 0,
      },
      { onConflict: 'user_id,location_id' },
    );

  if (error) {
    throw new Error(error.message || 'Unable to save location.');
  }

  if (input.isDefault || existingList.length === 0) {
    await supabase
      .from('airaware_profiles')
      .update({
        preferred_location_id: sharedLoc.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);
  }

  return listSavedLocations(supabase, user.id);
}

export async function setDefaultSavedLocation(
  supabase: SupabaseClient,
  userId: string,
  savedLocationId: string,
): Promise<SavedLocationRecord[]> {
  const { data: target, error: fetchErr } = await supabase
    .from('airaware_saved_locations')
    .select('id, location_id')
    .eq('id', savedLocationId)
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr || !target) {
    throw new Error('Saved location not found.');
  }

  await supabase
    .from('airaware_saved_locations')
    .update({ is_default: false })
    .eq('user_id', userId);

  await supabase
    .from('airaware_saved_locations')
    .update({ is_default: true })
    .eq('id', savedLocationId)
    .eq('user_id', userId);

  await supabase
    .from('airaware_profiles')
    .update({
      preferred_location_id: String(target.location_id),
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);

  return listSavedLocations(supabase, userId);
}

export async function deleteSavedLocation(
  supabase: SupabaseClient,
  userId: string,
  savedLocationId: string,
): Promise<SavedLocationRecord[]> {
  const { error } = await supabase
    .from('airaware_saved_locations')
    .delete()
    .eq('id', savedLocationId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message || 'Unable to remove saved location.');
  }

  return listSavedLocations(supabase, userId);
}

export async function listUserAlerts(
  supabase: SupabaseClient,
  userId: string,
): Promise<
  Array<
    AlertRuleRecord & {
      latitude: number;
      longitude: number;
    }
  >
> {
  const { data, error } = await supabase
    .from('airaware_alerts')
    .select(
      'id, user_id, location_id, aqi_standard, threshold, frequency, enabled, notification_channel, last_triggered_at, locations(name, latitude, longitude)',
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  return data
    .map((row) => {
      const loc = Array.isArray(row.locations)
        ? row.locations[0]
        : row.locations;
      if (!loc) return null;
      return {
        id: String(row.id),
        userId: String(row.user_id),
        locationId: String(row.location_id),
        locationName: String(loc.name),
        latitude: Number(loc.latitude),
        longitude: Number(loc.longitude),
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
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

export async function upsertUserAlert(
  supabase: SupabaseClient,
  user: User,
  input: UpsertAlertInput,
) {
  const sharedLoc = await resolveOrCreateSharedLocation(supabase, {
    name: input.locationName,
    latitude: input.latitude,
    longitude: input.longitude,
  });

  const { error } = await supabase.from('airaware_alerts').upsert(
    {
      user_id: user.id,
      location_id: sharedLoc.id,
      aqi_standard: input.aqiStandard,
      threshold: input.threshold,
      frequency: input.frequency,
      enabled: input.enabled,
      notification_channel: input.notificationChannel,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,location_id' },
  );

  if (error) {
    throw new Error(error.message || 'Unable to save alert rule.');
  }

  return listUserAlerts(supabase, user.id);
}

export async function deleteUserAlert(
  supabase: SupabaseClient,
  userId: string,
  alertId: string,
) {
  const { error } = await supabase
    .from('airaware_alerts')
    .delete()
    .eq('id', alertId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message || 'Unable to delete alert rule.');
  }

  return listUserAlerts(supabase, userId);
}

export async function listNotifications(
  supabase: SupabaseClient,
  userId: string,
): Promise<NotificationRecord[]> {
  const { data, error } = await supabase
    .from('airaware_notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);

  if (error || !data) return [];

  return data.map((row) => ({
    id: String(row.id),
    type: row.type === 'aqi_alert' ? 'aqi_alert' : 'system',
    title: String(row.title),
    message: String(row.message),
    locationId: typeof row.location_id === 'string' ? row.location_id : null,
    relatedAlertId:
      typeof row.related_alert_id === 'string' ? row.related_alert_id : null,
    readAt: typeof row.read_at === 'string' ? row.read_at : null,
    createdAt: String(row.created_at),
  }));
}

export async function markNotificationsRead(
  supabase: SupabaseClient,
  userId: string,
  target: { markAll: true } | { notificationId: string },
): Promise<NotificationRecord[]> {
  const nowIso = new Date().toISOString();
  if ('markAll' in target) {
    await supabase
      .from('airaware_notifications')
      .update({ read_at: nowIso })
      .eq('user_id', userId)
      .is('read_at', null);
  } else {
    await supabase
      .from('airaware_notifications')
      .update({ read_at: nowIso })
      .eq('id', target.notificationId)
      .eq('user_id', userId);
  }

  return listNotifications(supabase, userId);
}

export async function evaluateAlertsForClient(
  supabase: SupabaseClient,
  userId: string,
  userEmail: string | null,
): Promise<{
  evaluated: number;
  triggered: number;
  details: Array<{ locationName: string; triggered: boolean; reason: string }>;
}> {
  const alerts = await listUserAlerts(supabase, userId);
  const details: Array<{
    locationName: string;
    triggered: boolean;
    reason: string;
  }> = [];
  let triggered = 0;

  for (const rule of alerts) {
    if (!rule.enabled) {
      details.push({
        locationName: rule.locationName,
        triggered: false,
        reason: 'Rule disabled.',
      });
      continue;
    }

    try {
      const { reading } = await getCurrentAirQuality({
        latitude: rule.latitude,
        longitude: rule.longitude,
        locationName: rule.locationName,
        forceRefresh: true,
      });

      const outcome = evaluateAlertRule(rule, reading);
      if (outcome.shouldTrigger && outcome.notificationTitle && outcome.notificationMessage) {
        if (
          rule.notificationChannel === 'in_app' ||
          rule.notificationChannel === 'both'
        ) {
          await supabase.from('airaware_notifications').insert({
            user_id: userId,
            type: 'aqi_alert',
            title: outcome.notificationTitle,
            message: outcome.notificationMessage,
            location_id: rule.locationId,
            related_alert_id: rule.id,
          });
        }

        if (
          (rule.notificationChannel === 'email' ||
            rule.notificationChannel === 'both') &&
          userEmail
        ) {
          await sendAlertEmail({
            to: userEmail,
            subject: outcome.notificationTitle,
            title: outcome.notificationTitle,
            message: outcome.notificationMessage,
            locationName: rule.locationName,
          });
        }

        await supabase
          .from('airaware_alerts')
          .update({
            last_triggered_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', rule.id)
          .eq('user_id', userId);

        triggered += 1;
      }

      details.push({
        locationName: rule.locationName,
        triggered: outcome.shouldTrigger,
        reason: outcome.reason,
      });
    } catch {
      details.push({
        locationName: rule.locationName,
        triggered: false,
        reason: 'Upstream AQI provider failed; skipped safely.',
      });
    }
  }

  return { evaluated: alerts.length, triggered, details };
}

export async function listUserConversations(
  supabase: SupabaseClient,
  userId: string,
): Promise<ConversationSummary[]> {
  const { data, error } = await supabase
    .from('airaware_conversations')
    .select('id, title, location_name, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(10);

  if (error || !data) return [];

  return data.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    locationName:
      typeof row.location_name === 'string' ? row.location_name : null,
    updatedAt: String(row.updated_at),
  }));
}

export async function getConversationMessages(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string,
): Promise<
  Array<{ id: string; role: 'user' | 'assistant'; content: string; createdAt: string }>
> {
  const { data, error } = await supabase
    .from('airaware_messages')
    .select('id, role, content, created_at')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(30);

  if (error || !data) return [];

  return data.map((row) => ({
    id: String(row.id),
    role: row.role === 'user' ? 'user' : 'assistant',
    content: String(row.content),
    createdAt: String(row.created_at),
  }));
}

export async function persistConversationTurn(params: {
  supabase: SupabaseClient;
  userId: string;
  conversationId?: string;
  locationName: string;
  question: string;
  answer: string;
  metadata?: Record<string, unknown>;
}): Promise<string | null> {
  const { supabase, userId } = params;
  let convId = params.conversationId;

  if (convId) {
    const { data: owned } = await supabase
      .from('airaware_conversations')
      .select('id')
      .eq('id', convId)
      .eq('user_id', userId)
      .maybeSingle();
    if (!owned) {
      convId = undefined;
    }
  }

  if (!convId) {
    const { data: created, error } = await supabase
      .from('airaware_conversations')
      .insert({
        user_id: userId,
        title: params.question.slice(0, 72),
        location_name: params.locationName,
      })
      .select('id')
      .single();

    if (error || !created) return null;
    convId = String(created.id);
  } else {
    await supabase
      .from('airaware_conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', convId)
      .eq('user_id', userId);
  }

  await supabase.from('airaware_messages').insert([
    {
      conversation_id: convId,
      user_id: userId,
      role: 'user',
      content: params.question,
    },
    {
      conversation_id: convId,
      user_id: userId,
      role: 'assistant',
      content: params.answer,
      metadata: params.metadata ?? {},
    },
  ]);

  return convId;
}
