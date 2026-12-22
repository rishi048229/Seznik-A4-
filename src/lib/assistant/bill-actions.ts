import { type Href, router } from 'expo-router';

import { billIdOf, type Card } from '@/lib/assistant/types';
import { billHtml, shareBillPdf } from '@/lib/bills/print';
import { EMPTY_PROFILE, getBill, isBusinessReady, loadBusiness } from '@/lib/bills/store';
import type { Bill, BusinessProfile } from '@/lib/bills/types';
import { withLoading } from '@/lib/dialog';
import { openPreview } from '@/lib/open-preview';
import { syncController } from '@/lib/sync/manager';

/**
 * What a bill card's buttons do. The assistant never prints: Print here goes through the same local path as
 * the bill screen (bills/[id] → Print): the bill's A4 HTML opens in the preview, which checks the printer
 * connection, offers Connect, and prints on the Seznik printer.
 *
 * A bill the assistant made reaches this phone through normal Cloud sync. If it is not here yet (or the copy
 * here is older than the card), one sync round runs first, as the print-from-anywhere inbox does. If it still
 * has not arrived, the card's own bill and profile are printed.
 */

/** How long to wait for sync before using the card's copy. */
const SYNC_WAIT_MS = 10_000;

async function pullLatest(): Promise<void> {
  const controller = syncController();
  if (controller.getSnapshot().mode !== 'cloud') return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, SYNC_WAIT_MS);
  });
  try {
    await Promise.race([controller.syncNow({ manual: true }).catch(() => undefined), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** The freshest bill (the phone's synced copy, or the card's) and the business profile to print it with. */
export async function resolveCardBill(card: Card): Promise<{ bill: Bill; profile: BusinessProfile; local: boolean }> {
  const id = billIdOf(card);
  const fromCard = card.document.bill;
  let local = await getBill(id);
  if (!local || local.updatedAt < fromCard.updatedAt) {
    await pullLatest();
    local = await getBill(id);
  }
  const fresh = local && local.updatedAt >= fromCard.updatedAt ? local : null;
  // The phone's own profile has the signature (the card's has it stripped); use the card's when this phone has none.
  const mine = await loadBusiness();
  const profile = isBusinessReady(mine) ? mine : { ...EMPTY_PROFILE, ...card.profile, signature: [] };
  return { bill: fresh ?? fromCard, profile, local: !!fresh };
}

/** Print: the bill screen's own path (A4 preview → printer). */
export async function printCard(card: Card): Promise<void> {
  const { bill, profile } = await withLoading('Getting the latest bill…', () => resolveCardBill(card));
  openPreview({
    title: `${bill.number} ${bill.customer.name}`.trim(),
    kind: 'invoice',
    pageCount: 1,
    html: billHtml(bill, profile, { copies: ['original'], withQr: true }),
    preset: { content: 'text' },
  });
}

/** Share PDF: the bill screen's Share PDF. */
export async function shareCard(card: Card): Promise<void> {
  const { bill, profile } = await withLoading('Making the PDF…', () => resolveCardBill(card));
  await shareBillPdf(bill, profile);
}

/** Open: the bill's own screen in the bill book (after a sync round if it has not arrived yet). */
export async function openCard(card: Card): Promise<boolean> {
  const id = billIdOf(card);
  let local = await getBill(id);
  if (!local) {
    await withLoading('Getting the bill…', pullLatest);
    local = await getBill(id);
  }
  if (!local) return false;
  router.push(`/bills/${encodeURIComponent(id)}` as Href);
  return true;
}
