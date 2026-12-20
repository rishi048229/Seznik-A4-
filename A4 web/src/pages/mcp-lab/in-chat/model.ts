/**
 * "Seznik MCP inside other AI apps" design lab: metadata, mock tool data and the text Seznik tools return.
 * Pure data, no network. Reuses the mock documents of the first MCP lab (../shared).
 */
import { DOCS, FOUND_BILLS, INVOICE_ITEMS, MCP_URL, PHONE_NAME, PRINTERS, type PrinterId } from '../shared';

export { DOCS, FOUND_BILLS, MCP_URL, PHONE_NAME, PRINTERS };
export type { PrinterId };

/* ------------------------------------------------------------------ frames */

/** Neutral host app frames. `panel` is the desktop chat app with a right-side panel (variation 4). */
export type FrameKind = 'desktop' | 'phone' | 'terminal' | 'editor' | 'panel';

export const FRAME_LABEL: Record<FrameKind, string> = {
  desktop: 'Desktop/web AI chat app',
  phone: 'Phone AI chat app',
  terminal: 'Terminal AI (CLI)',
  editor: 'Code editor AI panel',
  panel: 'Desktop/web AI chat app · side panel',
};

export type IcVariantProps = {
  frame: FrameKind;
  dark: boolean;
  reduced: boolean;
  /** Gallery frames: host prompts and our approvals answer themselves after a pause so the whole flow plays. */
  demo: boolean;
  /** Full-screen page: show small lab-only controls (for example the step picker of variation 5). */
  chrome: boolean;
  /** Variation 5 only: which step to start on. */
  step?: number;
};

export type IcMeta = {
  id: string;
  name: string;
  level: string;
  concept: string;
  shownBy: string;
  frames: FrameKind[];
};

export const IC_VARIANTS: IcMeta[] = [
  {
    id: 'ic1',
    name: 'Text only',
    level: 'Level 1 · text',
    concept:
      'Seznik answers in clean markdown: one summary line, a compact table of the bills, the invoice totals and two links (Open in Seznik Studio, Approve print in Seznik). The print is approved on the phone.',
    shownBy: 'Works everywhere. The universal fallback: this is what terminal and editor AIs and apps without MCP Apps show.',
    frames: ['desktop', 'phone', 'terminal', 'editor'],
  },
  {
    id: 'ic2',
    name: 'Text + page image',
    level: 'Level 2 · image',
    concept: 'The same answer, plus the A4 page itself: preview_page returns a PNG of the invoice and of the label sheet, shown right in the chat. Tap to zoom.',
    shownBy: 'Apps that display images returned by tools. Others fall back to the text in variation 1.',
    frames: ['desktop', 'phone'],
  },
  {
    id: 'ic3',
    name: 'Inline Seznik card',
    level: 'Level 3 · interactive (MCP App)',
    concept:
      'A small Seznik widget inside the chat, in the Workspace style: A4 thumbnail, totals, copies and printer, Approve / Edit / Cancel, then live print status. Also a "Found 3 bills" card and a label-sheet card. Two locks: the AI app asks, and Seznik asks.',
    shownBy: 'Apps that support MCP Apps (e.g. Claude web/desktop, Cursor; others may vary). Everyone else gets variation 1 or 2.',
    frames: ['desktop', 'phone'],
  },
  {
    id: 'ic4',
    name: 'Expanded workspace',
    level: 'Level 3 · interactive, expanded',
    concept:
      'Open on the card grows it into a full Seznik editor inside the AI app: editable invoice lines, live A4 preview, printer and copies, Approve print. As a fullscreen overlay or as a right-side panel next to the chat.',
    shownBy: 'Apps that support MCP Apps and let an app go fullscreen or open a side panel. Where they cannot, the card stays inline.',
    frames: ['desktop', 'panel', 'phone'],
  },
  {
    id: 'ic5',
    name: 'Connect & sign-in',
    level: 'Setup · every app',
    concept:
      'How someone connects Seznik: the AI app\'s "Add custom connector" dialog with the server URL, then our own Seznik consent page (permissions, Allow / Cancel), then "Seznik connected · 7 tools" back in the app.',
    shownBy: 'Every app that adds remote MCP servers with sign-in (OAuth). CLI and editor AIs open the same consent page in the browser.',
    frames: ['desktop', 'phone'],
  },
];

export const metaOf = (id: string) => IC_VARIANTS.find((v) => v.id === id);

/* ------------------------------------------------------------------- tools */

export const SEZNIK_TOOLS: { name: string; what: string; asks?: boolean }[] = [
  { name: 'search_documents', what: 'Find saved bills, forms and pages' },
  { name: 'create_document', what: 'Make bills and GST invoices' },
  { name: 'make_label_sheet', what: 'Lay out labels on A4' },
  { name: 'make_worksheet', what: 'Kids and study worksheets' },
  { name: 'preview_page', what: 'A picture of the page' },
  { name: 'print_document', what: 'Print through your phone', asks: true },
  { name: 'printer_status', what: 'Phone and printer status' },
];

