import type { SmsSender } from '../ports';

export class ConsoleSms implements SmsSender {
  readonly available = true;
  readonly outbox: { to: string; text: string }[] = [];
  constructor(private print = false) {}
  async send(to: string, text: string): Promise<void> {
    this.outbox.push({ to, text });
    if (this.print) console.log(`[sms] to=${to} ${text}`);
  }
}

/** Production without a configured provider: phone sign-in is hidden (`/v1/auth/config` says phone: false). */
export class DisabledSms implements SmsSender {
  readonly available = false;
  async send(): Promise<void> {
    throw new Error('sms_not_configured');
  }
}

/**
 * MSG91, two ways to send our own code (we generate and check it ourselves in otp.ts; MSG91 only delivers it).
 * Indian operators only deliver DLT-registered templates, so the free-form `text` is never used.
 *
 * 'flow' (default): an SMS template from MSG91 -> SMS -> Templates (Flow), e.g. SEZNIK_LOGIN_OTP. Verified live
 *   on 2026-12-19: the OTP endpoint below answers "success" for such a template but sends nothing.
 *   POST https://control.msg91.com/api/v5/flow
 *   body { template_id, short_url: "0", recipients: [{ mobiles: "91XXXXXXXXXX", OTP: "<code>" }] }
 *   The recipient key OTP fills the template's ##OTP## variable.
 * 'otp' (MSG91_API=otp): a template added in MSG91's OTP section.
 *   POST https://control.msg91.com/api/v5/otp?template_id=..&mobile=91XXXXXXXXXX&otp=..&otp_expiry=<minutes>
 * Both answer { "type": "success", ... } with the authkey header.
 */
export class Msg91Sms implements SmsSender {
  readonly available = true;
  constructor(
    private authKey: string,
    private templateId: string,
    private fetchFn: typeof fetch = fetch,
    private api: 'flow' | 'otp' = 'flow',
  ) {}

  async send(to: string, _text: string, otp?: { code: string; minutes: number }): Promise<void> {
    if (!otp) throw new Error('msg91 needs the code');
    const mobile = to.replace(/^\+/, ''); // E.164 without the plus, e.g. 919876543210
    const headers = { authkey: this.authKey, 'content-type': 'application/json', accept: 'application/json' };
    const res =
      this.api === 'flow'
        ? await this.fetchFn('https://control.msg91.com/api/v5/flow', {
            method: 'POST',
            headers,
            body: JSON.stringify({ template_id: this.templateId, short_url: '0', recipients: [{ mobiles: mobile, OTP: otp.code }] }),
            signal: AbortSignal.timeout(10_000),
          })
        : await this.fetchFn(
            `https://control.msg91.com/api/v5/otp?${new URLSearchParams({ template_id: this.templateId, mobile, otp: otp.code, otp_expiry: String(Math.max(1, otp.minutes)) })}`,
            { method: 'POST', headers, body: '{}', signal: AbortSignal.timeout(10_000) },
          );
    let body: { type?: string } | undefined;
    try {
      body = (await res.json()) as { type?: string };
    } catch {
      body = undefined;
    }
    // Never log the number or the code: only the status.
    if (!res.ok || body?.type !== 'success') throw new Error(`sms provider returned ${res.status} ${body?.type ?? ''}`.trim());
  }
}
