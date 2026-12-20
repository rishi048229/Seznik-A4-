/**
 * Neutral, generic host app frames (NOT replicas of any real product) and the host-side primitives every
 * variation uses: user and assistant messages, the host's "Used Seznik · tool" row, the host's own
 * permission prompt, the box an interactive app (MCP App) renders in, and a tiny markdown renderer that
 * draws rich text in chat apps and plain text in the terminal. Class prefix .ic-
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Files,
  GitBranch,
  LoaderCircle,
  Menu,
  MessageSquare,
  PanelLeft,
  Paperclip,
  Plug,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  SquarePen,
  X,
} from 'lucide-react';

import './host.css';
import { useNarrow, useStickToBottom } from '../kit';
import type { Block } from './model';

export type HostKind = 'desktop' | 'phone' | 'terminal' | 'editor';

const HostCtx = createContext<{ kind: HostKind; reduced: boolean }>({ kind: 'desktop', reduced: false });
export const useHost = () => useContext(HostCtx);

/* ------------------------------------------------------------------ hooks */

/**
 * A scripted timeline. plan[i] says how step i becomes step i+1: a delay in ms, 'gate' (waits for a click;
 * in demo mode it answers itself after a pause) or 'child' (a child calls advance(i) when it is done, for
 * example when streamed text finishes). advance(i) only moves on from step i, so double calls are harmless.
 */
export type Beat = number | 'gate' | 'child';
export function useStepper(plan: Beat[], { reduced, demo, gateMs = 2600 }: { reduced: boolean; demo: boolean; gateMs?: number }) {
  const [step, setStep] = useState(0);
  const planRef = useRef(plan);
  planRef.current = plan;
  useEffect(() => {
    const b = planRef.current[step];
    if (b === undefined) return;
    let ms: number | null = null;
    if (typeof b === 'number') ms = reduced ? 0 : b;
    else if (b === 'gate' && demo) ms = reduced ? 0 : gateMs;
    if (ms === null) return;
    const t = window.setTimeout(() => setStep((s) => (s === step ? s + 1 : s)), ms);
    return () => window.clearTimeout(t);
  }, [step, reduced, demo, gateMs]);
  const advance = useCallback((from: number) => setStep((s) => (s === from ? s + 1 : s)), []);
  const jump = useCallback((to: number) => setStep(to), []);
  return { step, advance, jump, at: (k: number) => step >= k };
}

/** Runs `fn` once after `ms` while `when` is true (0 ms when reduced). */
export function useAfter(when: boolean, ms: number, fn: () => void, reduced = false) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!when) return;
    const t = window.setTimeout(() => ref.current(), reduced ? 0 : ms);
    return () => window.clearTimeout(t);
  }, [when, ms, reduced]);
}

/* -------------------------------------------------------------- the frame */

type FrameProps = {
  kind: HostKind;
  reduced: boolean;
  title: string;
  children: ReactNode;
  /** Anything that changes when the thread grows, so it stays scrolled to the bottom. */
  scrollKey?: unknown;
  /** Covers the whole host window (dialogs, fullscreen apps). */
  overlay?: ReactNode;
  /** A right-side panel next to the chat (desktop only). */
  panel?: ReactNode;
  /** The Seznik connector chip in the composer. */
  connector?: 'on' | 'off';
  draft?: string;
};

export function HostFrame(p: FrameProps) {
  const narrow = useNarrow(760);
  const body = (() => {
    switch (p.kind) {
      case 'terminal':
        return <Terminal {...p} />;
      case 'editor':
        return <Editor {...p} />;
      case 'phone':
        return <Phone {...p} />;
      default:
        return <Desktop {...p} />;
    }
  })();
  return (
    <HostCtx.Provider value={{ kind: p.kind, reduced: p.reduced }}>
      {p.kind === 'phone' && !narrow ? (
        <div className="ic-device-stage">
          <div className="ic-device">{body}</div>
        </div>
      ) : (
        body
      )}
    </HostCtx.Provider>
  );
}