export const STUDIO_URL = 'https://seznik.in/studio/d/inv-0042';
export const APPROVE_URL = 'https://seznik.in/approve/pj-0193';
export const ACCOUNT = { name: 'Seznik Demo Store', phone: '+91 98765 43210', initials: 'SD' };

/* ----------------------------------------------------------------- invoice */

export type Line = { id: string; name: string; qty: number; rate: number };

export const INITIAL_LINES: Line[] = INVOICE_ITEMS.map((it, i) => ({ id: `l${i}`, name: it.name, qty: it.qty, rate: Number(it.rate.replace(/,/g, '')) }));

export function inr(n: number) {
  return n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

export function totals(lines: Line[]) {
  const sub = lines.reduce((s, l) => s + l.qty * l.rate, 0);
  const cgst = Math.round(sub * 0.09);
  return { sub, cgst, sgst: cgst, total: sub + cgst * 2 };
}

export const BILLS_TOTAL = '₹25,610';

/* ------------------------------------------------- tool text (markdown) */

/** A tiny markdown-like model the hosts render: rich in chat apps, as plain text in the terminal. */
export type Block =
  | { t: 'p'; text: string }
  | { t: 'h'; text: string }
  | { t: 'table'; head: string[]; rows: string[][]; right?: number[] }
  | { t: 'kv'; rows: [string, string][]; strongLast?: boolean }
  | { t: 'links'; links: { label: string; href: string }[] }
  | { t: 'list'; items: string[] };

export const BILLS_BLOCKS: Block[] = [
  { t: 'p', text: `Found **3 bills** for Sharma Traders this month, **${BILLS_TOTAL}** in total, and made GST invoice **INV-0042**.` },
  {
    t: 'table',
    head: ['Bill', 'Date', 'Items', 'Amount'],
    rows: FOUND_BILLS.map((b) => [b.code, b.date, b.subtitle.replace(' items', ''), b.amount ?? '']),
    right: [2, 3],
  },
  { t: 'h', text: 'INV-0042 · Sharma Traders' },
  {
    t: 'kv',
    rows: [
      ['Subtotal (3 items)', '₹36,000'],
      ['CGST 9%', '₹3,240'],
      ['SGST 9%', '₹3,240'],
      ['Total', '₹42,480'],
    ],
    strongLast: true,
  },
  { t: 'p', text: `Ready to print **2 copies** on the A4 HD through ${PHONE_NAME}. Nothing prints until you approve.` },
  {
    t: 'links',
    links: [
      { label: 'Open in Seznik Studio', href: STUDIO_URL },
      { label: 'Approve print in Seznik', href: APPROVE_URL },
    ],
  },
];

/** The raw text a tool returned, shown when a host's tool-call row is expanded. */
export const RAW = {
  search: `Found 3 documents (bills) for "Sharma Traders", 1-19 Dec 2026, total ₹25,610.

| Bill    | Date   | Items | Amount  |
|---------|--------|------:|--------:|
| BL-0187 | 2 Dec  |     5 | ₹8,260  |
| BL-0193 | 9 Dec  |     8 | ₹12,040 |
| BL-0201 | 15 Dec |     3 | ₹5,310  |`,
  create: `Created GST invoice INV-0042 for Sharma Traders (1 page).
Subtotal ₹36,000 · CGST 9% ₹3,240 · SGST 9% ₹3,240 · Total ₹42,480

Open in Seznik Studio: ${STUDIO_URL}`,
  preview: `Image: INV-0042, page 1 of 1 (PNG, 1240 × 1754)
Alt text: GST invoice INV-0042, Sharma Traders, total ₹42,480`,
  labels: `Made label sheet LBL-0012: 24 labels, 3 × 8 on one A4 page.
Open in Seznik Studio: https://seznik.in/studio/d/lbl-0012`,
  previewLabels: `Image: LBL-0012, page 1 of 1 (PNG, 1240 × 1754)
Alt text: 24 shipping labels with names, order numbers and PIN codes`,
  print: `Print job PJ-0193 sent to ${PHONE_NAME}: INV-0042, 2 copies on A4 HD.
Waiting for your approval in the Seznik app.
Approve or cancel: ${APPROVE_URL}`,
  printDone: `PJ-0193 printed: 2 copies of INV-0042 on A4 HD (2 pages).`,
};

export const ARGS = {
  search: { query: 'Sharma Traders', kind: 'bill', from: '2026-12-01', to: '2026-12-19' },
  create: { kind: 'gst_invoice', customer: 'Sharma Traders', from_bills: ['BL-0187', 'BL-0193', 'BL-0201'] },
  preview: { document: 'INV-0042', page: 1 },
  labels: { template: '3x8', source: 'orders:today', count: 24 },
  previewLabels: { document: 'LBL-0012', page: 1 },
  print: { document: 'INV-0042', copies: 2, printer: 'A4 HD' },
};

export const PRINT_STAGES = ['Queued', 'Phone received', 'Printing', 'Done'] as const;
