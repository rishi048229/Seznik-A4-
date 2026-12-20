/**
 * MCP + Assistant design lab. Dev-only gallery for comparing five concepts for "Seznik MCP" (connect
 * Claude, Gemini, Cursor to your Seznik account) and the Seznik Assistant chat, and picking one.
 *
 *   /dev/mcp-lab          gallery: one card per variant, each with a live desktop frame and a live phone frame
 *   /dev/mcp-lab/:id      one variant full screen (v1 ... v5), with a small floating toolbar
 *   ?embed=1              bare variant, driven by postMessage; this is what the gallery frames load
 *   ?dark=1 ?seed=empty   start in dark theme / with an empty chat (embed and full screen)
 *
 * Reachable only in the dev server, or in a built site when the URL has ?lab=1. Outside the site layout.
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

import './lab.css';
import { MCP_VARIANTS, type McpSeed, type McpVariantMeta, type McpVariantProps } from './shared';

export function labEnabled() {
  return import.meta.env.DEV || new URLSearchParams(window.location.search).get('lab') === '1';
}

type VariantComponent = ComponentType<McpVariantProps>;

const FILES = import.meta.glob<{ default: VariantComponent }>('./V[1-9]*.tsx');
const LOADERS: Record<string, () => Promise<{ default: VariantComponent }>> = {};
for (const [path, load] of Object.entries(FILES)) {
  const m = /\/V(\d+)/.exec(path);
  if (m) LOADERS[`v${m[1]}`] = load;
}
const LAZY: Record<string, LazyExoticComponent<VariantComponent>> = {};
for (const [id, load] of Object.entries(LOADERS)) LAZY[id] = lazy(load);

const SEEDS: { id: McpSeed; label: string }[] = [
  { id: 'conversation', label: 'Conversation' },
  { id: 'empty', label: 'Empty chat' },
];

const CHOICE_KEY = 'seznik.mcpLab.choice';
function readChoice(): string | null {
  try {
    return localStorage.getItem(CHOICE_KEY);
  } catch {
    return null;
  }
}
function useChoice() {
  const [choice, setChoice] = useState<string | null>(readChoice);
  const pick = useCallback((id: string | null) => {
    try {
      if (id) localStorage.setItem(CHOICE_KEY, id);
      else localStorage.removeItem(CHOICE_KEY);
    } catch {
      /* private mode */
    }
    setChoice(id);
  }, []);
  return [choice, pick] as const;
}
const metaOf = (id: string): McpVariantMeta | undefined => MCP_VARIANTS.find((v) => v.id === id);

class Boundary extends Component<{ children: ReactNode; label: string }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(`[mcp-lab] ${this.props.label} crashed`, error, info.componentStack);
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

function VariantStage({ id, dark, reduced, seed }: { id: string; dark: boolean; reduced: boolean; seed: McpSeed }) {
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
          <Variant dark={dark} reducedMotion={reduced} seed={seed} />
        </Suspense>
      </Boundary>
    </div>
  );
}

type LabMessage = { type: 'lab:set'; dark?: boolean; seed?: McpSeed; reduced?: boolean } | { type: 'lab:replay' };

function useThemeAttr(dark: boolean) {
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);
}

