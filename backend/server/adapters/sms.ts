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
 * MSG91 "Send OTP" (checked against docs.msg91.com/otp/sendotp on 2026-12-19):
 *   POST https://control.msg91.com/api/v5/otp?template_id=..&mobile=91XXXXXXXXXX&otp=..&otp_expiry=<minutes>
 *   headers: authkey, content-type: application/json   ->  { "type": "success", "request_id": "..." }
 * We generate and check the code ourselves (otp.ts) and hand MSG91 our own value in `otp`; MSG91 fills the
 * `##OTP##` variable of the DLT-approved template `template_id`. The free-form `text` is not used: Indian
 * operators only deliver DLT-registered templates.
 * Before this can deliver in India: DLT entity + sender id (header) + OTP template registered, and the same
 * template added in MSG91's OTP section (that gives MSG91_TEMPLATE_ID).
 */
export class Msg91Sms implements SmsSender {
  readonly available = true;
  constructor(
    private authKey: string,
    private templateId: string,
    private fetchFn: typeof fetch = fetch,
  ) {}

  async send(to: string, _text: string, otp?: { code: string; minutes: number }): Promise<void> {
    if (!otp) throw new Error('msg91 needs the code');
    const mobile = to.replace(/^\+/, ''); // E.164 without the plus, e.g. 919876543210
    const qs = new URLSearchParams({ template_id: this.templateId, mobile, otp: otp.code, otp_expiry: String(Math.max(1, otp.minutes)) });
    const res = await this.fetchFn(`https://control.msg91.com/api/v5/otp?${qs}`, {
      method: 'POST',
      headers: { authkey: this.authKey, 'content-type': 'application/json', accept: 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(10_000),
    });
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
