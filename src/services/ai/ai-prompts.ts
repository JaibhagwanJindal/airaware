import type { z } from 'zod';
import type {
  aiConversationTurnSchema,
  aiPreferenceContextSchema,
  verifiedReadingContextSchema,
} from '@/lib/validation/api.schemas';

export type VerifiedReadingContext = z.infer<typeof verifiedReadingContextSchema>;
export type AiPreferenceContext = z.infer<typeof aiPreferenceContextSchema>;
export type AiConversationTurn = z.infer<typeof aiConversationTurnSchema>;

export const AIRAWARE_SYSTEM_INSTRUCTION =
  'You are an environmental intelligence assistant. Use only the environmental data provided to you. Never invent or assume current pollution readings. If information is missing, outdated or unavailable, say so. Distinguish observed measurements from modelled estimates. Do not make medical diagnoses. Provide practical, cautious, evidence-grounded explanations.';

function serializePreferences(preferences?: AiPreferenceContext): string {
  if (!preferences) {
    return 'User Routine Preferences: Not personalized (general family guidance).';
  }
  const activities =
    preferences.activities.length > 0
      ? preferences.activities.join(', ')
      : 'general daily routines';
  return `User Routine Preferences: Activities=[${activities}], Sensitivity setting=${preferences.sensitivityLevel} (non-medical preference only).`;
}

function serializeReading(reading: VerifiedReadingContext): string {
  const pollutantLines = reading.pollutants.map((p) => {
    const valStr = p.value !== null ? `${p.value} ${p.unit}` : 'Unavailable';
    return `- ${p.code} (${p.name}): ${valStr} [status: ${p.status}]`;
  });

  const historyLine = reading.historicalSummary
    ? reading.historicalSummary.previousPeriodAvgAqi !== null &&
      reading.historicalSummary.deltaAqi !== null
      ? `Previous ${reading.historicalSummary.daysCovered}-day baseline average AQI: ${reading.historicalSummary.previousPeriodAvgAqi} (delta vs latest day: ${reading.historicalSummary.deltaAqi >= 0 ? '+' : ''}${reading.historicalSummary.deltaAqi})`
      : 'Historical comparison data is unavailable.'
    : 'Historical comparison data was not supplied.';

  return [
    `Location: ${reading.locationName} (${reading.latitude.toFixed(3)}, ${reading.longitude.toFixed(3)})`,
    `AQI: ${reading.aqi !== null ? `${reading.aqi} (${reading.aqiCategory ?? 'Unknown'})` : 'Unavailable'}`,
    `AQI Standard: ${reading.aqiStandard}`,
    `Prominent Pollutant: ${reading.prominentPollutant ?? 'Unavailable'}`,
    `Source Provider: ${reading.provider} (sourceType: ${reading.sourceType})`,
    `Measured At (UTC): ${reading.measuredAt}`,
    `Fetched At (UTC): ${reading.fetchedAt}`,
    'Pollutant Measurements:',
    ...pollutantLines,
    `Historical Context: ${historyLine}`,
    `Known Limitations: ${reading.limitations.length > 0 ? reading.limitations.join(' | ') : 'None noted'}`,
  ].join('\n');
}

export function buildInsightsPrompt(
  reading: VerifiedReadingContext,
  preferences?: AiPreferenceContext,
): string {
  return [
    'Generate structured, non-medical environmental guidance for the verified air-quality snapshot below.',
    'Include practical recommendations covering Outdoor Activities, Indoor Protection, Travel, and Home Environment tailored to the user routine preferences when provided.',
    'Explicitly note whether data is a modelled estimate or station observation, and state if any pollutants or historical comparisons are unavailable.',
    '',
    serializePreferences(preferences),
    '',
    'VERIFIED ENVIRONMENTAL DATA:',
    serializeReading(reading),
  ].join('\n');
}

export function buildAskPrompt(
  question: string,
  reading: VerifiedReadingContext,
  preferences?: AiPreferenceContext,
  history?: readonly AiConversationTurn[],
): string {
  const historyBlock =
    history && history.length > 0
      ? [
          'RECENT CONVERSATION CONTEXT:',
          ...history.map((t) => `${t.role.toUpperCase()}: ${t.content}`),
          '',
        ]
      : [];

  return [
    'Answer the user question strictly using the verified environmental data below.',
    'If the data needed to answer part of the question is missing or unavailable, state that explicitly rather than guessing.',
    'Avoid medical diagnoses or alarmist phrasing.',
    '',
    serializePreferences(preferences),
    '',
    ...historyBlock,
    `USER QUESTION: ${question}`,
    '',
    'VERIFIED ENVIRONMENTAL DATA:',
    serializeReading(reading),
  ].join('\n');
}
