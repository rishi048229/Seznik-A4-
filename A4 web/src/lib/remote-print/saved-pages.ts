import { billHtml } from '@/lib/bills/bill-html';
import type { Bill, BusinessProfile } from '@/lib/bills/types';
import { imageUris } from '@/lib/canvas/html';
import { printJobPlan, type PrintJob } from '@/lib/sync/core/print-jobs';
import { designToHtml } from '~/lib/canvas-export';
import { loadDoc } from '~/lib/canvas-store';
import { pullLatest } from '~/lib/sync/manager';
import { KEYS } from '~/lib/sync/webData';
import { EMPTY_PROFILE } from '~/pages/business/shared';

const MISSING = 'This page is not in this browser yet. Check in Account that sync is on, then send it again.';

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

/**
 * A job from a connected AI names a saved page or bill instead of carrying a PDF. It is laid out here from the same
 * print HTML the canvas and the bill book use, after a sync, so a page the AI just changed prints as it is now.
 */
export async function savedPages(job: Pick<PrintJob, 'pdf' | 'source'>): Promise<{ html: string; photos: boolean }> {
  const plan = printJobPlan(job);
  await pullLatest();
  if (plan.kind === 'design') {
    const doc = await loadDoc(plan.designId);
    if (!doc) throw new Error(MISSING);
    return { html: await designToHtml(doc), photos: imageUris(doc).length > 0 };
  }
  if (plan.kind === 'bill') {
    const bill = (read<Bill[]>(KEYS.bills) ?? []).find((b) => b?.id === plan.billId);
    if (!bill) throw new Error(MISSING);
    const profile: BusinessProfile = { ...EMPTY_PROFILE, ...read<Partial<BusinessProfile>>(KEYS.business) };
    return { html: billHtml(bill, profile, { withQr: true, template: profile.billTemplate ?? 'classic' }), photos: false };
  }
  throw new Error(plan.kind === 'unsupported' ? plan.reason : MISSING);
}
