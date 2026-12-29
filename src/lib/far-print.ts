import type { PrintJob, PrintJobHint } from '@/lib/sync/core/print-jobs';
import type { DeviceInfo } from '@/lib/sync/core/types';

/** Far print: any signed-in phone or browser prints on the printer connected to any other. Shared by app and website. */

const PLATFORM: Record<string, string> = { android: 'Android phone', ios: 'iPhone', web: 'Web browser' };
export const deviceName = (d: Pick<DeviceInfo, 'name' | 'platform'>) => d.name || PLATFORM[d.platform] || 'Device';

/** Ready to print there now: online with a printer. */
export const canPrintNow = (d: DeviceInfo) => d.online === true && Boolean(d.printer);

/** The devices pages can be sent to, ready ones first, then online, then most recently used. */
export function printTargets(devices: DeviceInfo[], me: string): DeviceInfo[] {
  const rank = (d: DeviceInfo) => (canPrintNow(d) ? 0 : d.online ? 1 : 2);
  return devices.filter((d) => d.deviceId !== me).sort((a, b) => rank(a) - rank(b) || (b.lastSeenAt ?? 0) - (a.lastSeenAt ?? 0));
}

/** One line under the device's name in the picker. */
export function targetLine(d: DeviceInfo): string {
  if (canPrintNow(d)) return `${d.printer!.name} · ${d.printer!.state === 'printing' ? 'printing now' : d.auto ? 'prints by itself' : 'asks there first'}`;
  if (d.online) return 'Online, no printer connected';
  return 'Not open now. It waits there for 24 hours';
}

export function lastSeen(at: number | undefined, now: number): string {
  if (!at) return 'never';
  const minutes = Math.max(0, Math.round((now - at) / 60_000));
  if (minutes < 2) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
  return `${Math.round(minutes / 60 / 24)} d ago`;
}

/** Plain words for the security list (server: GET /v1/auth/activity). */
export function activityText(action: string): string {
  const text: Record<string, string> = {
    login: 'Signed in',
    login_google: 'Signed in with Google',
    login_phone: 'Signed in with a phone code',
    google_linked: 'Google sign-in added',
    password_changed: 'Password changed',
    password_reset: 'Password reset by email code',
    device_revoked: 'A device was signed out',
    others_signed_out: 'All other devices were signed out',
    logout_all: 'Signed out everywhere',
    email_verified: 'Email confirmed',
  };
  return text[action] ?? 'Account change';
}

/** "Chrome on Windows" or "Phone app" from the browser's own description. */
export function agentName(agent: string | null): string {
  if (!agent) return '';
  if (/okhttp|CFNetwork|Expo/i.test(agent)) return 'Phone app';
  const browser = /Edg\//.test(agent) ? 'Edge' : /OPR\//.test(agent) ? 'Opera' : /Firefox\//.test(agent) ? 'Firefox' : /Chrome\//.test(agent) ? 'Chrome' : /Safari\//.test(agent) ? 'Safari' : '';
  const os = /Windows/.test(agent) ? 'Windows' : /Android/.test(agent) ? 'Android' : /iPhone|iPad/.test(agent) ? 'iPhone' : /Mac OS/.test(agent) ? 'Mac' : /Linux/.test(agent) ? 'Linux' : '';
  return [browser, os].filter(Boolean).join(' on ');
}

const ENDED = new Set(['done', 'failed', 'cancelled']);
export const jobEnded = (job: Pick<PrintJob, 'status'>) => ENDED.has(job.status);

type JobSource = { printJob(id: string): Promise<PrintJob>; onPrintJob(listener: (hint: PrintJobHint) => void): () => void };

/** Follows a sent job until it ends: at once on a live message, with a slow check as the fallback. Returns stop. */
export function watchJob(source: JobSource, id: string, onJob: (job: PrintJob) => void, everyMs = 4000): () => void {
  let stopped = false;
  let round = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const until = Date.now() + 15 * 60_000;
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    off();
  };
  const check = async () => {
    clearTimeout(timer);
    // A newer check started while this one waited: its answer is the one that counts.
    const mine = ++round;
    try {
      const job = await source.printJob(id);
      if (stopped || mine !== round) return;
      onJob(job);
      if (jobEnded(job)) return stop();
    } catch {
      // No internet for a moment: asked again below.
    }
    if (stopped || mine !== round) return;
    if (Date.now() > until) return stop();
    timer = setTimeout(() => void check(), everyMs);
  };
  const off = source.onPrintJob((hint) => {
    if (!hint.id || hint.id === id) void check();
  });
  timer = setTimeout(() => void check(), 1200);
  return stop;
}
