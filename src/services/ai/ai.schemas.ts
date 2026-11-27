import { z } from 'zod';

export const aiRecommendationSchema = z.object({
  category: z.enum([
    'Outdoor Activities',
    'Indoor Protection',
    'Travel',
    'Home Environment',
  ]),
  title: z.string().min(1).max(120),
  description: z.string().min(1).max(320),
  whyItHelps: z.string().min(1).max(320),
  impactNote: z.string().min(1).max(240),
  priority: z.enum(['High', 'Medium', 'Low']),
});

export const aiStructuredInsightsSchema = z.object({
  summary: z.string().min(1).max(600),
  currentConditions: z.string().min(1).max(600),
  keyPollutants: z.array(z.string().min(1).max(220)).min(1).max(6),
  practicalRecommendations: z.array(aiRecommendationSchema).min(2).max(8),
  activityGuidance: z.string().min(1).max(500),
  historicalComparison: z.string().min(1).max(400),
  dataLimitations: z.string().min(1).max(400),
  generatedAt: z.string().min(1),
});

export const aiAskResponseSchema = z.object({
  answer: z.string().min(1).max(900),
  supportingObservations: z.array(z.string().min(1).max(240)).min(1).max(5),
  precautions: z.array(z.string().min(1).max(240)).min(1).max(5),
  dataLimitations: z.string().min(1).max(400),
  generatedAt: z.string().min(1),
});

export type AiRecommendationOutput = z.infer<typeof aiRecommendationSchema>;
export type AiStructuredInsights = z.infer<typeof aiStructuredInsightsSchema>;
export type AiAskResponse = z.infer<typeof aiAskResponseSchema>;