function Thread({ children, scrollKey, className = '' }: { children: ReactNode; scrollKey?: unknown; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useStickToBottom(ref, scrollKey);
  return (
    <div className={`ic-scroll ${className}`} ref={ref}>
      <div className="ic-thread">{children}</div>
    </div>
  );
}

function Composer({ connector = 'on', draft = '' }: { connector?: 'on' | 'off'; draft?: string }) {
  return (
    <div className="ic-compose">
      <div className="ic-compose-box">
        <span className={draft ? 'ic-compose-text' : 'ic-compose-ph'}>{draft || 'Reply…'}</span>
        <div className="ic-compose-row">
          <button className="ic-hbtn" aria-label="Attach" tabIndex={-1}>
            <Plus size={16} />
          </button>
          <span className="ic-chip" data-on={connector === 'on'}>
            <Plug size={13} /> Seznik {connector === 'on' ? '· 7 tools' : '· off'}
          </span>
          <span className="ic-grow" />
          <span className="ic-model">
            Model <ChevronDown size={13} />
          </span>
          <button className="ic-send" aria-label="Send" tabIndex={-1}>
            <ArrowUp size={16} />
          </button>
        </div>
      </div>
      <p className="ic-compose-note">Generic host app mock-up · not a real product</p>
    </div>
  );
}

const RECENTS = ['Sharma Traders invoice', 'Diwali stock list', 'Reply to landlord', 'Trip plan, Goa', 'GST rate for chairs'];

function Desktop({ title, children, scrollKey, overlay, panel, connector, draft }: FrameProps) {
  return (
    <div className="ic-host ic-desk" data-panel={!!panel}>
      <aside className="ic-side">
        <div className="ic-side-top">
          <span className="ic-hostmark" aria-hidden="true">
            AI
          </span>
          <b>AI Chat</b>
          <PanelLeft size={16} className="ic-dimicon" />
        </div>
        <button className="ic-side-new" tabIndex={-1}>
          <SquarePen size={15} /> New chat
        </button>
        <div className="ic-side-search">
          <Search size={14} /> Search chats
        </div>
        <div className="ic-side-h">Recent</div>
        <ul className="ic-side-list">
          {RECENTS.map((r, i) => (
            <li key={r} aria-current={i === 0 ? 'true' : undefined}>
              {r}
            </li>
          ))}
        </ul>
        <div className="ic-side-user">
          <span className="ic-ava">Y</span>
          <span>You</span>
          <Settings size={15} className="ic-dimicon" />
        </div>
      </aside>
      <main className="ic-main">
        <header className="ic-main-h">
          <b>{title}</b>
          <span className="ic-model">
            Model: Default <ChevronDown size={13} />
          </span>
        </header>
        <Thread scrollKey={scrollKey}>{children}</Thread>
        <Composer connector={connector} draft={draft} />
      </main>
      {panel}
      {overlay}
    </div>
  );
}

function Phone({ title, children, scrollKey, overlay, connector, draft }: FrameProps) {
  return (
    <div className="ic-host ic-phone">
      <div className="ic-phone-status" aria-hidden="true">
        <span>9:41</span>
        <span>5G ▮▮▮ 82%</span>
      </div>
      <header className="ic-phone-h">
        <Menu size={20} />
        <div>
          <b>{title}</b>
          <span>AI Chat</span>
        </div>
        <SquarePen size={19} />
      </header>
      <Thread scrollKey={scrollKey} className="ic-scroll-phone">
        {children}
      </Thread>
      <div className="ic-phone-compose">
        <Composer connector={connector} draft={draft} />
      </div>
      {overlay}
    </div>
  );
}

function Terminal({ children, scrollKey, overlay }: FrameProps) {
  return (
    <div className="ic-host ic-term">
      <div className="ic-term-bar">
        <span className="ic-term-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>ai-cli — ~/shop</span>
      </div>
      <Thread scrollKey={scrollKey} className="ic-term-scroll">
        <pre className="ic-term-banner">
          {`AI CLI 2.4  ·  model: default  ·  cwd: ~/shop
MCP servers: seznik (connected, 7 tools)
Type a request, or /help.`}
        </pre>
        {children}
      </Thread>
      <div className="ic-term-prompt">
        <span>&gt;</span> <i className="ic-term-cursor" />
        <em>Terminal AI mock-up · not a real product</em>
      </div>
      {overlay}
    </div>
  );
}

const CODE = [
  ['k', 'import', ' { readCsv } ', 'k', 'from', " './csv';"],
  [],
  ['c', '// Monthly export of dispatched hamper orders'],
  ['k', 'export async function', ' exportOrders(month: ', 't', 'string', ') {'],
  ['', '  const rows = ', 'k', 'await', " readCsv(`orders-${month}.csv`);"],
  ['', '  return rows.filter((r) => r.status === ', 's', "'dispatched'", ');'],
  ['', '}'],
  [],
  ['k', 'export function', ' toLabel(r: ', 't', 'Order', ') {'],
  ['', '  return { name: r.name, order: r.id, pin: r.pin };'],
  ['', '}'],
];

function CodeLine({ parts }: { parts: string[] }) {
  const out: ReactNode[] = [];
  let i = 0;
  while (i < parts.length) {
    const kind = parts[i];
    if (kind === 'k' || kind === 't' || kind === 's' || kind === 'c') {
      out.push(
        <span key={i} className={`ic-code-${kind}`}>
          {parts[i + 1]}
        </span>
      );
      i += 2;
    } else {
      out.push(<span key={i}>{kind}</span>);
      i += 1;
    }
  }
  return <>{out}</>;
}

function Editor({ children, scrollKey, overlay, connector, draft }: FrameProps) {
  return (
    <div className="ic-host ic-ed">
      <nav className="ic-ed-bar" aria-hidden="true">
        <Files size={19} />
        <Search size={19} />
        <GitBranch size={19} />
        <MessageSquare size={19} data-on="true" />
      </nav>
      <aside className="ic-ed-files" aria-hidden="true">
        <div className="ic-ed-h">Explorer</div>
        <ul>
          <li>▾ shop-tools</li>
          <li className="ic-ed-in">▸ data</li>
          <li className="ic-ed-in">▾ src</li>
          <li className="ic-ed-in2">csv.ts</li>
          <li className="ic-ed-in2" aria-current="true">
            orders.ts
          </li>
          <li className="ic-ed-in2">labels.ts</li>
          <li className="ic-ed-in">package.json</li>
          <li className="ic-ed-in">.mcp.json</li>
        </ul>
      </aside>
      <section className="ic-ed-code" aria-hidden="true">
        <div className="ic-ed-tabs">
          <span data-on="true">orders.ts</span>
          <span>labels.ts</span>
        </div>
        <pre>
          {CODE.map((l, i) => (
            <div key={i}>
              <i>{i + 1}</i>
              <CodeLine parts={l} />
            </div>
          ))}
        </pre>
      </section>
      <aside className="ic-ed-ai">
        <div className="ic-ed-ai-h">
          <b>AI ASSISTANT</b>
          <span className="ic-model">
            Agent <ChevronDown size={13} />
          </span>
        </div>
        <Thread scrollKey={scrollKey} className="ic-ed-scroll">
          {children}
        </Thread>
        <Composer connector={connector} draft={draft} />
      </aside>
      {overlay}
    </div>
  );
}

/* ------------------------------------------------------------- primitives */

export function UserMsg({ children }: { children: ReactNode }) {
  const { kind } = useHost();
  if (kind === 'terminal') {
    return (
      <motion.div className="ic-t-user" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <span>&gt;</span> {children}
      </motion.div>
    );
  }
  return (
    <motion.div className="ic-user" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <p>{children}</p>
    </motion.div>
  );
}

export function AiMsg({ children }: { children: ReactNode }) {
  const { kind } = useHost();
  if (kind === 'terminal') return <div className="ic-t-ai">{children}</div>;
  return (
    <div className="ic-ai">
      <span className="ic-ai-ava" aria-hidden="true">
        AI
      </span>
      <div className="ic-ai-body">{children}</div>
    </div>
  );
}

export function Thinking({ label = 'Thinking' }: { label?: string }) {
  const { kind } = useHost();
  if (kind === 'terminal') {
    return (
      <div className="ic-t-dim">
        <span className="ic-t-spin" aria-hidden="true" /> {label}…
      </div>
    );
  }
  return (
    <div className="ic-thinking" aria-label={label}>
      <i />
      <i />
      <i />
    </div>
  );
}

function compactArgs(args: Record<string, unknown>) {
  return Object.entries(args)
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
    .join(', ');
}

/** The host's own row for one tool call. Collapsible; shows the request and what Seznik returned. */
export function ToolCall({ name, status, args, raw, open: openInit = false }: { name: string; status: 'running' | 'done' | 'denied'; args: Record<string, unknown>; raw: string; open?: boolean }) {
  const { kind } = useHost();
  const [open, setOpen] = useState(openInit);
  if (kind === 'terminal') {
    return (
      <motion.div className="ic-t-tool" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div>
          <span className="ic-t-acc">▸ tool</span> <b>seznik.{name}</b> <span className="ic-t-dim">({compactArgs(args)})</span>
        </div>
        <div className="ic-t-res">
          {status === 'running' ? (
            <span className="ic-t-dim">
              <span className="ic-t-spin" aria-hidden="true" /> running…
            </span>
          ) : status === 'denied' ? (
            <span className="ic-t-err">✕ not allowed by you</span>
          ) : (
            <span className="ic-t-ok">✓ returned {raw.split('\n').length} lines</span>
          )}
        </div>
      </motion.div>
    );
  }
  const label = status === 'running' ? `Using Seznik · ${name}` : status === 'denied' ? `Seznik · ${name} was not allowed` : `Used Seznik · ${name}`;
  return (
    <motion.div className="ic-tool" data-status={status} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
      <button className="ic-tool-h" onClick={() => setOpen((v) => !v)} aria-expanded={open} disabled={status === 'running'}>
        <span className="ic-tool-i">{status === 'running' ? <LoaderCircle size={14} className="ic-spin" /> : status === 'denied' ? <X size={14} /> : <Plug size={14} />}</span>
        <span className="ic-tool-l">{label}</span>
        {status !== 'running' && (open ? <ChevronDown size={15} /> : <ChevronRight size={15} />)}
      </button>
      <AnimatePresence initial={false}>
        {open && status !== 'running' && (
          <motion.div className="ic-tool-body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            <div className="ic-tool-sec">Request</div>
            <pre>{JSON.stringify(args, null, 2)}</pre>
            <div className="ic-tool-sec">Response</div>
            <pre>{status === 'denied' ? 'Not run: you denied permission.' : raw}</pre>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export type PermAnswer = 'once' | 'always' | 'deny';

/** The host's own "Allow tool?" prompt. Generic wording; every host draws its own version of this. */
export function HostPermission({ tool, answer, onAnswer, detail }: { tool: string; answer: PermAnswer | null; onAnswer: (a: PermAnswer) => void; detail?: string }) {
  const { kind } = useHost();
  const [sel, setSel] = useState(0);
  const opts: [PermAnswer, string][] = [
    ['once', 'Allow once'],
    ['always', 'Always allow'],
    ['deny', 'Deny'],
  ];
  useEffect(() => {
    if (kind !== 'terminal' || answer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === '2' || e.key === '3') onAnswer(opts[Number(e.key) - 1][0]);
      else if (e.key === 'ArrowDown') setSel((s) => Math.min(2, s + 1));
      else if (e.key === 'ArrowUp') setSel((s) => Math.max(0, s - 1));
      else if (e.key === 'Enter') onAnswer(opts[sel][0]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, answer, sel, onAnswer]);

  if (kind === 'terminal') {
    if (answer) {
      return <div className={answer === 'deny' ? 'ic-t-err' : 'ic-t-ok'}>{answer === 'deny' ? `  ✕ You denied seznik.${tool}` : `  ✓ Allowed seznik.${tool} (${answer === 'once' ? 'once' : 'always'})`}</div>;
    }
    return (
      <motion.div className="ic-t-perm" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div>
          <b>Allow Seznik to use {tool}?</b>
        </div>
        {detail && <div className="ic-t-dim">{detail}</div>}
        {opts.map(([a, l], i) => (
          <button key={a} className="ic-t-opt" data-sel={sel === i} onMouseEnter={() => setSel(i)} onClick={() => onAnswer(a)}>
            {sel === i ? '❯' : ' '} {i + 1}. {l}
          </button>
        ))}
      </motion.div>
    );
  }
  if (answer) {
    return (
      <div className="ic-perm-done" data-a={answer}>
        {answer === 'deny' ? <X size={14} /> : <Check size={14} />}
        {answer === 'deny' ? `You denied Seznik · ${tool}` : `You allowed Seznik · ${tool}${answer === 'always' ? ' (always)' : ' (once)'}`}
      </div>
    );
  }
  return (
    <motion.div className="ic-perm" role="alertdialog" aria-label={`Allow Seznik to use ${tool}?`} initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}>
      <div className="ic-perm-h">
        <ShieldAlert size={18} />
        <div>
          <b>Allow Seznik to use {tool}?</b>
          <span>{detail ?? 'This is the AI app asking. Seznik will still ask you before anything prints.'}</span>
        </div>
      </div>
      <div className="ic-perm-a">
        <button className="ic-pbtn ic-pbtn-strong" onClick={() => onAnswer('once')}>
          Allow once
        </button>
        <button className="ic-pbtn" onClick={() => onAnswer('always')}>
          Always allow
        </button>
        <button className="ic-pbtn ic-pbtn-ghost" onClick={() => onAnswer('deny')}>
          Deny
        </button>
      </div>
    </motion.div>
  );
}

/** The box a host draws around an interactive app (MCP App) result. */
export function AppEmbed({ children, label = 'Seznik', onOpen }: { children: ReactNode; label?: string; onOpen?: () => void }) {
  return (
    <motion.div className="ic-app" initial={{ opacity: 0, y: 10, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
      <div className="ic-app-h">
        <span>
          <Plug size={12} /> {label} · interactive
        </span>
        {onOpen && (
          <button onClick={onOpen} className="ic-app-open">
            Open ⤢
          </button>
        )}
      </div>
      <div className="ic-app-body">{children}</div>
    </motion.div>
  );
}

/* --------------------------------------------------------------- markdown */

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(<b key={i++}>{m[1]}</b>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Cuts **bold** text to `n` visible characters without breaking the markers. */
function cut(text: string, n: number) {
  let shown = 0;
  let out = '';
  let bold = false;
  for (let i = 0; i < text.length && shown < n; i++) {
    if (text.startsWith('**', i)) {
      out += '**';
      bold = !bold;
      i++;
      continue;
    }
    out += text[i];
    shown++;
  }
  return bold ? `${out}**` : out;
}
const plainLen = (t: string) => t.replace(/\*\*/g, '').length;

function pad(s: string, w: number, right: boolean) {
  return right ? s.padStart(w) : s.padEnd(w);
}

function TermTable({ head, rows, right = [] }: { head: string[]; rows: string[][]; right?: number[] }) {
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (l: string, m: string, r: string) => l + w.map((n) => '─'.repeat(n + 2)).join(m) + r;
  const row = (cells: string[]) => '│' + cells.map((c, i) => ` ${pad(c, w[i], right.includes(i))} `).join('│') + '│';
  return <pre className="ic-t-pre">{[line('┌', '┬', '┐'), row(head), line('├', '┼', '┤'), ...rows.map(row), line('└', '┴', '┘')].join('\n')}</pre>;
}

function BlockView({ b, text }: { b: Block; text?: string }) {
  const { kind } = useHost();
  const term = kind === 'terminal';
  switch (b.t) {
    case 'p':
      return <p className="ic-md-p">{inline(text ?? b.text)}</p>;
    case 'h':
      return term ? <p className="ic-t-h">{text ?? b.text}</p> : <h4 className="ic-md-h">{text ?? b.text}</h4>;
    case 'table':
      if (term) return <TermTable head={b.head} rows={b.rows} right={b.right} />;
      return (
        <div className="ic-md-tablewrap">
          <table className="ic-md-table">
            <thead>
              <tr>
                {b.head.map((h, i) => (
                  <th key={h} data-r={b.right?.includes(i)}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r) => (
                <tr key={r[0]}>
                  {r.map((c, i) => (
                    <td key={i} data-r={b.right?.includes(i)}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'kv': {
      if (term) {
        const w = Math.max(...b.rows.map(([k]) => k.length));
        return (
          <pre className="ic-t-pre">
            {b.rows.map(([k, v], i) => (
              <span key={k}>
                {i === b.rows.length - 1 && b.strongLast ? (
                  <b>
                    {'  '}
                    {k.padEnd(w + 2)}
                    {v.padStart(9)}
                  </b>
                ) : (
                  <>
                    {'  '}
                    {k.padEnd(w + 2)}
                    {v.padStart(9)}
                  </>
                )}
                {'\n'}
              </span>
            ))}
          </pre>
        );
      }
      return (
        <dl className="ic-md-kv">
          {b.rows.map(([k, v], i) => (
            <div key={k} data-strong={b.strongLast && i === b.rows.length - 1}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      );
    }
    case 'links':
      if (term) {
        return (
          <div className="ic-t-links">
            {b.links.map((l) => (
              <div key={l.href}>
                {l.label}: <u>{l.href}</u>
              </div>
            ))}
          </div>
        );
      }
      return (
        <p className="ic-md-links">
          {b.links.map((l) => (
            <a key={l.href} href={l.href} onClick={(e) => e.preventDefault()} title={l.href}>
              {l.label} ↗
            </a>
          ))}
        </p>
      );
    case 'list':
      return (
        <ul className="ic-md-list">
          {b.items.map((it) => (
            <li key={it}>{inline(it)}</li>
          ))}
        </ul>
      );
  }
}

/**
 * Renders blocks one after another: paragraphs and headings stream in a few characters at a time, tables
 * and lists fade in. Calls onDone once at the end (immediately when reduced).
 */
export function Md({ blocks, onDone, stream = true }: { blocks: Block[]; onDone?: () => void; stream?: boolean }) {
  const { reduced } = useHost();
  const instant = reduced || !stream;
  const [bi, setBi] = useState(instant ? blocks.length : 0);
  const [ci, setCi] = useState(0);
  const done = useRef(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (bi >= blocks.length) {
      if (!done.current) {
        done.current = true;
        doneRef.current?.();
      }
      return;
    }
    const b = blocks[bi];
    if (b.t === 'p' || b.t === 'h') {
      const len = plainLen(b.text);
      if (ci < len) {
        const t = window.setTimeout(() => setCi((c) => Math.min(len, c + 3)), 16);
        return () => window.clearTimeout(t);
      }
      const t = window.setTimeout(() => {
        setBi((x) => x + 1);
        setCi(0);
      }, 90);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setBi((x) => x + 1), 260);
    return () => window.clearTimeout(t);
  }, [bi, ci, blocks]);

  const visible = blocks.slice(0, Math.min(blocks.length, bi + 1));
  return (
    <div className="ic-md">
      {visible.map((b, i) => {
        const current = i === bi && bi < blocks.length;
        const text = current && (b.t === 'p' || b.t === 'h') ? cut(b.text, ci) : undefined;
        return (
          <motion.div key={i} initial={current && b.t !== 'p' && b.t !== 'h' ? { opacity: 0, y: 4 } : false} animate={{ opacity: 1, y: 0 }}>
            <BlockView b={b} text={text} />
          </motion.div>
        );
      })}
    </div>
  );
}

/** Plain streamed sentence (assistant small talk between tool calls). */
export function Say({ text, onDone }: { text: string; onDone?: () => void }) {
  return <Md blocks={[{ t: 'p', text }]} onDone={onDone} />;
}
