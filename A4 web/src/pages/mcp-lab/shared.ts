/**
 * MCP + Assistant design lab: shared contract and mock data. Every variant is a default-exported React
 * component in `V<n>*.tsx` that takes `McpVariantProps`. Variants are pure mock-ups: no network. The real
 * MCP server (mcp.seznik.in) and the assistant backend are wired to the chosen design later.
 */

/** How the chat starts: a conversation in progress, or the empty state with prompt suggestions. */
export type McpSeed = 'conversation' | 'empty';

export type McpVariantProps = {
  dark: boolean;
  /** When true, play no motion (still show the final state). */
  reducedMotion: boolean;
  seed: McpSeed;
};

export type McpVariantMeta = { id: string; name: string; idea: string; phonePlan: string };

export const MCP_VARIANTS: McpVariantMeta[] = [
  {
    id: 'v1',
    name: 'Workspace',
    idea: 'Classic three panes: conversations and connected AIs on the left, the chat in the middle, a live A4 preview with Connect and Activity tabs on the right.',
    phonePlan: 'Bottom tab bar (Chat, Preview, Connect, Activity); preview is a full-screen sheet',
  },
  {
    id: 'v2',
    name: 'Desk',
    idea: 'A warm desk. Every document the AI makes lands as an A4 sheet on a stack; the print approval is a slip clipped to the top sheet; AIs are index cards, the log is a ruled ledger.',
    phonePlan: 'Chat first, the sheet stack as a swipeable deck, cards and ledger below',
  },
  {
    id: 'v3',
    name: 'Command',
    idea: 'Minimal single column with a command palette (Ctrl K). Tool calls are compact monospace rows that expand; Connect and Activity are quiet sections in the same column.',
    phonePlan: 'Same single column; the palette is a bottom sheet',
  },
  {
    id: 'v4',
    name: 'Receipt',
    idea: 'Thermal-paper aesthetic: the chat prints out as a receipt roll, tool calls are line items, approval is a sign-here box; AIs are pairing tickets and the log is a journal tape.',
    phonePlan: 'One receipt roll with tabs for Tickets and Journal; dot-matrix font as an asset',
  },
  {
    id: 'v5',
    name: 'Control Center',
    idea: 'Dashboard first: status tiles, AI clients with permissions, the activity timeline and quick actions. The assistant chat is a drawer (side on desktop, bottom sheet on phone).',
    phonePlan: 'Dashboard screen with a bottom-sheet chat (Reanimated gesture sheet)',
  },
];

/* --------------------------------------------------------------- documents */

export type DocKind = 'invoice' | 'bill' | 'labels' | 'worksheet' | 'form';

export type Doc = {
  id: string;
  kind: DocKind;
  /** Short name, e.g. "INV-0042". */
  code: string;
  title: string;
  subtitle: string;
  date: string;
  amount?: string;
  pages: number;
};

export const DOCS = {
  invoice: {
    id: 'inv42',
    kind: 'invoice',
    code: 'INV-0042',
    title: 'GST invoice · Sharma Traders',
    subtitle: '3 items · ₹36,000 + 18% GST',
    date: '19 Dec 2026',
    amount: '₹42,480',
    pages: 1,
  },
  labels: {
    id: 'lbl12',
    kind: 'labels',
    code: 'LBL-0012',
    title: 'Shipping labels · 24 hamper orders',
    subtitle: '3 × 8 on one A4 sheet',
    date: '19 Dec 2026',
    pages: 1,
  },
  worksheet: {
    id: 'ws07',
    kind: 'worksheet',
    code: 'WS-0007',
    title: 'Addition up to 20 · Class 1',
    subtitle: '20 sums with answer key',
    date: '19 Dec 2026',
    pages: 2,
  },
  form: {
    id: 'frm03',
    kind: 'form',
    code: 'AGR-0003',
    title: 'Rent agreement · Flat 302',
    subtitle: '11 months · ₹18,000 / month',
    date: '19 Dec 2026',
    pages: 3,
  },
} satisfies Record<string, Doc>;

