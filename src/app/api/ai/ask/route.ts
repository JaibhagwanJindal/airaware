import { NextResponse } from 'next/server';
import { checkRateLimit, getClientRateLimitKey } from '@/lib/rate-limit';
import { aiAskRequestSchema } from '@/lib/validation/api.schemas';
import {
  AiServiceConfigError,
  AiServiceResponseError,
  answerAirQualityQuestion,
} from '@/services/ai/gemini.service';
import { persistAiInsightToSupabase } from '@/services/db/readings.repository';

const MAX_BODY_BYTES = 24_000;

export async function POST(request: Request) {
  const rate = checkRateLimit(
    getClientRateLimitKey(request, 'ai-ask'),
    15,
    60_000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded for AI assistant. Please wait a moment.' },
      {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSeconds) },
      },
    );
  }

  const rawText = await request.text();
  if (rawText.length > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: 'Request payload is too large.' },
      { status: 413 },
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = aiAskRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid question or reading context.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const { response, model } = await answerAirQualityQuestion(
      parsed.data.question,
      parsed.data.reading,
    );

    await persistAiInsightToSupabase({
      latitude: parsed.data.reading.latitude,
      longitude: parsed.data.reading.longitude,
      locationName: parsed.data.reading.locationName,
      readingReference: parsed.data.reading.measuredAt,
      insightType: 'qa',
      responseData: response,
      model,
    }).catch(() => false);

    return NextResponse.json({ response, model }, { status: 200 });
  } catch (error) {
    if (error instanceof AiServiceConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof AiServiceResponseError) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    return NextResponse.json(
      { error: 'Failed to answer question via Gemini. Please try again.' },
      { status: 502 },
    );
  }
}
