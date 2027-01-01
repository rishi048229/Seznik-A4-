/**
 * The Seznik MCP as the website sees it: the account endpoints (consent, connections, keys, activity) and the
 * structuredContent the MCP tools return to the in-chat widget. Mirrors the backend contract (backend/API.md).
 */
import type { Bill, BillTotals, BusinessProfile } from '@/lib/bills/types';
import type { PrintJobStatus } from '@/lib/sync/core/print-jobs';

/* ------------------------------------------------------------------ scopes */

export type McpScope = 'documents.read' | 'documents.write' | 'print' | 'photos';

/** What a person can allow. `photos` stays in the type for old connections; no tool uses it. */
export const MCP_SCOPES: McpScope[] = ['documents.read', 'documents.write', 'print'];

export const SCOPE_TEXT: Record<McpScope, { label: string; hint: string; short: string }> = {
  'documents.read': { label: 'Read documents', hint: 'Bills, forms and saved pages', short: 'Read' },
  'documents.write': { label: 'Make and change documents', hint: 'New pages and bills, and changes to saved ones', short: 'Create' },
  print: { label: 'Print', hint: 'Sends pages to your printer. You tap Print there, unless you switched on printing by itself', short: 'Print' },
  photos: { label: 'Access photos', hint: 'Scans and gallery images', short: 'Photos' },
};

/** What the consent page ticks before the person changes anything. */
export const DEFAULT_SCOPES: McpScope[] = ['documents.read', 'documents.write', 'print'];

export function isScope(value: unknown): value is McpScope {
  return typeof value === 'string' && (MCP_SCOPES as string[]).includes(value);
}

/* ----------------------------------------------------------- account calls */

/** GET /v1/oauth/requests/:id */
export type OAuthRequest = {
  id: string;
  client: {
    name: string;
    uri?: string;
    /** Where Allow sends the person back to (host, or "scheme://" for an installed app). This is who gets access. */
    redirectHost?: string;
    /** verified: a known AI app's own domain; local: this computer; app: an app installed here; unverified: any other site. */
    redirectKind?: 'verified' | 'local' | 'app' | 'unverified';
    /** The known AI app that owns the return address (verified, or a known app scheme). */
    knownApp?: string;
  };
  scopes: McpScope[];
  /** ISO time or epoch ms. */
  expiresAt: string | number;
};

export type McpConnection = {
  id: string;
  kind: 'oauth' | 'key';
  name: string;
  scopes: McpScope[];
  createdAt: string | number;
  lastUsedAt: string | number | null;
  /** Keys only: the first characters, e.g. "sz_live_4f2a…". */
  keyPreview?: string;
};

/** GET /v1/mcp/connections */
export type McpConnections = { serverUrl: string; connections: McpConnection[] };

/** POST /v1/mcp/keys: `key` is shown once and never again. */
export type McpNewKey = { id: string; key: string; name: string; scopes: McpScope[]; createdAt: string | number };

export type McpActivityItem = {
  at: string | number;
  connectionId: string;
  connectionName: string;
  tool: string;
  summary: string;
  ok: boolean;
};

/* --------------------------------------------- tool results (structuredContent) */

export type BillDocument = { id: string; kind: 'bill'; bill: Bill };

/** create_bill / get_document / update_bill */
export type BillToolResult = {
  document: BillDocument;
  profile: BusinessProfile;
  totals: BillTotals;
  links: { studio: string };
};

export type McpPrintJob = {
  id: string;
  status: PrintJobStatus;
  copies: number;
  createdAt: string | number;
  updatedAt: string | number;
  /** Where the pages come from (e.g. `{ kind: 'bill', collection: 'bills', id }`). */
  source?: { kind: string; collection?: string | null; id?: string | null } | string | null;
  error?: string | null;
  title?: string;
};

/** print_document / get_print_job */
export type PrintJobToolResult = { job: McpPrintJob };

export type PrinterDevice = { deviceId: string; name: string; platform: string; online: boolean; lastSeenAt: string | number | null };

/** printer_status */
export type PrinterStatusResult = { devices: PrinterDevice[]; recentJobs?: McpPrintJob[] };

/** What update_bill's `patch` may hold. */
export type BillPatch = Partial<Pick<Bill, 'customer' | 'lines' | 'notes' | 'date' | 'type'>>;

export function isBillResult(value: unknown): value is BillToolResult {
  const v = value as Partial<BillToolResult> | null;
  return !!v && typeof v === 'object' && !!v.document && v.document.kind === 'bill' && !!v.document.bill && !!v.profile;
}

export function isJobResult(value: unknown): value is PrintJobToolResult {
  const v = value as Partial<PrintJobToolResult> | null;
  return !!v && typeof v === 'object' && !!v.job && typeof v.job.id === 'string';
}

export function isPrinterResult(value: unknown): value is PrinterStatusResult {
  const v = value as Partial<PrinterStatusResult> | null;
  return !!v && typeof v === 'object' && Array.isArray(v.devices);
}

/** "3 min ago" / "2 h ago" / a date, for last-used times. */
export function timeAgo(at: string | number | null | undefined, now = Date.now()): string {
  if (at === null || at === undefined || at === '') return 'Never';
  const t = typeof at === 'number' ? at : Date.parse(at);
  if (!Number.isFinite(t)) return 'Never';
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86_400) return `${Math.round(s / 3600)} h ago`;
  if (s < 7 * 86_400) return `${Math.round(s / 86_400)} d ago`;
  return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
