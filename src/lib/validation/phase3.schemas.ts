import { z } from 'zod';

export const ALLOWED_ACTIVITIES = [
  'walking',
  'running',
  'commute',
  'children_outdoor',
  'elderly_care',
  'indoor_fitness',
] as const;

export const SENSITIVITY_LEVELS = [
  'standard',
  'sensitive',
  'respiratory_precaution',
] as const;

export const ALERT_FREQUENCIES = ['1h', '6h', '24h'] as const;
export const NOTIFICATION_CHANNELS = ['in_app', 'email', 'both'] as const;

export const userPreferencesSchema = z.object({
  displayName: z.string().trim().min(1, 'Display name is required').max(60),
  preferredAqiStandard: z
    .enum(['CPCB NAQI (0–500)'])
    .default('CPCB NAQI (0–500)'),
  preferredLocationId: z.string().uuid().nullable().optional(),
  notificationPreferences: z.object({
    inApp: z.boolean(),
    email: z.boolean(),
    frequency: z.enum(ALERT_FREQUENCIES),
  }),
  activityPreferences: z.object({
    activities: z.array(z.enum(ALLOWED_ACTIVITIES)).min(1).max(6),
    sensitivityLevel: z.enum(SENSITIVITY_LEVELS),
  }),
});

export const saveLocationRequestSchema = z.object({
  name: z.string().trim().min(1).max(120),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  country: z.string().trim().max(80).nullable().optional(),
  region: z.string().trim().max(80).nullable().optional(),
  label: z.string().trim().max(60).nullable().optional(),
  isDefault: z.boolean().default(false),
});

export const setDefaultSavedLocationSchema = z.object({
  savedLocationId: z.string().uuid(),
});

export const upsertAlertRequestSchema = z.object({
  locationName: z.string().trim().min(1).max(120),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  aqiStandard: z.enum(['CPCB NAQI (0–500)']).default('CPCB NAQI (0–500)'),
  threshold: z.number().int().min(50).max(500),
  frequency: z.enum(ALERT_FREQUENCIES),
  enabled: z.boolean(),
  notificationChannel: z.enum(NOTIFICATION_CHANNELS),
});

export const notificationMarkReadSchema = z.union([
  z.object({ markAll: z.literal(true) }),
  z.object({ notificationId: z.string().uuid() }),
]);

export type UserPreferencesInput = z.infer<typeof userPreferencesSchema>;
export type SaveLocationInput = z.infer<typeof saveLocationRequestSchema>;
export type UpsertAlertInput = z.infer<typeof upsertAlertRequestSchema>;
