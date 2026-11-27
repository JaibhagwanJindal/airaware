import { z } from 'zod';
import {
  ALLOWED_ACTIVITIES,
  SENSITIVITY_LEVELS,
} from '@/lib/validation/phase3.schemas';

export const coordinatesQuerySchema = z.object({
  lat: z.coerce
    .number()
    .finite()
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90'),
  lon: z.coerce
    .number()
    .finite()
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180'),
  name: z.string().trim().max(120).optional(),
  refresh: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export const historyQuerySchema = coordinatesQuerySchema.extend({
  days: z.coerce.number().int().min(1).max(7).default(7),
});

export const locationSearchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(2, 'Enter at least 2 characters to search locations')
    .max(100, 'Search query is too long'),
  count: z.coerce.number().int().min(1).max(12).default(6),
});

const pollutantContextSchema = z.object({
  code: z.enum(['PM2.5', 'PM10', 'NO₂', 'SO₂', 'CO', 'O₃']),
  name: z.string().min(1).max(60),
  value: z.number().nonnegative().nullable(),
  unit: z.string().min(1).max(20),
  status: z.enum(['Good', 'Moderate', 'Elevated', 'High', 'Unavailable']),
});

export const verifiedReadingContextSchema = z.object({
  locationName: z.string().trim().min(1).max(120),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  aqi: z.number().min(0).max(500).nullable(),
  aqiCategory: z
    .enum(['Good', 'Satisfactory', 'Moderate', 'Poor', 'Very Poor', 'Severe'])
    .nullable(),
  aqiStandard: z.string().trim().min(1).max(60),
  prominentPollutant: z
    .enum(['PM2.5', 'PM10', 'NO₂', 'SO₂', 'CO', 'O₃'])
    .nullable(),
  pollutants: z.array(pollutantContextSchema).min(1).max(6),
  measuredAt: z.string().min(1).max(64),
  fetchedAt: z.string().min(1).max(64),
  provider: z.string().min(1).max(80),
  sourceType: z.enum(['station', 'modelled', 'forecast', 'historical']),
  limitations: z.array(z.string().max(240)).max(8).default([]),
  historicalSummary: z
    .object({
      previousPeriodAvgAqi: z.number().min(0).max(500).nullable(),
      deltaAqi: z.number().min(-500).max(500).nullable(),
      daysCovered: z.number().int().min(0).max(14),
    })
    .optional(),
});

export const aiPreferenceContextSchema = z
  .object({
    activities: z.array(z.enum(ALLOWED_ACTIVITIES)).max(6).default([]),
    sensitivityLevel: z.enum(SENSITIVITY_LEVELS).default('standard'),
  })
  .optional();

export const aiConversationTurnSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(1000),
});

export const aiInsightsRequestSchema = z.object({
  reading: verifiedReadingContextSchema,
  preferences: aiPreferenceContextSchema,
});

export const aiAskRequestSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, 'Please enter a question of at least 3 characters')
    .max(500, 'Question must be 500 characters or fewer'),
  reading: verifiedReadingContextSchema,
  preferences: aiPreferenceContextSchema,
  conversationId: z.string().uuid().optional(),
  history: z.array(aiConversationTurnSchema).max(6).optional(),
});
