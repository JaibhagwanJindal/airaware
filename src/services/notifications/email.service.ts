import { getServerEnv } from '@/lib/env';

export interface EmailSendResult {
  sent: boolean;
  reason?: string;
}

export async function sendAlertEmail(params: {
  to: string;
  subject: string;
  title: string;
  message: string;
  locationName: string;
}): Promise<EmailSendResult> {
  const { resendApiKey, resendFromEmail } = getServerEnv();
  if (!resendApiKey || !resendFromEmail) {
    return {
      sent: false,
      reason:
        'Resend email credentials (RESEND_API_KEY / RESEND_FROM_EMAIL) are not configured.',
    };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        from: resendFromEmail,
        to: [params.to],
        subject: params.subject,
        text: `${params.title}\n\n${params.message}\n\nInformational notice from AirAware. Not medical advice.`,
        html: `
          <div style="font-family:sans-serif;max-width:540px;margin:0 auto;padding:24px;border:1px solid #e6ece7;border-radius:14px;">
            <div style="font-size:12px;font-weight:700;color:#205d49;text-transform:uppercase;letter-spacing:1px;">AirAware Alert · ${escapeHtml(params.locationName)}</div>
            <h2 style="margin:10px 0;color:#1d302e;font-size:18px;">${escapeHtml(params.title)}</h2>
            <p style="color:#4b5c55;font-size:14px;line-height:1.6;">${escapeHtml(params.message)}</p>
            <hr style="border:none;border-top:1px solid #edf2ee;margin:18px 0;" />
            <p style="color:#7c8a84;font-size:11px;">Informational air-quality alert from AirAware. Not medical advice.</p>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      return {
        sent: false,
        reason: `Resend returned HTTP ${response.status}.`,
      };
    }

    return { sent: true };
  } catch {
    return { sent: false, reason: 'Network timeout calling Resend API.' };
  }
}

function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