export const FOUND_BILLS: Doc[] = [
  { id: 'b187', kind: 'bill', code: 'BL-0187', title: 'Sharma Traders', subtitle: '5 items', date: '2 Dec', amount: '₹8,260', pages: 1 },
  { id: 'b193', kind: 'bill', code: 'BL-0193', title: 'Sharma Traders', subtitle: '8 items', date: '9 Dec', amount: '₹12,040', pages: 1 },
  { id: 'b201', kind: 'bill', code: 'BL-0201', title: 'Sharma Traders', subtitle: '3 items', date: '15 Dec', amount: '₹5,310', pages: 1 },
];

export const INVOICE_ITEMS = [
  { name: 'Steel almirah, 2-door', qty: 1, rate: '14,500', amount: '14,500' },
  { name: 'Office chair, mesh', qty: 4, rate: '3,200', amount: '12,800' },
  { name: 'A4 copier paper (box)', qty: 6, rate: '1,450', amount: '8,700' },
];

/* ----------------------------------------------------------------- printer */

export type PrinterId = 'hd' | 'lite';
export const PRINTERS: Record<PrinterId, string> = { hd: 'A4 HD', lite: 'A4 Lite' };
export const PHONE_NAME = "Rishi's Pixel 8";

export const PRINTER_STATUS = {
  phone: PHONE_NAME,
  phoneOnline: true,
  printer: 'A4 HD',
  link: 'Bluetooth',
  battery: 78,
  paper: 'Loaded',
  queue: 0,
};

/** queued → received (phone has it) → printing → done */
export const PRINT_STAGES = ['Queued', 'Phone received', 'Printing', 'Done'] as const;

/* -------------------------------------------------------------- MCP tools */

export type ToolName =
  | 'create_document'
  | 'fill_form'
  | 'search_documents'
  | 'make_label_sheet'
  | 'make_worksheet'
  | 'print_document'
  | 'printer_status';

/* ------------------------------------------------------------------ clients */

export type ClientId = 'claude' | 'gemini' | 'cursor';
export type ActorId = ClientId | 'assistant';
export type ClientStatus = 'connected' | 'pending' | 'off' | 'reauth';

export type ClientInfo = {
  id: ClientId;
  name: string;
  /** Neutral letter badge, not the company's logo. */
  mono: string;
  where: string;
  /** Where the config goes. */
  file: string;
  steps: string[];
  snippet: string;
};

export const MCP_URL = 'https://mcp.seznik.in/mcp';

export const CLIENTS: ClientInfo[] = [
  {
    id: 'claude',
    name: 'Claude',
    mono: 'Cl',
    where: 'Claude desktop and web',
    file: 'Settings → Connectors',
    steps: ['Open Settings → Connectors', 'Add custom connector, paste the URL', 'Sign in with your Seznik account'],
    snippet: `{
  "mcpServers": {
    "seznik": {
      "command": "npx",
      "args": ["mcp-remote", "${MCP_URL}"]
    }
  }
}`,
  },
  {
    id: 'gemini',
    name: 'Gemini',
    mono: 'Ge',
    where: 'Gemini CLI',
    file: '~/.gemini/settings.json',
    steps: ['Open ~/.gemini/settings.json', 'Add the seznik server below', 'Run /mcp and sign in'],
    snippet: `{
  "mcpServers": {
    "seznik": { "httpUrl": "${MCP_URL}" }
  }
}`,
  },
  {
    id: 'cursor',
    name: 'Cursor',
    mono: 'Cu',
    where: 'Cursor editor',
    file: '.cursor/mcp.json',
    steps: ['Open Settings → MCP → Add server', 'Paste the config below', 'Sign in when Cursor asks'],
    snippet: `{
  "mcpServers": {
    "seznik": { "url": "${MCP_URL}" }
  }
}`,
  },
];

