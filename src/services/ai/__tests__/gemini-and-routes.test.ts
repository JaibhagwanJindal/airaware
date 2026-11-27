import { describe, expect, it } from 'vitest';
import { POST as askPost } from '@/app/api/ai/ask/route';
import { POST as insightsPost } from '@/app/api/ai/insights/route';
import { GET as currentGet } from '@/app/api/air-quality/current/route';
import { GET as searchGet } from '@/app/api/locations/search/route';
import {
  AIRAWARE_SYSTEM_INSTRUCTION,
  buildAskPrompt,
  type VerifiedReadingContext,
} from '../ai-prompts';
import {
  AiServiceConfigError,
  AiServiceResponseError,
  answerAirQualityQuestion,
  generateGroundedInsights,
  type GeminiClient,
} from '../gemini.service';

const SAMPLE_CONTEXT: VerifiedReadingContext = {
  locationName: 'Gurugram, Haryana, India',
  latitude: 28.4595,
  longitude: 77.0266,
  aqi: 245,
  aqiCategory: 'Poor',
  aqiStandard: 'CPCB NAQI (0–500)',
  prominentPollutant: 'PM2.5',
  pollutants: [
    { code: 'PM2.5', name: 'Fine Particulates', value: 103.5, unit: 'µg/m³', status: 'High' },
    { code: 'PM10', name: 'Coarse Particulates', value: 182, unit: 'µg/m³', status: 'Elevated' },
    { code: 'NO₂', name: 'Nitrogen Dioxide', value: 44, unit: 'µg/m³', status: 'Moderate' },
    { code: 'SO₂', name: 'Sulfur Dioxide', value: null, unit: 'µg/m³', status: 'Unavailable' },
  ],
  measuredAt: '2026-11-27T06:00:00Z',
  fetchedAt: '2026-11-27T06:05:00Z',
  provider: 'Open-Meteo Air Quality (CAMS)',
  sourceType: 'modelled',
  limitations: ['Modelled grid estimate; SO₂ unavailable.'],
};

describe('Gemini service grounding and validation', () => {
  it('enforces anti-hallucination rules in system instruction and preserves missing data markers', () => {
    expect(AIRAWARE_SYSTEM_INSTRUCTION).toContain('Never invent or assume current pollution readings');
    const prompt = buildAskPrompt('Is it safe for a morning run?', SAMPLE_CONTEXT);
    expect(prompt).toContain('SO₂ (Sulfur Dioxide): Unavailable');
    expect(prompt).toContain('Gurugram, Haryana, India');
  });

  it('parses valid structured insights from injected Gemini client', async () => {
    const mockClient: GeminiClient = {
      async generateJson() {
        return JSON.stringify({
          summary: 'Air quality is Poor (AQI 245) based on modelled PM2.5 readings.',
          currentConditions: 'PM2.5 at 103.5 µg/m³ is the prominent pollutant.',
          keyPollutants: ['PM2.5: 103.5 µg/m³ (High)', 'SO₂: Unavailable'],
          practicalRecommendations: [
            {
              category: 'Outdoor Activities',
              title: 'Shift intense exercise indoors',
              description: 'Prefer indoor mobility during Poor conditions.',
              whyItHelps: 'Reduces particulate inhalation during exertion.',
              impactNote: 'Lowers personal exposure.',
              priority: 'High',
            },
            {
              category: 'Indoor Protection',
              title: 'Keep windows closed during peaks',
              description: 'Use filtration indoors if available.',
              whyItHelps: 'Limits outdoor fine particles entering.',
              impactNote: 'Supports cleaner indoor breathing.',
              priority: 'High',
            },
          ],
          activityGuidance: 'Consider light indoor exercise instead of outdoor running.',
          historicalComparison: 'Historical comparison data was not supplied.',
          dataLimitations: 'Modelled Open-Meteo estimate; SO₂ was unavailable.',
          generatedAt: '2026-11-27T06:06:00Z',
        });
      },
    };

    const result = await generateGroundedInsights(SAMPLE_CONTEXT, mockClient);
    expect(result.insights.practicalRecommendations).toHaveLength(2);
    expect(result.insights.summary).toContain('245');
  });

  it('rejects malformed Gemini JSON outputs cleanly', async () => {
    const badClient: GeminiClient = {
      async generateJson() {
        return '{not-valid-json';
      },
    };

    await expect(
      answerAirQualityQuestion('Can I walk outside?', SAMPLE_CONTEXT, badClient),
    ).rejects.toBeInstanceOf(AiServiceResponseError);
  });

  it('throws AiServiceConfigError when GEMINI_API_KEY is missing', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      await expect(generateGroundedInsights(SAMPLE_CONTEXT)).rejects.toBeInstanceOf(
        AiServiceConfigError,
      );
    } finally {
      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });
});

describe('API route validation and error handling', () => {
  it('returns 400 on invalid coordinates and short search queries', async () => {
    const badCurrent = await currentGet(
      new Request('http://localhost:3000/api/air-quality/current?lat=999&lon=77'),
    );
    expect(badCurrent.status).toBe(400);

    const badSearch = await searchGet(
      new Request('http://localhost:3000/api/locations/search?q=a'),
    );
    expect(badSearch.status).toBe(400);
  });

  it('returns 400 on invalid AI request body and 503 when Gemini key is absent', async () => {
    const badInsights = await insightsPost(
      new Request('http://localhost:3000/api/ai/insights', {
        method: 'POST',
        body: JSON.stringify({ reading: {} }),
      }),
    );
    expect(badInsights.status).toBe(400);

    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const noKeyAsk = await askPost(
        new Request('http://localhost:3000/api/ai/ask', {
          method: 'POST',
          body: JSON.stringify({
            question: 'Is it safe to run in Gurugram today?',
            reading: SAMPLE_CONTEXT,
          }),
        }),
      );
      expect(noKeyAsk.status).toBe(503);
    } finally {
      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });
});
