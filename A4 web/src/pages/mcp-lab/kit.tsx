/**
 * Shared mock engine and atoms for the MCP lab variants.
 *
 *   useMcpDemo()   scripted assistant chat (typing, tool calls, streaming, approval, print progress),
 *                  connected-AI state (status, permissions, key rotation) and the activity log, all linked:
 *                  approving a print or revoking a client writes to the log.
 *   A4Page         a real-looking A4 page at any width (invoice, bill, labels, worksheet, form).
 *   Mono, Switch, ToolIcon, SuggestIcon, useCopy, useStickToBottom: small helpers; variants style them.
 *
 * Nothing here touches the network. Class names use the .mk- prefix (styles in kit.css).
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  Activity as ActivityIcon,
  BookOpen,
  FileText,
  PenLine,
  Printer,
  Receipt,
  Search,
  Smartphone,
  Tags,
} from 'lucide-react';

import './kit.css';
import {
  ACTOR_MONO,
  CLIENTS,
  DOCS,
  FOUND_BILLS,
  INITIAL_ACTIVITY,
  INITIAL_CLIENT_STATE,
  INVOICE_ITEMS,
  PRINTERS,
  type Activity,
  type ActivityResult,
  type ActorId,
  type ClientId,
  type ClientInfo,
  type ClientStatus,
  type Doc,
  type McpSeed,
  type PermKey,
  type PrinterId,
  type Suggestion,
  type ToolName,
} from './shared';

/* ------------------------------------------------------------------ types */

export type ToolResult = { type: 'doc'; doc: Doc } | { type: 'docs'; docs: Doc[]; total: string } | { type: 'status' };

export type ApprovalState = 'pending' | 'editing' | 'approved' | 'cancelled';

export type ChatItem =
  | { kind: 'user'; id: string; text: string }
  | { kind: 'assistant'; id: string; text: string; shown: number }
  | { kind: 'tool'; id: string; tool: ToolName; status: 'running' | 'done'; running: string; title: string; result: ToolResult }
  | { kind: 'approval'; id: string; doc: Doc; copies: number; printer: PrinterId; state: ApprovalState }
  | { kind: 'print'; id: string; doc: Doc; copies: number; printer: PrinterId; stage: 0 | 1 | 2 | 3; page: number };

export type ClientView = ClientInfo & {
  status: ClientStatus;
  lastSeen: string;
  calls: number;
  perms: Record<PermKey, boolean>;
};

type Scenario = {
  tool: ToolName;
  running: string;
  title: string;
  result: ToolResult;
  reply: string;
  approval?: { copies: number; printer: PrinterId };
};

/* --------------------------------------------------------------- scenarios */

const BILLS_TOTAL = '₹25,610';

function scenarioFor(text: string): Scenario | null {
  const t = text.toLowerCase();
  const copies = Number(/(\d+)\s*cop/.exec(t)?.[1] ?? 1) || 1;
  if (/label/.test(t)) {
    return {
      tool: 'make_label_sheet',
      running: 'Laying out 24 labels…',
      title: 'Made a label sheet',
      result: { type: 'doc', doc: DOCS.labels },
      reply: "24 labels fit on one A4 sheet, 3 × 8, with names and PIN codes from today's orders.",
      approval: { copies, printer: 'lite' },
    };
  }
  if (/worksheet|kids|maths?|addition|class/.test(t)) {
    return {
      tool: 'make_worksheet',
      running: 'Writing 20 sums…',
      title: 'Made a worksheet',
      result: { type: 'doc', doc: DOCS.worksheet },
      reply: 'Two pages: 20 addition sums up to 20, big print for Class 1, and an answer key on page 2.',
      approval: { copies, printer: 'hd' },
    };
  }
  if (/rent|agreement|form|biodata|resume/.test(t)) {
    return {
      tool: 'fill_form',
      running: 'Filling the rent agreement…',
      title: 'Filled a rent agreement',
      result: { type: 'doc', doc: DOCS.form },
      reply: 'Rent agreement for flat 302 is filled in: 11 months at ₹18,000 a month, ₹36,000 deposit. Three pages.',
      approval: { copies, printer: 'hd' },
    };
  }
  if (/status|ready|battery|online|printer\??$/.test(t)) {
    return {
      tool: 'printer_status',
      running: 'Asking your phone…',
      title: 'Printer is ready',
      result: { type: 'status' },
      reply: "Yes. Your phone is online and the A4 HD is connected over Bluetooth with 78% battery and paper loaded.",
    };
  }
  if (/find|search|show|bills?\b/.test(t) && !/invoice|make|create/.test(t)) {
    return {
      tool: 'search_documents',
      running: 'Searching your bills…',
      title: 'Found 3 bills',
      result: { type: 'docs', docs: FOUND_BILLS, total: BILLS_TOTAL },
      reply: `Three bills for Sharma Traders this month, ${BILLS_TOTAL} in total. Want a GST invoice for them?`,
    };
  }
  if (/invoice|gst|bill for|receipt|quotation/.test(t)) {
    return {
      tool: 'create_document',
      running: 'Filling the GST invoice…',
      title: 'Created invoice INV-0042',
      result: { type: 'doc', doc: DOCS.invoice },
      reply: 'INV-0042 is ready: 3 items, ₹36,000 + 18% GST = ₹42,480. Check the page, then approve the print.',
      approval: { copies: /cop/.test(t) ? copies : 2, printer: 'hd' },
    };
  }
  return null;
}

