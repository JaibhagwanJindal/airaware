import { GoogleGenAI, Type } from '@google/genai';
import { getServerEnv } from '@/lib/env';
import {
  AIRAWARE_SYSTEM_INSTRUCTION,
  buildAskPrompt,
  buildInsightsPrompt,
  type AiConversationTurn,
  type AiPreferenceContext,
  type VerifiedReadingContext,
} from './ai-prompts';
import {
  aiAskResponseSchema,
  aiStructuredInsightsSchema,
  type AiAskResponse,
  type AiStructuredInsights,
} from './ai.schemas';

export class AiServiceConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiServiceConfigError';
  }
}

export class AiServiceResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiServiceResponseError';
  }
}

export interface GeminiClient {
  generateJson(params: {
    model: string;
    systemInstruction: string;
    prompt: string;
    responseSchema: Record<string, unknown>;
  }): Promise<string>;
}

function createDefaultGeminiClient(apiKey: string): GeminiClient {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: 'v1beta' },
  });
  return {
    async generateJson({ model, systemInstruction, prompt, responseSchema }) {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
          thinkingConfig: { thinkingBudget: 0 },
          maxOutputTokens: 1600,
          temperature: 0.2,
          abortSignal: AbortSignal.timeout(25000),
        },
      });
      return response.text ?? '';
    },
  };
}

const INSIGHTS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    currentConditions: { type: Type.STRING },
    keyPollutants: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    practicalRecommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            enum: [
              'Outdoor Activities',
              'Indoor Protection',
              'Travel',
              'Home Environment',
            ],
          },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          whyItHelps: { type: Type.STRING },
          impactNote: { type: Type.STRING },
          priority: {
            type: Type.STRING,
            enum: ['High', 'Medium', 'Low'],
          },
        },
        required: [
          'category',
          'title',
          'description',
          'whyItHelps',
          'impactNote',
          'priority',
        ],
      },
    },
    activityGuidance: { type: Type.STRING },
    historicalComparison: { type: Type.STRING },
    dataLimitations: { type: Type.STRING },
    generatedAt: { type: Type.STRING },
  },
  required: [
    'summary',
    'currentConditions',
    'keyPollutants',
    'practicalRecommendations',
    'activityGuidance',
    'historicalComparison',
    'dataLimitations',
    'generatedAt',
  ],
};

const ASK_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    answer: { type: Type.STRING },
    supportingObservations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    precautions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    dataLimitations: { type: Type.STRING },
    generatedAt: { type: Type.STRING },
  },
  required: [
    'answer',
    'supportingObservations',
    'precautions',
    'dataLimitations',
    'generatedAt',
  ],
};

function parseValidatedJson<T>(
  rawText: string,
  schema: { safeParse: (val: unknown) => { success: true; data: T } | { success: false } },
): T {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new AiServiceResponseError('Gemini returned non-JSON output.');
  }

  const withTimestamp =
    parsedJson && typeof parsedJson === 'object'
      ? { generatedAt: new Date().toISOString(), ...(parsedJson as Record<string, unknown>) }
      : parsedJson;

  const validated = schema.safeParse(withTimestamp);
  if (!validated.success) {
    throw new AiServiceResponseError(
      'Gemini response did not match the expected structured schema.',
    );
  }
  return validated.data;
}

export async function generateGroundedInsights(
  reading: VerifiedReadingContext,
  injectedClient?: GeminiClient,
  preferences?: AiPreferenceContext,
): Promise<{ insights: AiStructuredInsights; model: string }> {
  const { geminiApiKey, geminiModel } = getServerEnv();
  if (!injectedClient && !geminiApiKey) {
    throw new AiServiceConfigError(
      'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in .env.local to enable live Gemini insights.',
    );
  }

  const client = injectedClient ?? createDefaultGeminiClient(geminiApiKey);
  const rawText = await client.generateJson({
    model: geminiModel,
    systemInstruction: AIRAWARE_SYSTEM_INSTRUCTION,
    prompt: buildInsightsPrompt(reading, preferences),
    responseSchema: INSIGHTS_RESPONSE_SCHEMA,
  });

  const insights = parseValidatedJson(rawText, aiStructuredInsightsSchema);
  return { insights, model: geminiModel };
}

export async function answerAirQualityQuestion(
  question: string,
  reading: VerifiedReadingContext,
  injectedClient?: GeminiClient,
  options?: {
    preferences?: AiPreferenceContext;
    history?: readonly AiConversationTurn[];
  },
): Promise<{ response: AiAskResponse; model: string }> {
  const { geminiApiKey, geminiModel } = getServerEnv();
  if (!injectedClient && !geminiApiKey) {
    throw new AiServiceConfigError(
      'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in .env.local to ask live Gemini questions.',
    );
  }

  const client = injectedClient ?? createDefaultGeminiClient(geminiApiKey);
  const rawText = await client.generateJson({
    model: geminiModel,
    systemInstruction: AIRAWARE_SYSTEM_INSTRUCTION,
    prompt: buildAskPrompt(
      question,
      reading,
      options?.preferences,
      options?.history,
    ),
    responseSchema: ASK_RESPONSE_SCHEMA,
  });

  const response = parseValidatedJson(rawText, aiAskResponseSchema);
  return { response, model: geminiModel };
}