function Embed({ id }: { id: string }) {
  const [params] = useSearchParams();
  const [dark, setDark] = useState(params.get('dark') === '1');
  const [reduced, setReduced] = useState(params.get('rm') === '1');
  const [seed, setSeed] = useState<McpSeed>(params.get('seed') === 'empty' ? 'empty' : 'conversation');
  const [nonce, setNonce] = useState(0);
  useThemeAttr(dark);

  useEffect(() => {
    document.body.style.margin = '0';
    document.body.style.overflow = 'hidden';
  }, []);

  useEffect(() => {
    const onMessage = (e: MessageEvent<LabMessage>) => {
      if (e.origin !== window.location.origin || !e.data || typeof e.data !== 'object') return;
      const msg = e.data;
      if (msg.type === 'lab:set') {
        if (msg.dark !== undefined) setDark(msg.dark);
        if (msg.reduced !== undefined) setReduced(msg.reduced);
        if (msg.seed !== undefined && msg.seed !== seed) {
          setSeed(msg.seed);
          setNonce((n) => n + 1);
        }
      } else if (msg.type === 'lab:replay') {
        setNonce((n) => n + 1);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [seed]);

  useEffect(() => {
    window.parent?.postMessage({ type: 'lab:ready', id }, window.location.origin);
  }, [id]);

  return (
    <div className="lab-embed">
      <VariantStage key={`${seed}-${nonce}`} id={id} dark={dark} reduced={reduced} seed={seed} />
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

function SeedToggle({ seed, onChange }: { seed: McpSeed; onChange: (s: McpSeed) => void }) {
  return (
    <div className="lab-seg" role="group" aria-label="Chat state">
      {SEEDS.map((s) => (
        <button key={s.id} aria-pressed={seed === s.id} onClick={() => onChange(s.id)}>
          {s.label}
        </button>
      ))}
    </div>
  );
}

function FullScreen({ id }: { id: string }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [dark, setDark] = useState(params.get('dark') === '1');
  const [reduced, setReduced] = useState(false);
  const [seed, setSeed] = useState<McpSeed>(params.get('seed') === 'empty' ? 'empty' : 'conversation');
  const [nonce, setNonce] = useState(0);
  const [bar, setBar] = useState(params.get('bar') !== '0');
  const [choice, pick] = useChoice();
  const meta = metaOf(id);
  useThemeAttr(dark);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (typing) return;
      if (e.key === 'Escape' && !document.querySelector('[data-mcp-modal]')) navigate('/dev/mcp-lab');
      else if (/^[1-9]$/.test(e.key) && LOADERS[`v${e.key}`]) navigate(`/dev/mcp-lab/v${e.key}${window.location.search}`);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  return (
    <div className="lab-full" data-dark={dark}>
      <VariantStage key={`${id}-${seed}-${nonce}`} id={id} dark={dark} reduced={reduced} seed={seed} />
      <div className="lab-bar" data-open={bar} style={bar ? undefined : { left: 'auto', right: 14, transform: 'none', padding: 6 }}>
        <button className="lab-bar-toggle" onClick={() => setBar((v) => !v)} aria-expanded={bar} aria-label="Toggle lab toolbar">
          {bar ? '▾' : '▴'}
        </button>
        {bar && (
          <>
            <Link className="lab-btn" to="/dev/mcp-lab">
              ← Gallery <kbd>Esc</kbd>
            </Link>
            <span className="lab-bar-name">{meta ? `${id.toUpperCase()} · ${meta.name}` : id}</span>
            <ThemeToggle dark={dark} onChange={setDark} />
            <SeedToggle seed={seed} onChange={setSeed} />
            <label className="lab-check">
              <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} /> Reduced motion
            </label>
            <button className="lab-btn" onClick={() => setNonce((n) => n + 1)}>
              ↻ Replay
            </button>
            <button className="lab-btn lab-btn-primary" onClick={() => pick(choice === id ? null : id)}>
              {choice === id ? '✓ Chosen' : 'Pick this one'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/** Route `/dev/mcp-lab/:id`. */
export function McpLabVariant() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  if (!labEnabled()) return <Navigate to="/" replace />;
  if (!/^v\d+$/.test(id)) return <Navigate to="/dev/mcp-lab" replace />;
  return params.get('embed') === '1' ? <Embed id={id} /> : <FullScreen id={id} />;
}

/* ------------------------------------------------------------------ gallery */

function Frame({ kind, variantId, src, mounted, register }: { kind: 'desktop' | 'phone'; variantId: string; src: string; mounted: boolean; register: (id: string, el: HTMLIFrameElement | null) => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const W = kind === 'desktop' ? 1440 : 390;
  const H = kind === 'desktop' ? 900 : 844;
  const [scale, setScale] = useState(kind === 'desktop' ? 0.5 : 0.62);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setScale(kind === 'desktop' ? Math.max(0.1, el.clientWidth / W) : Math.max(0.1, Math.min(el.clientWidth / W, 640 / H)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [kind, W, H]);
  const attach = useCallback((el: HTMLIFrameElement | null) => register(variantId, el), [register, variantId]);
  return (
    <div ref={wrapRef} className={`lab-frame lab-frame-${kind}`}>
      <div className="lab-frame-chrome" aria-hidden="true">
        {kind === 'desktop' ? (
          <>
            <i />
            <i />
            <i />
            <span>1440 × 900</span>
          </>
        ) : (
          <span>390 × 844</span>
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
    </div>
  );
}

type GlobalState = { dark: boolean; seed: McpSeed; reduced: boolean };

function embedUrl(id: string, g: GlobalState) {
  const q = new URLSearchParams({ embed: '1', lab: '1' });
  if (g.dark) q.set('dark', '1');
  if (g.reduced) q.set('rm', '1');
  if (g.seed === 'empty') q.set('seed', 'empty');
  return `/dev/mcp-lab/${id}?${q.toString()}`;
}

function useInView(): [(el: HTMLElement | null) => void, boolean] {
  const [inView, setInView] = useState(false);
  const observer = useRef<IntersectionObserver | null>(null);
  const ref = useCallback((el: HTMLElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: '150px' });
    io.observe(el);
    observer.current = io;
  }, []);
  return [ref, inView];
}

function VariantCard({ meta, index, g, chosen, onPick, register, send }: { meta: McpVariantMeta; index: number; g: GlobalState; chosen: boolean; onPick: () => void; register: (id: string, el: HTMLIFrameElement | null) => void; send: (target: string, msg: LabMessage) => void }) {
  const [ref, inView] = useInView();
  const ready = !!LOADERS[meta.id];
  const [src] = useState(() => embedUrl(meta.id, g));
  const mounted = ready && inView;
  const fullQuery = g.dark ? '?dark=1' : '';
  return (
    <section ref={ref} className="lab-card" data-chosen={chosen} aria-labelledby={`mlab-${meta.id}-h`}>
      <header className="lab-card-head">
        <div className="lab-card-title">
          <span className="lab-badge">{index + 1}</span>
          <div>
            <h2 id={`mlab-${meta.id}-h`}>{meta.name}</h2>
            <p>{meta.idea}</p>
          </div>
        </div>
        <div className="lab-card-actions">
          <button className="lab-btn" onClick={() => send(meta.id, { type: 'lab:replay' })} disabled={!mounted}>
            ↻ Replay
          </button>
          <Link className="lab-btn" to={`/dev/mcp-lab/${meta.id}${fullQuery}`}>
            Open full <kbd>{index + 1}</kbd>
          </Link>
          <button className="lab-btn lab-btn-primary" onClick={onPick}>
            {chosen ? '✓ Chosen' : 'Pick this one'}
          </button>
        </div>
      </header>
      <p className="lab-phoneplan">
        <b>In the phone app:</b> {meta.phonePlan}
      </p>
      {ready ? (
        <div className="lab-previews">
          <Frame kind="desktop" variantId={meta.id} src={src} mounted={mounted} register={register} />
          <Frame kind="phone" variantId={meta.id} src={src} mounted={mounted} register={register} />
        </div>
      ) : (
        <div className="lab-notready lab-notready-card">
          <b>Not ready yet</b>
          <span>{`${meta.name} has not been built.`}</span>
        </div>
      )}
    </section>
  );
}

/** Route `/dev/mcp-lab`. */
export function McpLab() {
  const navigate = useNavigate();
  const [g, setG] = useState<GlobalState>({ dark: false, seed: 'conversation', reduced: false });
  const [choice, pick] = useChoice();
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
      send('all', { type: 'lab:set', ...p });
    },
    [send]
  );

  useEffect(() => {
    const onReady = (e: MessageEvent<{ type?: string; id?: string }>) => {
      if (e.origin !== window.location.origin || e.data?.type !== 'lab:ready') return;
      send(e.data.id ?? 'all', { type: 'lab:set', ...g });
    };
    window.addEventListener('message', onReady);
    return () => window.removeEventListener('message', onReady);
  }, [g, send]);

  useEffect(() => {
    document.title = 'MCP + Assistant design lab';
    document.documentElement.dataset.theme = 'dark';
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (/^[1-9]$/.test(e.key) && LOADERS[`v${e.key}`]) navigate(`/dev/mcp-lab/v${e.key}`);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  const chosenMeta = choice ? metaOf(choice) : undefined;
  const ready = MCP_VARIANTS.filter((v) => LOADERS[v.id]).length;

  if (!labEnabled()) return <Navigate to="/" replace />;

  return (
    <div className="lab-root">
      <header className="lab-top">
        <div className="lab-top-row">
          <div>
            <h1>Seznik MCP + Assistant · design lab</h1>
            <p>
              Five directions for connecting Claude, Gemini and Cursor to a Seznik account, and the assistant chat that uses the same tools. Mock data only.{' '}
              <span className="lab-dim">
                {ready} of {MCP_VARIANTS.length} built · press 1-5 to open one full screen.
              </span>
            </p>
          </div>
          {chosenMeta && (
            <div className="lab-chosen" role="status">
              <span>
                Chosen: <b>{chosenMeta.name}</b>
              </span>
              <button className="lab-btn" onClick={() => pick(null)}>
                Clear
              </button>
            </div>
          )}
        </div>
        <div className="lab-controls">
          <ThemeToggle dark={g.dark} onChange={(dark) => update({ dark })} />
          <SeedToggle seed={g.seed} onChange={(seed) => update({ seed })} />
          <label className="lab-check">
            <input type="checkbox" checked={g.reduced} onChange={(e) => update({ reduced: e.target.checked })} /> Reduced motion
          </label>
          <span className="lab-spacer" />
          <button className="lab-btn" onClick={() => send('all', { type: 'lab:replay' })}>
            ↻ Replay all
          </button>
        </div>
      </header>
      <main className="lab-list">
        {MCP_VARIANTS.map((meta, i) => (
          <VariantCard key={meta.id} meta={meta} index={i} g={g} chosen={choice === meta.id} onPick={() => pick(choice === meta.id ? null : meta.id)} register={register} send={send} />
        ))}
      </main>
    </div>
  );
}