const FALLBACK =
  'I can make bills, forms, labels and worksheets, find your saved pages, and print them on your Seznik printer through your phone. Try one of the suggestions.';

const LIVE_PROMPT = 'Yes. Make a GST invoice for Sharma Traders, 3 items, and print 2 copies';

function seedItems(seed: McpSeed): ChatItem[] {
  if (seed === 'empty') return [];
  const a1 = "24 labels fit on one A4 sheet, 3 × 8, with names and PIN codes from today's orders.";
  const a2 = `Three bills for Sharma Traders this month, ${BILLS_TOTAL} in total. Want a GST invoice for them?`;
  return [
    { kind: 'user', id: 's-u1', text: "Make shipping labels for today's 24 hamper orders" },
    { kind: 'tool', id: 's-t1', tool: 'make_label_sheet', status: 'done', running: '', title: 'Made a label sheet', result: { type: 'doc', doc: DOCS.labels } },
    { kind: 'assistant', id: 's-a1', text: a1, shown: a1.length },
    { kind: 'approval', id: 's-p1', doc: DOCS.labels, copies: 1, printer: 'lite', state: 'approved' },
    { kind: 'print', id: 's-r1', doc: DOCS.labels, copies: 1, printer: 'lite', stage: 3, page: 1 },
    { kind: 'user', id: 's-u2', text: "Find this month's bills for Sharma Traders" },
    { kind: 'tool', id: 's-t2', tool: 'search_documents', status: 'done', running: '', title: 'Found 3 bills', result: { type: 'docs', docs: FOUND_BILLS, total: BILLS_TOTAL } },
    { kind: 'assistant', id: 's-a2', text: a2, shown: a2.length },
  ];
}

function clock() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/* ------------------------------------------------------------------ engine */