export const ACTOR_NAMES: Record<ActorId, string> = { claude: 'Claude', gemini: 'Gemini', cursor: 'Cursor', assistant: 'Seznik Assistant' };
export const ACTOR_MONO: Record<ActorId, string> = { claude: 'Cl', gemini: 'Ge', cursor: 'Cu', assistant: 'Sz' };

export type PermKey = 'read' | 'create' | 'print' | 'photos';
export const PERMS: { key: PermKey; label: string; hint: string }[] = [
  { key: 'read', label: 'Read documents', hint: 'Bills, forms and saved pages' },
  { key: 'create', label: 'Create documents', hint: 'Make and fill new pages' },
  { key: 'print', label: 'Print', hint: 'Always asks on your phone first' },
  { key: 'photos', label: 'Access photos', hint: 'Scans and gallery images' },
];

export const INITIAL_CLIENT_STATE: Record<ClientId, { status: ClientStatus; lastSeen: string; calls: number; perms: Record<PermKey, boolean> }> = {
  claude: { status: 'connected', lastSeen: '2 min ago', calls: 11, perms: { read: true, create: true, print: true, photos: false } },
  gemini: { status: 'connected', lastSeen: '1 h ago', calls: 4, perms: { read: true, create: true, print: false, photos: false } },
  cursor: { status: 'off', lastSeen: 'Never', calls: 0, perms: { read: true, create: false, print: false, photos: false } },
};

/* ----------------------------------------------------------------- activity */

export type ActivityResult = 'ok' | 'denied' | 'error';
export type Activity = { id: string; time: string; actor: ActorId; action: string; detail: string; result: ActivityResult };

export const INITIAL_ACTIVITY: Activity[] = [
  { id: 'a1', time: '10:42', actor: 'claude', action: 'print_document', detail: 'INV-0041 · 1 copy on A4 HD', result: 'ok' },
  { id: 'a2', time: '10:40', actor: 'claude', action: 'create_document', detail: 'GST invoice INV-0041 for Mehta Stores', result: 'ok' },
  { id: 'a3', time: '10:31', actor: 'gemini', action: 'search_documents', detail: '"rent agreement" · 2 found', result: 'ok' },
  { id: 'a4', time: '09:58', actor: 'gemini', action: 'make_worksheet', detail: 'Subtraction · Class 2', result: 'ok' },
  { id: 'a5', time: '09:12', actor: 'cursor', action: 'read_photos', detail: 'No permission for photos', result: 'denied' },
  { id: 'a6', time: 'Yday', actor: 'claude', action: 'printer_status', detail: 'A4 HD online · 81% battery', result: 'ok' },
];

/* ------------------------------------------------------------- suggestions */

export type Suggestion = { id: string; label: string; prompt: string; icon: 'invoice' | 'search' | 'labels' | 'worksheet' | 'status' | 'form' };

export const SUGGESTIONS: Suggestion[] = [
  { id: 's1', label: 'GST invoice', prompt: 'Make a GST invoice for Sharma Traders, 3 items, and print 2 copies', icon: 'invoice' },
  { id: 's2', label: 'Find bills', prompt: "Find this month's bills for Sharma Traders", icon: 'search' },
  { id: 's3', label: 'Shipping labels', prompt: "Make shipping labels for today's 24 hamper orders", icon: 'labels' },
  { id: 's4', label: 'Kids worksheet', prompt: 'Addition worksheet up to 20 for Class 1', icon: 'worksheet' },
  { id: 's5', label: 'Rent agreement', prompt: 'Fill a rent agreement for flat 302, ₹18,000 a month', icon: 'form' },
  { id: 's6', label: 'Printer status', prompt: 'Is my printer ready?', icon: 'status' },
];

export const CONVERSATIONS = [
  { id: 'c1', title: 'Sharma Traders invoice', when: 'Now', live: true },
  { id: 'c2', title: 'Hamper labels', when: '10:38' },
  { id: 'c3', title: 'Class 1 maths sheets', when: 'Yesterday' },
  { id: 'c4', title: 'Rent agreement, flat 302', when: 'Mon' },
  { id: 'c5', title: 'Diwali price list', when: '2 Nov' },
];
