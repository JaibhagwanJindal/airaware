import { NextResponse } from 'next/server';
import { enforceRateLimit } from '@/lib/api-helpers';
import { aiInsightsRequestSchema } from '@/lib/validation/api.schemas';
import {
  AiServiceConfigError,
  AiServiceResponseError,
  generateGroundedInsights,
} from '@/services/ai/gemini.service';

const MAX_BODY_BYTES = 24_000;

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'ai-insights', 12, 60_000);
  if (limited) return limited;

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