export function useMcpDemo({ seed, reduced }: { seed: McpSeed; reduced: boolean }) {
  const [items, setItems] = useState<ChatItem[]>(() => seedItems(seed));
  const [thinking, setThinking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sheets, setSheets] = useState<Doc[]>(() => (seed === 'empty' ? [] : [DOCS.labels]));
  const [focus, setFocus] = useState<string | null>(() => (seed === 'empty' ? null : DOCS.labels.id));
  const [activity, setActivity] = useState<Activity[]>(INITIAL_ACTIVITY);
  const [clientState, setClientState] = useState(INITIAL_CLIENT_STATE);
  const [selected, setSelected] = useState<ClientId>('claude');
  const [keyTail, setKeyTail] = useState('7f3a');
  const [notice, setNotice] = useState<string | null>(null);

  const timers = useRef(new Set<number>());
  const seq = useRef(0);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  const later = useCallback((ms: number, fn: () => void) => {
    const t = window.setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  }, []);
  useEffect(() => {
    const set = timers.current;
    return () => {
      for (const t of set) window.clearTimeout(t);
      set.clear();
    };
  }, []);

  const nextId = (p: string) => `${p}${++seq.current}`;
  const patch = useCallback((id: string, fn: (it: ChatItem) => ChatItem) => {
    setItems((list) => list.map((it) => (it.id === id ? fn(it) : it)));
  }, []);

  const log = useCallback((actor: ActorId, action: string, detail: string, result: ActivityResult = 'ok') => {
    setActivity((list) => [{ id: `act${++seq.current}`, time: clock(), actor, action, detail, result }, ...list]);
  }, []);

  const flash = useCallback(
    (text: string) => {
      setNotice(text);
      later(2600, () => setNotice((n) => (n === text ? null : n)));
    },
    [later]
  );

  /** Reveals an assistant message a few characters at a time, then calls `done`. */
  const say = useCallback(
    (text: string, done?: () => void) => {
      const id = `a${++seq.current}`;
      if (reducedRef.current) {
        setItems((list) => [...list, { kind: 'assistant', id, text, shown: text.length }]);
        done?.();
        return;
      }
      setItems((list) => [...list, { kind: 'assistant', id, text, shown: 0 }]);
      const step = (n: number) => {
        const shown = Math.min(text.length, n);
        patch(id, (it) => (it.kind === 'assistant' ? { ...it, shown } : it));
        if (shown < text.length) later(22, () => step(n + 3));
        else done?.();
      };
      later(60, () => step(3));
    },
    [later, patch]
  );

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text || busy) return;
      setBusy(true);
      setItems((list) => [...list, { kind: 'user', id: `u${++seq.current}`, text }]);
      setThinking(true);
      const sc = scenarioFor(text);
      later(850, () => {
        setThinking(false);
        if (!sc) {
          say(FALLBACK, () => setBusy(false));
          return;
        }
        const toolId = `t${++seq.current}`;
        setItems((list) => [...list, { kind: 'tool', id: toolId, tool: sc.tool, status: 'running', running: sc.running, title: sc.title, result: sc.result }]);
        later(1500, () => {
          patch(toolId, (it) => (it.kind === 'tool' ? { ...it, status: 'done' } : it));
          const doc = sc.result.type === 'doc' ? sc.result.doc : null;
          log('assistant', sc.tool, doc ? `${doc.code} · ${doc.title}` : sc.title);
          if (doc) {
            setSheets((s) => [...s.filter((d) => d.id !== doc.id), doc]);
            setFocus(doc.id);
          }
          later(250, () =>
            say(sc.reply, () => {
              if (sc.approval && doc) {
                const ap = sc.approval;
                later(200, () => {
                  setItems((list) => [...list, { kind: 'approval', id: `p${++seq.current}`, doc, copies: ap.copies, printer: ap.printer, state: 'pending' }]);
                  setBusy(false);
                });
              } else setBusy(false);
            })
          );
        });
      });
    },
    [busy, later, log, patch, say]
  );

  // A conversation in progress plays its last turn live, so the typing, tool and approval states show.
  useEffect(() => {
    if (seed !== 'conversation') return;
    const t = window.setTimeout(() => send(LIVE_PROMPT), reduced ? 0 : 700);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const approve = useCallback(
    (id: string) => {
      const ap = items.find((it) => it.id === id);
      if (!ap || ap.kind !== 'approval' || ap.state === 'approved' || ap.state === 'cancelled') return;
      patch(id, (it) => (it.kind === 'approval' ? { ...it, state: 'approved' } : it));
      const pid = nextId('r');
      const total = ap.copies * ap.doc.pages;
      setBusy(true);
      setItems((list) => [...list, { kind: 'print', id: pid, doc: ap.doc, copies: ap.copies, printer: ap.printer, stage: 0, page: 0 }]);
      const stage = (s: 0 | 1 | 2 | 3, page: number) => patch(pid, (it) => (it.kind === 'print' ? { ...it, stage: s, page } : it));
      later(1000, () => stage(1, 0));
      later(2000, () => stage(2, 1));
      for (let p = 2; p <= total; p++) later(2000 + (p - 1) * 900, () => stage(2, p));
      later(2200 + total * 900, () => {
        stage(3, total);
        log('assistant', 'print_document', `${ap.doc.code} · ${ap.copies} ${ap.copies === 1 ? 'copy' : 'copies'} on ${PRINTERS[ap.printer]}`);
        say(`Done. ${ap.copies} ${ap.copies === 1 ? 'copy' : 'copies'} of ${ap.doc.code} printed on your ${PRINTERS[ap.printer]}.`, () => setBusy(false));
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, later, log, patch, say]
  );

  const cancel = useCallback(
    (id: string) => {
      const ap = items.find((it) => it.id === id);
      if (!ap || ap.kind !== 'approval') return;
      patch(id, (it) => (it.kind === 'approval' ? { ...it, state: 'cancelled' } : it));
      say(`Okay, not printing. ${ap.doc.code} is saved in your documents.`);
    },
    [items, patch, say]
  );

  const edit = useCallback((id: string) => patch(id, (it) => (it.kind === 'approval' ? { ...it, state: it.state === 'editing' ? 'pending' : 'editing' } : it)), [patch]);
  const setCopies = useCallback(
    (id: string, copies: number) => patch(id, (it) => (it.kind === 'approval' ? { ...it, copies: Math.max(1, Math.min(20, copies)) } : it)),
    [patch]
  );
  const setPrinter = useCallback((id: string, printer: PrinterId) => patch(id, (it) => (it.kind === 'approval' ? { ...it, printer } : it)), [patch]);

  /* -------- connect -------- */

  const clients: ClientView[] = CLIENTS.map((c) => ({ ...c, ...clientState[c.id] }));

  const togglePerm = useCallback(
    (id: ClientId, key: PermKey) => {
      setClientState((s) => ({ ...s, [id]: { ...s[id], perms: { ...s[id].perms, [key]: !s[id].perms[key] } } }));
    },
    []
  );

  const connect = useCallback(
    (id: ClientId) => {
      setClientState((s) => ({ ...s, [id]: { ...s[id], status: 'pending' } }));
      later(1600, () => {
        setClientState((s) => ({ ...s, [id]: { ...s[id], status: 'connected', lastSeen: 'Just now' } }));
        log(id, 'connect', 'Signed in with your Seznik account');
        flash(`${CLIENTS.find((c) => c.id === id)?.name} connected`);
      });
    },
    [flash, later, log]
  );

  const revoke = useCallback(
    (id: ClientId) => {
      setClientState((s) => ({ ...s, [id]: { ...s[id], status: 'off', lastSeen: 'Revoked' } }));
      log(id, 'revoke', 'Access removed by you', 'denied');
      flash(`${CLIENTS.find((c) => c.id === id)?.name} can no longer use your account`);
    },
    [flash, log]
  );

  const rotate = useCallback(() => {
    const tail = Math.random().toString(16).slice(2, 6);
    setKeyTail(tail);
    setClientState((s) => {
      const next = { ...s };
      for (const k of Object.keys(next) as ClientId[]) if (next[k].status === 'connected') next[k] = { ...next[k], status: 'reauth' };
      return next;
    });
    log('assistant', 'rotate_key', `New access key ••••${tail}`);
    flash('Key rotated. Connected AIs sign in again on next use.');
  }, [flash, log]);

  const focusDoc = sheets.find((d) => d.id === focus) ?? sheets[sheets.length - 1] ?? null;
  const pending = items.find((it): it is Extract<ChatItem, { kind: 'approval' }> => it.kind === 'approval' && (it.state === 'pending' || it.state === 'editing')) ?? null;

  return {
    chat: { items, thinking, busy, send, approve, cancel, edit, setCopies, setPrinter, pending },
    docs: { sheets, focusDoc, setFocus },
    connect: { clients, selected, setSelected, togglePerm, connect, revoke, rotate, key: `sz_live_••••${keyTail}` },
    activity,
    notice,
    flash,
  };
}

export type McpDemo = ReturnType<typeof useMcpDemo>;

/* ------------------------------------------------------------------ hooks */

export function useCopy(flash?: (t: string) => void) {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = useCallback(
    (text: string, key = text) => {
      navigator.clipboard?.writeText(text).catch(() => undefined);
      setCopied(key);
      flash?.('Copied');
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 1600);
    },
    [flash]
  );
  return { copied, copy };
}

/** Keeps a scroll box pinned to the bottom while new content arrives (unless the user scrolled up). */
export function useStickToBottom(ref: RefObject<HTMLElement | null>, dep: unknown) {
  const pinned = useRef(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [ref]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [ref, dep]);
}

/** Whether the viewport is at most `px` wide (variants that change structure, not just layout, on phones). */
export function useNarrow(px = 760) {
  const q = `(max-width: ${px}px)`;
  const [narrow, setNarrow] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setNarrow(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [q]);
  return narrow;
}

/* ------------------------------------------------------------------ atoms */

export function Mono({ actor, className = '', size }: { actor: ActorId; className?: string; size?: number }) {
  return (
    <span className={`mk-mono ${className}`} data-actor={actor} style={size ? { width: size, height: size, fontSize: size * 0.4 } : undefined} aria-hidden="true">
      {ACTOR_MONO[actor]}
    </span>
  );
}

export function Switch({ checked, onChange, label, className = '' }: { checked: boolean; onChange: () => void; label: string; className?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`mk-switch ${className}`} onClick={onChange}>
      <span />
    </button>
  );
}

const TOOL_ICONS: Record<ToolName, typeof FileText> = {
  create_document: Receipt,
  fill_form: PenLine,
  search_documents: Search,
  make_label_sheet: Tags,
  make_worksheet: BookOpen,
  print_document: Printer,
  printer_status: Smartphone,
};
export function ToolIcon({ tool, size = 16 }: { tool: ToolName; size?: number }) {
  const I = TOOL_ICONS[tool] ?? ActivityIcon;
  return <I size={size} aria-hidden="true" />;
}

const SUGGEST_ICONS: Record<Suggestion['icon'], typeof FileText> = {
  invoice: Receipt,
  search: Search,
  labels: Tags,
  worksheet: BookOpen,
  status: Smartphone,
  form: PenLine,
};
export function SuggestIcon({ icon, size = 16 }: { icon: Suggestion['icon']; size?: number }) {
  const I = SUGGEST_ICONS[icon];
  return <I size={size} aria-hidden="true" />;
}

export function StatusText({ status }: { status: ClientStatus }) {
  const label = status === 'connected' ? 'Connected' : status === 'pending' ? 'Waiting for sign-in…' : status === 'reauth' ? 'Sign in again' : 'Not connected';
  return <>{label}</>;
}

/* ---------------------------------------------------------------- A4 pages */

const LABEL_NAMES = [
  'Anita Rao', 'Vikram Shah', 'Meera Iyer', 'Karan Gill', 'Priya Nair', 'Arjun Das', 'Sana Khan', 'Rohit Jain',
  'Neha Bose', 'Imran Ali', 'Divya Menon', 'Aditya Rana', 'Pooja Sethi', 'Rahul Dev', 'Kavya Pillai', 'Manish Gupta',
  'Ishita Roy', 'Farhan Shaikh', 'Tanvi Kulkarni', 'Nikhil Joshi', 'Ritu Arora', 'Sameer Patel', 'Lata Reddy', 'Yash Mehta',
];
const CITIES = ['Pune 411001', 'Mumbai 400050', 'Delhi 110024', 'Jaipur 302001', 'Indore 452001', 'Nagpur 440010'];
const SUMS = ['7 + 5', '9 + 8', '6 + 6', '12 + 4', '3 + 9', '8 + 7', '11 + 6', '5 + 4', '14 + 3', '9 + 9', '2 + 15', '10 + 7', '6 + 8', '13 + 5', '4 + 7', '8 + 8', '16 + 2', '5 + 9', '7 + 7', '12 + 6'];

function PageBody({ doc }: { doc: Doc }) {
  switch (doc.kind) {
    case 'invoice':
    case 'bill':
      return (
        <div className="mk-pg mk-pg-inv">
          <div className="mk-pg-row">
            <div>
              <b className="mk-pg-h">{doc.kind === 'invoice' ? 'TAX INVOICE' : 'BILL'}</b>
              <div className="mk-pg-s">Seznik Demo Store · GSTIN 27AAACS1234F1Z5</div>
            </div>
            <div className="mk-pg-r">
              <b>{doc.code}</b>
              <div className="mk-pg-s">{doc.date}</div>
            </div>
          </div>
          <div className="mk-pg-to">
            <span className="mk-pg-s">Bill to</span>
            <b>Sharma Traders</b>
            <span className="mk-pg-s">14 Lajpat Nagar, New Delhi 110024</span>
          </div>
          <table className="mk-pg-t">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {INVOICE_ITEMS.map((it) => (
                <tr key={it.name}>
                  <td>{it.name}</td>
                  <td>{it.qty}</td>
                  <td>{it.rate}</td>
                  <td>{it.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mk-pg-sum">
            <span>Subtotal</span>
            <span>36,000</span>
            <span>CGST 9%</span>
            <span>3,240</span>
            <span>SGST 9%</span>
            <span>3,240</span>
          </div>
          <div className="mk-pg-total">
            <span>Total</span>
            <b>{doc.kind === 'invoice' ? '₹42,480' : doc.amount}</b>
          </div>
          <div className="mk-pg-foot">
            <span>Thank you for your business</span>
            <span className="mk-pg-sig">Authorised signatory</span>
          </div>
        </div>
      );
    case 'labels':
      return (
        <div className="mk-pg mk-pg-lbl">
          {LABEL_NAMES.map((n, i) => (
            <div key={n} className="mk-pg-label">
              <b>{n}</b>
              <span>Order #{2140 + i}</span>
              <span>{CITIES[i % CITIES.length]}</span>
            </div>
          ))}
        </div>
      );
    case 'worksheet':
      return (
        <div className="mk-pg mk-pg-ws">
          <b className="mk-pg-h">Addition up to 20</b>
          <div className="mk-pg-name">
            <span>Name ________________</span>
            <span>Date ________</span>
          </div>
          <div className="mk-pg-sums">
            {SUMS.map((s, i) => (
              <span key={i}>
                <i>{i + 1}.</i> {s} = <u />
              </span>
            ))}
          </div>
          <div className="mk-pg-star" aria-hidden="true">
            ★ Well done!
          </div>
        </div>
      );
    case 'form':
      return (
        <div className="mk-pg mk-pg-form">
          <b className="mk-pg-h mk-pg-c">RENT AGREEMENT</b>
          <p>
            This agreement is made on <b>19 December 2026</b> between <b>Mr. R. K. Verma</b> (Owner) and <b>Ms. Anjali Singh</b>{' '}
            (Tenant) for <b>Flat 302, Green Park Residency, Pune</b>.
          </p>
          {[92, 100, 86, 97, 74].map((w, i) => (
            <i key={i} className="mk-pg-line" style={{ width: `${w}%` }} />
          ))}
          <p>
            1. Rent: <b>₹18,000</b> per month, due by the 5th. 2. Deposit: <b>₹36,000</b>. 3. Term: <b>11 months</b>.
          </p>
          {[100, 94, 88, 60].map((w, i) => (
            <i key={i} className="mk-pg-line" style={{ width: `${w}%` }} />
          ))}
          <div className="mk-pg-foot">
            <span className="mk-pg-sig">Owner</span>
            <span className="mk-pg-sig">Tenant</span>
          </div>
        </div>
      );
  }
}

/**
 * An A4 sheet at any width. The page is laid out at 210 x 297 (1 unit = 1 mm) and scaled, so it looks the
 * same at 60 px and at 400 px. Paper is white in both themes.
 */
export function A4Page({ doc, width, className = '', children }: { doc: Doc; width: number; className?: string; children?: ReactNode }) {
  const s = width / 210;
  return (
    <div className={`mk-a4 ${className}`} style={{ width, height: Math.round(width * (297 / 210)) }} role="img" aria-label={`${doc.code}: ${doc.title}`}>
      <div className="mk-a4-in" style={{ transform: `scale(${s})` }}>
        <PageBody doc={doc} />
      </div>
      {children}
    </div>
  );
}
