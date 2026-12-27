import type { EmailMessage } from './ports';

/**
 * Transactional email templates (plain text + simple, inline-styled HTML that renders in Gmail, Outlook and phone
 * mail apps). Never put a one-time code in a subject line: subjects show up in lock-screen notifications.
 */

const BRAND = 'Seznik A4';
const GREEN = '#0f9d58';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function layout(title: string, bodyHtml: string, footer: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#f4f5f2;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1d211e">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f5f2;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background:#ffffff;border-radius:14px;border:1px solid #e3e6e1">
<tr><td style="padding:22px 28px 0 28px;font-weight:700;font-size:15px;letter-spacing:.2px;color:${GREEN}">${BRAND}</td></tr>
<tr><td style="padding:8px 28px 24px 28px;font-size:15px;line-height:1.55">
<h1 style="margin:8px 0 14px 0;font-size:20px;line-height:1.3;color:#1d211e">${esc(title)}</h1>
${bodyHtml}
</td></tr></table>
<p style="max-width:480px;margin:14px auto 0 auto;font-size:12px;line-height:1.5;color:#6b716c">${esc(footer)}</p>
</td></tr></table></body></html>`;
}

const codeBox = (code: string) =>
  `<p style="margin:18px 0;text-align:center"><span style="display:inline-block;font-family:Consolas,Menlo,monospace;font-size:30px;font-weight:700;letter-spacing:8px;padding:12px 18px;border-radius:10px;background:#eef7f1;color:#1d211e">${esc(code)}</span></p>`;

export type CodePurpose = 'verify' | 'login' | 'reset' | 'confirm';

/** Sign-up / sign-in / password-reset code. */
export function codeEmail(to: string, purpose: CodePurpose, code: string, minutes: number): EmailMessage {
  const subject = purpose === 'reset' ? `Reset your ${BRAND} password` : purpose === 'verify' ? `Confirm your email for ${BRAND}` : purpose === 'confirm' ? `Confirm a change to your ${BRAND} account` : `Your ${BRAND} sign-in code`;
  const lead =
    purpose === 'reset'
      ? 'Use this code to set a new password.'
      : purpose === 'verify'
        ? 'Use this code to confirm your email and finish creating your account.'
        : purpose === 'confirm'
          ? 'Someone signed in to your account asked to delete it or to set a password. Use this code only if it was you.'
          : 'Use this code to sign in.';
  const ignore = purpose === 'reset' ? 'If you did not ask to reset your password, ignore this email: your password stays the same.' : purpose === 'confirm' ? 'If it was not you, do not share the code: open the app, choose "Sign out everywhere" and change your password.' : 'If you did not ask for this code, ignore this email.';
  const text = `Your ${BRAND} code is ${code}. It expires in ${minutes} minutes.\n\n${lead}\n\n${ignore}\nNever share this code with anyone, including people who say they are from Seznik.`;
  const html = layout(
    subject,
    `<p style="margin:0">${esc(lead)}</p>${codeBox(code)}<p style="margin:0;color:#4a504b">It expires in ${minutes} minutes.</p>`,
    `${ignore} Never share this code with anyone, including people who say they are from Seznik.`,
  );
  return { to, subject, text, html, kind: 'code' };
}

/** Sent when an account signs in on a device it has not used before (and already has other devices). */
export function newDeviceEmail(to: string, o: { deviceName?: string | null; platform: string; when: Date }): EmailMessage {
  const what = o.deviceName?.trim() ? `${o.deviceName.trim()} (${o.platform})` : o.platform === 'web' ? 'a web browser' : `an ${o.platform} device`;
  const when = o.when.toUTCString();
  const subject = `New sign-in to your ${BRAND} account`;
  const advice = 'If this was not you, open the app, go to Account > Devices, choose "Sign out everywhere", then change your password.';
  const text = `Your ${BRAND} account was just used to sign in on ${what} (${when}).\n\nIf this was you, there is nothing to do.\n${advice}`;
  const html = layout(
    subject,
    `<p style="margin:0 0 12px 0">Your account was just used to sign in on <b>${esc(what)}</b>.</p><p style="margin:0 0 12px 0;color:#4a504b">${esc(when)}</p><p style="margin:0">If this was you, there is nothing to do.</p>`,
    advice,
  );
  return { to, subject, text, html, kind: 'alert' };
}
