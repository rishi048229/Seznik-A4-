/**
 * Design lab 2: how the Seznik MCP looks INSIDE other AI apps (desktop/web chat apps, phone chat apps,
 * terminal AIs, code editor AI panels). Five variations, shown inside neutral generic host frames.
 *
 *   /dev/mcp-lab/in-chat          gallery: rendering levels, support notes, one card per variation
 *   /dev/mcp-lab/in-chat/:id      one variation full screen (ic1 ... ic5) with a small floating toolbar
 *   ?embed=1                      bare variation, driven by postMessage; this is what the gallery frames load
 *   ?frame=desktop|phone|terminal|editor|panel   which host frame (phones always get the phone frame)
 *   ?dark=1 ?demo=1 ?step=n       dark theme / prompts answer themselves / variation 5 start step
 *
 * Reachable only in the dev server, or in a built site with ?lab=1. Mock data only; no network.
 */
import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ErrorInfo,
  type LazyExoticComponent,
  type ReactNode,
} from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';

import '../lab.css';
import './inchat-lab.css';
import { useNarrow } from '../kit';
import { FRAME_LABEL, IC_VARIANTS, metaOf, type FrameKind, type IcMeta, type IcVariantProps } from './model';

function labEnabled() {
  return import.meta.env.DEV || new URLSearchParams(window.location.search).get('lab') === '1';
}

type VariantComponent = ComponentType<IcVariantProps>;
const FILES = import.meta.glob<{ default: VariantComponent }>('./IC[1-9]*.tsx');
const LOADERS: Record<string, () => Promise<{ default: VariantComponent }>> = {};
for (const [path, load] of Object.entries(FILES)) {
  const m = /\/IC(\d+)/.exec(path);
  if (m) LOADERS[`ic${m[1]}`] = load;
}
const LAZY: Record<string, LazyExoticComponent<VariantComponent>> = {};
for (const [id, load] of Object.entries(LOADERS)) LAZY[id] = lazy(load);

const FRAME_SHORT: Record<FrameKind, string> = { desktop: 'Desktop', phone: 'Phone', terminal: 'Terminal', editor: 'Editor', panel: 'Side panel' };
const isFrame = (f: string | null): f is FrameKind => !!f && f in FRAME_LABEL;

/* ------------------------------------------------------------------ picks */

const CHOICE_KEY = 'seznik.mcpInChat.choice';
function readPicks(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CHOICE_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
function usePicks() {
  const [picks, setPicks] = useState<string[]>(readPicks);
  const toggle = useCallback((id: string) => {
    setPicks((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].sort();
      try {
        localStorage.setItem(CHOICE_KEY, JSON.stringify(next));
      } catch {
        /* private mode */
      }
      return next;
    });
  }, []);
  const clear = useCallback(() => {
    try {
      localStorage.removeItem(CHOICE_KEY);
    } catch {
      /* private mode */
    }
    setPicks([]);
  }, []);
  return { picks, toggle, clear };
}

/* ------------------------------------------------------------------ stage */

class Boundary extends Component<{ children: ReactNode; label: string }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(`[mcp-in-chat] ${this.props.label} crashed`, error, info.componentStack);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="lab-notready" role="alert">
          <b>{this.props.label} crashed</b>
          <span>{this.state.error}</span>
        </div>
      );
    }
    return this.props.children;
  }
}

type StageProps = { id: string; frame: FrameKind; dark: boolean; reduced: boolean; demo: boolean; chrome: boolean; step?: number };

function Stage({ id, frame, ...rest }: StageProps) {
  const narrow = useNarrow(760);
  const Variant = LAZY[id];
  if (!Variant) {
    return (
      <div className="lab-notready">
        <b>Not ready yet</b>
        <span>{`${id.toUpperCase()} has not been built.`}</span>
      </div>
    );
  }
  return (
    <div className="lab-stage" data-variant={id}>
      <Boundary label={metaOf(id)?.name ?? id}>
        <Suspense fallback={<div className="lab-loading">Loading…</div>}>
          <Variant frame={narrow ? 'phone' : frame} {...rest} />
        </Suspense>
      </Boundary>
    </div>
  );
}

