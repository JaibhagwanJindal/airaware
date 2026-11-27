import { NextResponse } from 'next/server';
import { checkRateLimit, getClientRateLimitKey } from '@/lib/rate-limit';
import { aiInsightsRequestSchema } from '@/lib/validation/api.schemas';
import {
  AiServiceConfigError,
  AiServiceResponseError,
  generateGroundedInsights,
} from '@/services/ai/gemini.service';
import { persistAiInsightToSupabase } from '@/services/db/readings.repository';

const MAX_BODY_BYTES = 24_000;

export async function POST(request: Request) {
  const rate = checkRateLimit(
    getClientRateLimitKey(request, 'ai-insights'),
    12,
    60_000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded for AI insights. Please wait a moment.' },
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

  const parsed = aiInsightsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid reading context for AI insights.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const { insights, model } = await generateGroundedInsights(
      parsed.data.reading,
      undefined,
      parsed.data.preferences,
    );

    await persistAiInsightToSupabase({
      latitude: parsed.data.reading.latitude,
      longitude: parsed.data.reading.longitude,
      locationName: parsed.data.reading.locationName,
      readingReference: parsed.data.reading.measuredAt,
      insightType: 'overview',
      responseData: insights,
      model,
    }).catch(() => false);

    return NextResponse.json({ insights, model }, { status: 200 });
  } catch (error) {
    if (error instanceof AiServiceConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof AiServiceResponseError) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    return NextResponse.json(
      { error: 'Failed to generate AI insights. Please try again shortly.' },
      { status: 502 },
    );
  }
}
