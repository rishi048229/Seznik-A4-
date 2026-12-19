import { randomUUID } from 'node:crypto';
import nodemailer from 'nodemailer';
import type { EmailMessage, EmailSender } from '../ports';

/**
 * Resend over HTTPS (POST https://api.resend.com/emails, checked against resend.com/docs on 2026-12-19).
 * - Resend rejects requests without a User-Agent (403), so one is always sent.
 * - An Idempotency-Key makes the single retry safe: a retried send never delivers twice.
 * - The body holds a one-time code, so neither the body nor the recipient is ever logged.
 */
export class ResendEmail implements EmailSender {
  constructor(
    private apiKey: string,
    private from: string,
    private fetchFn: typeof fetch = fetch,
    private replyTo?: string,
  ) {}

  async send(m: EmailMessage): Promise<void> {
    const body = JSON.stringify({
      from: this.from,
      to: [m.to],
      subject: m.subject,
      text: m.text,
      ...(m.html ? { html: m.html } : {}),
      ...(this.replyTo ? { reply_to: this.replyTo } : {}),
      ...(m.kind ? { tags: [{ name: 'kind', value: m.kind }] } : {}),
    });
    const headers = {
      authorization: `Bearer ${this.apiKey}`,
      'content-type': 'application/json',
      'user-agent': 'seznik-a4-api/1.0',
      'idempotency-key': randomUUID(),
    };
    for (let attempt = 0; ; attempt++) {
      let status = 0;
      try {
        const res = await this.fetchFn('https://api.resend.com/emails', { method: 'POST', headers, body, signal: AbortSignal.timeout(10_000) });
        if (res.ok) return;
        status = res.status;
      } catch (e) {
        if (attempt >= 1) throw e;
      }
      // Retry once on rate limit / provider errors / network errors. 4xx (bad key, unverified domain) fail at once.
      const retryable = status === 0 || status === 429 || status >= 500;
      if (!retryable || attempt >= 1) throw new Error(`email provider returned ${status || 'a network error'}`);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}

/** Keeps messages in memory (tests, smoke script) and optionally prints them (local dev only). */
export class ConsoleEmail implements EmailSender {
  readonly outbox: EmailMessage[] = [];
  constructor(private print = false) {}
  async send(m: EmailMessage): Promise<void> {
    this.outbox.push(m);
    if (this.print) console.log(`[email] to=${m.to} subject="${m.subject}"\n${m.text}`);
  }
}

/**
 * Plain SMTP (Gmail / Google Workspace, Zoho, any provider) through nodemailer.
 * Gmail and Workspace: host smtp.gmail.com, port 465, the full address as user and a 16-character App Password
 * (Google account -> Security -> 2-Step Verification -> App passwords). Gmail sends as the signed-in account, so
 * EMAIL_FROM must be that address or a verified "Send mail as" alias.
 * The body holds a one-time code, so neither the body nor the recipient is ever logged.
 */
export class SmtpEmail implements EmailSender {
  private transport: import('nodemailer').Transporter;
  constructor(
    opts: { host: string; port: number; secure: boolean; user?: string; pass?: string },
    private from: string,
    private replyTo?: string,
    createTransport: typeof import('nodemailer').createTransport = nodemailer.createTransport,
  ) {
    this.transport = createTransport({
      host: opts.host,
      port: opts.port,
      secure: opts.secure,
      ...(opts.user ? { auth: { user: opts.user, pass: opts.pass ?? '' } } : {}),
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }

  async send(m: EmailMessage): Promise<void> {
    const mail = {
      from: this.from,
      to: m.to,
      subject: m.subject,
      text: m.text,
      ...(m.html ? { html: m.html } : {}),
      ...(this.replyTo ? { replyTo: this.replyTo } : {}),
    };
    try {
      await this.transport.sendMail(mail);
    } catch (e: any) {
      // One retry for dropped connections / temporary (4xx) SMTP answers; auth and address errors fail at once.
      const code = Number(e?.responseCode ?? 0);
      const temporary = !code || (code >= 400 && code < 500);
      if (!temporary) throw new Error(`smtp returned ${code}`);
      await new Promise((r) => setTimeout(r, 1500));
      try {
        await this.transport.sendMail(mail);
      } catch (e2: any) {
        throw new Error(`smtp returned ${e2?.responseCode ?? 'a network error'}`);
      }
    }
  }
}