function useThemeAttr(dark: boolean) {
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);
}

type LabMessage = { type: 'ic:set'; dark?: boolean; reduced?: boolean } | { type: 'ic:replay' };

function Embed({ id }: { id: string }) {
  const [params] = useSearchParams();
  const [dark, setDark] = useState(params.get('dark') === '1');
  const [reduced, setReduced] = useState(params.get('rm') === '1');
  const [nonce, setNonce] = useState(0);
  const frameParam = params.get('frame');
  const frame: FrameKind = isFrame(frameParam) ? frameParam : (metaOf(id)?.frames[0] ?? 'desktop');
  const step = params.get('step') ? Number(params.get('step')) : undefined;
  useThemeAttr(dark);

  useEffect(() => {
    document.body.style.margin = '0';
    document.body.style.overflow = 'hidden';
  }, []);

  useEffect(() => {
    const onMessage = (e: MessageEvent<LabMessage>) => {
      if (e.origin !== window.location.origin || !e.data || typeof e.data !== 'object') return;
      if (e.data.type === 'ic:set') {
        if (e.data.dark !== undefined) setDark(e.data.dark);
        if (e.data.reduced !== undefined) setReduced(e.data.reduced);
      } else if (e.data.type === 'ic:replay') setNonce((n) => n + 1);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    window.parent?.postMessage({ type: 'ic:ready', id }, window.location.origin);
  }, [id]);

  return (
    <div className="lab-embed">
      <Stage key={nonce} id={id} frame={frame} dark={dark} reduced={reduced} demo={params.get('demo') === '1'} chrome={false} step={step} />
    </div>
  );
}

function ThemeToggle({ dark, onChange }: { dark: boolean; onChange: (dark: boolean) => void }) {
  return (
    <div className="lab-seg" role="group" aria-label="Theme">
      <button aria-pressed={!dark} onClick={() => onChange(false)}>
        Light
      </button>
      <button aria-pressed={dark} onClick={() => onChange(true)}>
        Dark
      </button>
    </div>
  );
}

function FullScreen({ id }: { id: string }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const meta = metaOf(id);
  const [dark, setDark] = useState(params.get('dark') === '1');
  const [reduced, setReduced] = useState(params.get('rm') === '1');
  const [demo, setDemo] = useState(params.get('demo') === '1');
  const [nonce, setNonce] = useState(0);
  // Phones start with the toolbar folded so it does not cover the mock-up.
  const [bar, setBar] = useState(() => params.get('bar') !== '0' && !window.matchMedia('(max-width: 760px)').matches);
  const { picks, toggle } = usePicks();
  const narrow = useNarrow(760);
  const frameParam = params.get('frame');
  const frame: FrameKind = isFrame(frameParam) && meta?.frames.includes(frameParam) ? frameParam : (meta?.frames[0] ?? 'desktop');
  const step = params.get('step') ? Number(params.get('step')) : undefined;
  useThemeAttr(dark);

  const setFrame = (f: FrameKind) => {
    const q = new URLSearchParams(params);
    q.set('frame', f);
    setParams(q, { replace: true });
  };

  useEffect(() => {
    document.title = `${meta?.name ?? id} · Seznik MCP in other AI apps`;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (e.key === 'Escape' && !document.querySelector('[data-ic-modal]')) navigate('/dev/mcp-lab/in-chat');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, id, meta?.name]);

  return (
    <div className="lab-full" data-dark={dark}>
      <Stage key={`${frame}-${nonce}-${demo}`} id={id} frame={frame} dark={dark} reduced={reduced} demo={demo} chrome step={step} />
      <div className="lab-bar ic-lab-bar" data-open={bar} style={bar ? undefined : { left: 14, right: 'auto', transform: 'none', padding: 6 }}>
        <button className="lab-bar-toggle" onClick={() => setBar((v) => !v)} aria-expanded={bar} aria-label="Toggle lab toolbar">
          {bar ? '▾' : '▴'}
        </button>
        {bar && (
          <>
            <Link className="lab-btn" to="/dev/mcp-lab/in-chat">
              ← Gallery
            </Link>
            <span className="lab-bar-name">{meta ? `${meta.id.slice(2)} · ${meta.name}` : id}</span>
            {!narrow && meta && meta.frames.length > 1 && (
              <div className="lab-seg" role="group" aria-label="Host frame">
                {meta.frames.map((f) => (
                  <button key={f} aria-pressed={frame === f} onClick={() => setFrame(f)} title={FRAME_LABEL[f]}>
                    {FRAME_SHORT[f]}
                  </button>
                ))}
              </div>
            )}
            <ThemeToggle dark={dark} onChange={setDark} />
            <label className="lab-check" title="Host prompts and approvals answer themselves">
              <input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} /> Autoplay
            </label>
            <label className="lab-check">
              <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} /> Reduced motion
            </label>
            <button className="lab-btn" onClick={() => setNonce((n) => n + 1)}>
              ↻ Replay
            </button>
            <button className="lab-btn lab-btn-primary" onClick={() => toggle(id)} aria-pressed={picks.includes(id)}>
              {picks.includes(id) ? '✓ Picked' : 'Pick this one'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/** Route `/dev/mcp-lab/in-chat/:id`. */
export function McpInChatVariant() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  if (!labEnabled()) return <Navigate to="/" replace />;
  if (!metaOf(id)) return <Navigate to="/dev/mcp-lab/in-chat" replace />;
  return params.get('embed') === '1' ? <Embed id={id} /> : <FullScreen id={id} />;
}

/* ---------------------------------------------------------------- gallery */

type GlobalState = { dark: boolean; reduced: boolean };

function embedUrl(id: string, frame: FrameKind, g: GlobalState) {
  const q = new URLSearchParams({ embed: '1', lab: '1', demo: '1', frame });
  if (g.dark) q.set('dark', '1');
  if (g.reduced) q.set('rm', '1');
  return `/dev/mcp-lab/in-chat/${id}?${q.toString()}`;
}

function useInView(): [(el: HTMLElement | null) => void, boolean] {
  const [inView, setInView] = useState(false);
  const observer = useRef<IntersectionObserver | null>(null);
  const ref = useCallback((el: HTMLElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: '200px' });
    io.observe(el);
    observer.current = io;
  }, []);
  return [ref, inView];
}

function Frame({ kind, variantId, g, mounted, register }: { kind: FrameKind; variantId: string; g: GlobalState; mounted: boolean; register: (id: string, el: HTMLIFrameElement | null) => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const phone = kind === 'phone';
  const W = phone ? 390 : 1440;
  const H = phone ? 844 : 900;
  const [scale, setScale] = useState(phone ? 0.62 : 0.5);
  const [src] = useState(() => embedUrl(variantId, kind, g));
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setScale(phone ? Math.max(0.1, Math.min(el.clientWidth / W, 620 / H)) : Math.max(0.1, el.clientWidth / W));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [phone, W, H]);
  const attach = useCallback((el: HTMLIFrameElement | null) => register(variantId, el), [register, variantId]);
  return (
    <figure ref={wrapRef} className={`lab-frame ic-frame lab-frame-${phone ? 'phone' : 'desktop'}`}>
      <figcaption className="ic-frame-label">
        <Link to={`/dev/mcp-lab/in-chat/${variantId}?frame=${kind}${g.dark ? '&dark=1' : ''}`}>{FRAME_LABEL[kind]}</Link>
      </figcaption>
      <div className="lab-frame-chrome" aria-hidden="true">
        {phone ? (
          <span>390 × 844</span>
        ) : (
          <>
            <i />
            <i />
            <i />
            <span>1440 × 900</span>
          </>
        )}
      </div>
      <div className="lab-frame-box" style={{ width: W * scale, height: H * scale }}>
        {mounted ? (
          <iframe ref={attach} title={`${variantId} ${kind}`} src={src} className="lab-iframe" style={{ width: W, height: H, transform: `scale(${scale})` }} />
        ) : (
          <div className="lab-frame-idle" style={{ width: W * scale, height: H * scale }}>
            paused off-screen
          </div>
        )}
      </div>
    </figure>
  );
}

function VariantCard({ meta, index, g, picked, onPick, register, send }: { meta: IcMeta; index: number; g: GlobalState; picked: boolean; onPick: () => void; register: (id: string, el: HTMLIFrameElement | null) => void; send: (target: string, msg: LabMessage) => void }) {
  const [ref, inView] = useInView();
  const ready = !!LOADERS[meta.id];
  const mounted = ready && inView;
  const big = meta.frames.filter((f) => f !== 'phone');
  const hasPhone = meta.frames.includes('phone');
  const [lead, ...rest] = big;
  return (
    <section ref={ref} className="lab-card" data-chosen={picked} aria-labelledby={`ic-${meta.id}-h`}>
      <header className="lab-card-head">
        <div className="lab-card-title">
          <span className="lab-badge">{index + 1}</span>
          <div>
            <span className="ic-level">{meta.level}</span>
            <h2 id={`ic-${meta.id}-h`}>{meta.name}</h2>
            <p>{meta.concept}</p>
          </div>
        </div>
        <div className="lab-card-actions">
          <button className="lab-btn" onClick={() => send(meta.id, { type: 'ic:replay' })} disabled={!mounted}>
            ↻ Replay
          </button>
          <Link className="lab-btn" to={`/dev/mcp-lab/in-chat/${meta.id}${g.dark ? '?dark=1' : ''}`}>
            Open full
          </Link>
          <button className="lab-btn lab-btn-primary" onClick={onPick} aria-pressed={picked}>
            {picked ? '✓ Picked' : 'Pick this one'}
          </button>
        </div>
      </header>
      <p className="lab-phoneplan">
        <b>Which apps can show it:</b> {meta.shownBy}
      </p>
      {ready ? (
        <>
          <div className="lab-previews">
            {lead && <Frame kind={lead} variantId={meta.id} g={g} mounted={mounted} register={register} />}
            {hasPhone && <Frame kind="phone" variantId={meta.id} g={g} mounted={mounted} register={register} />}
          </div>
          {rest.length > 0 && (
            <div className="ic-more">
              {rest.map((f) => (
                <Frame key={f} kind={f} variantId={meta.id} g={g} mounted={mounted} register={register} />
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="lab-notready lab-notready-card">
          <b>Not ready yet</b>
          <span>{`${meta.name} has not been built.`}</span>
        </div>
      )}
    </section>
  );
}

const SUPPORT: [string, string, string, string][] = [
  ['Claude (web / desktop)', 'Yes', 'Yes', 'Yes (MCP Apps)'],
  ['Cursor', 'Yes', 'Yes', 'Yes (MCP Apps)'],
  ['ChatGPT', 'Yes', 'Varies', 'Varies by source'],
  ['Other chat apps', 'Yes', 'Varies', 'Announced for others'],
  ['Gemini CLI', 'Yes', 'Text', 'Text'],
  ['Other terminal / editor AIs', 'Yes', 'Text', 'Text'],
];

function Intro() {
  return (
    <section className="ic-intro" aria-label="How Seznik shows up in other AI apps">
      <div className="ic-levels">
        <div className="ic-lv">
          <span>1</span>
          <b>Text</b>
          <p>Every tool returns well-written markdown: a summary, a small table, totals, links. Shown by every AI app, including terminal and editor AIs.</p>
        </div>
        <i aria-hidden="true">→</i>
        <div className="ic-lv">
          <span>2</span>
          <b>Image</b>
          <p>preview_page also returns a PNG of the A4 page, so the user sees the real invoice or label sheet in the chat.</p>
        </div>
        <i aria-hidden="true">→</i>
        <div className="ic-lv">
          <span>3</span>
          <b>Interactive app</b>
          <p>An MCP App: our own small Seznik UI inside the chat (cards, approve, print status), and a larger workspace when opened.</p>
        </div>
      </div>
      <div className="ic-support">
        <table>
          <thead>
            <tr>
              <th>App</th>
              <th>1 · Text</th>
              <th>2 · Image</th>
              <th>3 · Interactive</th>
            </tr>
          </thead>
          <tbody>
            {SUPPORT.map((r) => (
              <tr key={r[0]}>
                {r.map((c, i) => (
                  <td key={i} data-v={i > 0 ? (c.startsWith('Yes') ? 'yes' : c === 'Text' ? 'no' : 'maybe') : undefined}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Interactive cards (MCP Apps) are supported by Claude (web/desktop) and Cursor and announced for others; ChatGPT support varies by source; Gemini CLI and terminal/editor AIs
          show text. <b>Every tool must still return good text, because that is the fallback everywhere.</b> <span className="lab-dim">Support changes quickly: re-check before launch.</span>
        </p>
      </div>
    </section>
  );
}

/** Route `/dev/mcp-lab/in-chat`. */
export function McpInChatLab() {
  const [g, setG] = useState<GlobalState>({ dark: false, reduced: false });
  const { picks, toggle, clear } = usePicks();
  const frames = useRef(new Map<string, Set<HTMLIFrameElement>>());

  const register = useCallback((id: string, el: HTMLIFrameElement | null) => {
    const set = frames.current.get(id) ?? new Set();
    if (el) set.add(el);
    frames.current.set(id, set);
  }, []);

  const send = useCallback((target: string, msg: LabMessage) => {
    for (const [id, set] of frames.current) {
      if (target !== 'all' && target !== id) continue;
      for (const el of [...set]) {
        if (!el.isConnected) {
          set.delete(el);
          continue;
        }
        el.contentWindow?.postMessage(msg, window.location.origin);
      }
    }
  }, []);

  const update = useCallback(
    (p: Partial<GlobalState>) => {
      setG((prev) => ({ ...prev, ...p }));
      send('all', { type: 'ic:set', ...p });
    },
    [send]
  );

  useEffect(() => {
    const onReady = (e: MessageEvent<{ type?: string; id?: string }>) => {
      if (e.origin !== window.location.origin || e.data?.type !== 'ic:ready') return;
      send(e.data.id ?? 'all', { type: 'ic:set', ...g });
    };
    window.addEventListener('message', onReady);
    return () => window.removeEventListener('message', onReady);
  }, [g, send]);

  useEffect(() => {
    document.title = 'Seznik MCP inside other AI apps · design lab';
    document.documentElement.dataset.theme = 'dark';
  }, []);

  if (!labEnabled()) return <Navigate to="/" replace />;

  const pickedNames = IC_VARIANTS.filter((v) => picks.includes(v.id)).map((v) => v.name);

  return (
    <div className="lab-root">
      <header className="lab-top">
        <div className="lab-top-row">
          <div>
            <h1>Seznik MCP inside other AI apps · design lab</h1>
            <p>
              How our tool results look inside AI chat apps, terminal AIs and code editors. Host frames are neutral and generic (not any real product). Mock data only.{' '}
              <Link className="ic-toplink" to="/dev/mcp-lab">
                ← Our own assistant lab
              </Link>
            </p>
          </div>
          {pickedNames.length > 0 && (
            <div className="lab-chosen" role="status">
              <span>
                Picked: <b>{pickedNames.join(', ')}</b>
              </span>
              <button className="lab-btn" onClick={clear}>
                Clear
              </button>
            </div>
          )}
        </div>
        <div className="lab-controls">
          <ThemeToggle dark={g.dark} onChange={(dark) => update({ dark })} />
          <label className="lab-check">
            <input type="checkbox" checked={g.reduced} onChange={(e) => update({ reduced: e.target.checked })} /> Reduced motion
          </label>
          <span className="lab-spacer" />
          <span className="lab-hint">Several picks allowed, e.g. a text fallback plus an interactive card.</span>
          <button className="lab-btn" onClick={() => send('all', { type: 'ic:replay' })}>
            ↻ Replay all
          </button>
        </div>
      </header>
      <main className="lab-list">
        <Intro />
        {IC_VARIANTS.map((meta, i) => (
          <VariantCard key={meta.id} meta={meta} index={i} g={g} picked={picks.includes(meta.id)} onPick={() => toggle(meta.id)} register={register} send={send} />
        ))}
      </main>
    </div>
  );
}
