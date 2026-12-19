/**
 * Login design lab. Dev-only gallery for comparing the five login concepts side by side and picking one.
 *
 *   /dev/login-lab          gallery: five cards, each with a live desktop frame and a live phone frame
 *   /dev/login-lab/:id      one variant full screen (v1 ... v5), with a small floating toolbar
 *   ?embed=1                bare variant, driven by postMessage; this is what the gallery frames load
 *
 * The routes are reachable only in the dev server, or in a built site when the URL has ?lab=1.
 * They live outside the site layout, so they never show in the navigation.
 */
import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ErrorInfo,
  type LazyExoticComponent,
  type ReactNode,
} from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';

import './lab.css';
import { LOGIN_VARIANTS, type LoginScreen, type LoginVariantMeta, type LoginVariantProps } from './shared';

/* ------------------------------------------------------------------ gating */

export function labEnabled() {
  return import.meta.env.DEV || new URLSearchParams(window.location.search).get('lab') === '1';
}

/* --------------------------------------------------------- variant loading */

type VariantComponent = ComponentType<LoginVariantProps>;

/** Whatever variant files exist. A missing file just means that card says "not ready". */
const FILES = import.meta.glob<{ default: VariantComponent }>('./V[1-9]*.tsx');
const LOADERS: Record<string, () => Promise<{ default: VariantComponent }>> = {};
for (const [path, load] of Object.entries(FILES)) {
  const m = /\/V(\d+)/.exec(path);
  if (m) LOADERS[`v${m[1]}`] = load;
}
const LAZY: Record<string, LazyExoticComponent<VariantComponent>> = {};
for (const [id, load] of Object.entries(LOADERS)) LAZY[id] = lazy(load);

const SCREENS: { id: LoginScreen; label: string }[] = [
  { id: 'signin', label: 'Sign in' },
  { id: 'signup', label: 'Sign up' },
  { id: 'code', label: 'Code' },
  { id: 'forgot', label: 'Forgot' },
  { id: 'phone', label: 'Phone' },
];

const CHOICE_KEY = 'seznik.loginLab.choice';
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function readChoice(): string | null {
  try {
    return localStorage.getItem(CHOICE_KEY);
  } catch {
    return null;
  }
}
function writeChoice(id: string | null) {
  try {
    if (id) localStorage.setItem(CHOICE_KEY, id);
    else localStorage.removeItem(CHOICE_KEY);
  } catch {
    /* private mode: the choice just will not stick */
  }
}
function useChoice() {
  const [choice, setChoice] = useState<string | null>(readChoice);
  const pick = useCallback((id: string | null) => {
    writeChoice(id);
    setChoice(id);
  }, []);
  return [choice, pick] as const;
}

function metaOf(id: string): LoginVariantMeta | undefined {
  return LOGIN_VARIANTS.find((v) => v.id === id);
}

/* ---------------------------------------------------------- error boundary */

class Boundary extends Component<{ children: ReactNode; label: string }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(`[login-lab] ${this.props.label} crashed`, error, info.componentStack);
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

/* ------------------------------------------------------- the variant stage */

/** Result the next mock submit will have. The lab flips it before it pokes a variant. */
type SubmitMode = 'success' | 'error';

/** Runs one variant with mock submit. `triggerRef` lets the owner make it error or succeed on demand. */
function VariantStage({
  id,
  dark,
  reduced,
  screen,
  onScreenChange,
  triggerRef,
}: {
  id: string;
  dark: boolean;
  reduced: boolean;
  screen: LoginScreen;
  onScreenChange?: (s: LoginScreen) => void;
  triggerRef?: { current: ((mode: SubmitMode) => void) | null };
}) {
  const Variant = LAZY[id];
  const modeRef = useRef<SubmitMode>('success');
  const hostRef = useRef<HTMLDivElement>(null);

  const onSubmit = useCallback(async () => {
    await sleep(1200);
    if (modeRef.current === 'error') {
      modeRef.current = 'success';
      throw new Error('Mock failure from the lab');
    }
  }, []);

  useEffect(() => {
    if (!triggerRef) return;
    triggerRef.current = (mode) => {
      modeRef.current = mode;
      const event = new CustomEvent('login-lab:trigger', { cancelable: true, detail: { id, mode } });
      window.dispatchEvent(event);
      if (!event.defaultPrevented) {
        // A variant that does not listen: press its form's submit instead (needs valid fields).
        hostRef.current?.querySelector('form')?.requestSubmit();
      }
    };
    return () => {
      triggerRef.current = null;
    };
  }, [id, triggerRef]);

  if (!Variant) {
    return (
      <div className="lab-notready">
        <b>Not ready yet</b>
        <span>{`${id.toUpperCase()} has not been built.`}</span>
      </div>
    );
  }
  return (
    <div ref={hostRef} className="lab-stage" data-variant={id}>
      <Boundary label={metaOf(id)?.name ?? id}>
        <Suspense fallback={<div className="lab-loading">Loading…</div>}>
          <Variant dark={dark} reducedMotion={reduced} screen={screen} onScreenChange={onScreenChange} onSubmit={onSubmit} />
        </Suspense>
      </Boundary>
    </div>
  );
}

/* ------------------------------------------------------------ embed + full */

type LabMessage =
  | { type: 'lab:set'; dark?: boolean; screen?: LoginScreen; reduced?: boolean }
  | { type: 'lab:replay' }
  | { type: 'lab:trigger'; mode: SubmitMode };

/** What the gallery frames load: the bare variant, controlled by messages from the gallery. */
function Embed({ id }: { id: string }) {
  const [params] = useSearchParams();
  const [dark, setDark] = useState(params.get('dark') === '1');
  const [reduced, setReduced] = useState(params.get('rm') === '1');
  const [screen, setScreen] = useState<LoginScreen>((params.get('screen') as LoginScreen) || 'signin');
  const [nonce, setNonce] = useState(0);
  const triggerRef = useRef<((mode: SubmitMode) => void) | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.body.style.margin = '0';
    document.body.style.overflow = 'hidden';
    document.body.style.background = dark ? '#0c120e' : '#f1ecdf';
  }, [dark]);

  useEffect(() => {
    const onMessage = (e: MessageEvent<LabMessage>) => {
      if (e.origin !== window.location.origin || !e.data || typeof e.data !== 'object') return;
      const msg = e.data;
      if (msg.type === 'lab:set') {
        if (msg.dark !== undefined) setDark(msg.dark);
        if (msg.reduced !== undefined) setReduced(msg.reduced);
        if (msg.screen !== undefined) setScreen(msg.screen);
      } else if (msg.type === 'lab:replay') {
        setNonce((n) => n + 1);
      } else if (msg.type === 'lab:trigger') {
        triggerRef.current?.(msg.mode);
      }
    };
    window.addEventListener('message', onMessage);
    window.parent?.postMessage({ type: 'lab:ready', id }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, [id]);

  return (
    <div className="lab-embed">
      <VariantStage key={nonce} id={id} dark={dark} reduced={reduced} screen={screen} onScreenChange={setScreen} triggerRef={triggerRef} />
    </div>
  );
}

/** One variant full screen with a small toolbar. */
function FullScreen({ id }: { id: string }) {
  const navigate = useNavigate();
  const [dark, setDark] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [screen, setScreen] = useState<LoginScreen>('signin');
  const [nonce, setNonce] = useState(0);
  const [bar, setBar] = useState(true);
  const [choice, pick] = useChoice();
  const triggerRef = useRef<((mode: SubmitMode) => void) | null>(null);
  const meta = metaOf(id);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (e.key === 'Escape') {
        navigate('/dev/login-lab' + window.location.search.replace(/[?&]embed=1/, ''));
      } else if (!typing && /^[1-9]$/.test(e.key) && LOADERS[`v${e.key}`]) {
        navigate(`/dev/login-lab/v${e.key}${window.location.search}`);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);

  return (
    <div className="lab-full" data-dark={dark}>
      <VariantStage key={`${id}-${nonce}`} id={id} dark={dark} reduced={reduced} screen={screen} onScreenChange={setScreen} triggerRef={triggerRef} />
      <div className="lab-bar" data-open={bar}>
        <button className="lab-bar-toggle" onClick={() => setBar((v) => !v)} aria-expanded={bar} aria-label="Toggle lab toolbar">
          {bar ? '▾' : '▴'}
        </button>
        {bar && (
          <>
            <Link className="lab-btn" to={`/dev/login-lab${window.location.search}`}>
              ← Gallery <kbd>Esc</kbd>
            </Link>
            <span className="lab-bar-name">{meta ? `${id.toUpperCase()} · ${meta.name}` : id}</span>
            <ThemeToggle dark={dark} onChange={setDark} />
            <select className="lab-select" value={screen} onChange={(e) => setScreen(e.target.value as LoginScreen)} aria-label="Screen">
              {SCREENS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <label className="lab-check">
              <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} /> Reduced motion
            </label>
            <button className="lab-btn" onClick={() => setNonce((n) => n + 1)}>
              ↻ Replay
            </button>
            <button className="lab-btn" onClick={() => triggerRef.current?.('error')}>
              Trigger error
            </button>
            <button className="lab-btn" onClick={() => triggerRef.current?.('success')}>
              Trigger success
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

/** Route `/dev/login-lab/:id`. */
export function LoginLabVariant() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  if (!labEnabled()) return <Navigate to="/" replace />;
  if (!/^v\d+$/.test(id)) return <Navigate to="/dev/login-lab" replace />;
  return params.get('embed') === '1' ? <Embed id={id} /> : <FullScreen id={id} />;
}

/* ------------------------------------------------------------- small parts */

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

/** A live frame: an iframe of the embed route at its real size, scaled down to fit. Mounted only while on screen. */
function Frame({
  kind,
  variantId,
  src,
  mounted,
  register,
}: {
  kind: 'desktop' | 'phone';
  variantId: string;
  src: string;
  mounted: boolean;
  register: (id: string, el: HTMLIFrameElement | null) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(kind === 'desktop' ? 0.5 : 0.62);
  const W = kind === 'desktop' ? 1440 : 390;
  const H = kind === 'desktop' ? 900 : 844;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      if (kind === 'desktop') setScale(Math.max(0.1, el.clientWidth / W));
      else setScale(Math.max(0.1, Math.min(el.clientWidth / W, 640 / H)));
    };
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
          <iframe
            ref={attach}
            title={`${variantId} ${kind}`}
            src={src}
            className="lab-iframe"
            style={{ width: W, height: H, transform: `scale(${scale})` }}
          />
        ) : (
          <div className="lab-frame-idle" style={{ width: W * scale, height: H * scale }}>
            paused off-screen
          </div>
        )}
      </div>
    </div>
  );
}

type GlobalState = { dark: boolean; screen: LoginScreen; reduced: boolean };

function embedUrl(id: string, g: GlobalState) {
  const q = new URLSearchParams({ embed: '1', lab: '1', screen: g.screen });
  if (g.dark) q.set('dark', '1');
  if (g.reduced) q.set('rm', '1');
  return `/dev/login-lab/${id}?${q.toString()}`;
}

/** Mounts its frames only while the card is near the viewport, so only visible variants animate. */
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

function VariantCard({
  meta,
  index,
  g,
  chosen,
  onPick,
  register,
  send,
  compare,
  inCompare,
  onToggleCompare,
}: {
  meta: LoginVariantMeta;
  index: number;
  g: GlobalState;
  chosen: boolean;
  onPick: () => void;
  register: (id: string, el: HTMLIFrameElement | null) => void;
  send: (target: string, msg: LabMessage) => void;
  compare: boolean;
  inCompare: boolean;
  onToggleCompare: () => void;
}) {
  const [ref, inView] = useInView();
  const ready = !!LOADERS[meta.id];
  // The iframe URL is fixed when it mounts; later changes reach it as messages.
  const [src] = useState(() => embedUrl(meta.id, g));
  const mounted = ready && inView;
  return (
    <section ref={ref} className="lab-card" data-chosen={chosen} aria-labelledby={`lab-${meta.id}-h`}>
      <header className="lab-card-head">
        <div className="lab-card-title">
          <span className="lab-badge">{index + 1}</span>
          <div>
            <h2 id={`lab-${meta.id}-h`}>{meta.name}</h2>
            <p>{meta.idea}</p>
          </div>
        </div>
        <div className="lab-card-actions">
          {compare && (
            <label className="lab-check">
              <input type="checkbox" checked={inCompare} onChange={onToggleCompare} /> Compare
            </label>
          )}
          <button className="lab-btn" onClick={() => send(meta.id, { type: 'lab:replay' })} disabled={!mounted}>
            ↻ Replay
          </button>
          <button className="lab-btn" onClick={() => send(meta.id, { type: 'lab:trigger', mode: 'error' })} disabled={!mounted}>
            Error
          </button>
          <button className="lab-btn" onClick={() => send(meta.id, { type: 'lab:trigger', mode: 'success' })} disabled={!mounted}>
            Success
          </button>
          <Link className="lab-btn" to={`/dev/login-lab/${meta.id}${window.location.search}`}>
            Open full <kbd>{index + 1}</kbd>
          </Link>
          <button className="lab-btn lab-btn-primary" onClick={onPick}>
            {chosen ? '✓ Chosen' : 'Pick this one'}
          </button>
        </div>
      </header>
      <p className="lab-phoneplan">
        <b>On the phone:</b> {meta.phonePlan}
      </p>
      {ready ? (
        <div className="lab-previews">
          <Frame kind="desktop" variantId={meta.id} src={src} mounted={mounted} register={register} />
          <Frame kind="phone" variantId={meta.id} src={src} mounted={mounted} register={register} />
        </div>
      ) : (
        <div className="lab-notready lab-notready-card">
          <b>Not ready yet</b>
          <span>{`${meta.name} has not been built. Add src/pages/login-lab/V${index + 1}*.tsx and reload.`}</span>
        </div>
      )}
    </section>
  );
}

/* --------------------------------------------------------------- the gallery */

/** Route `/dev/login-lab`. */
export function LoginLab() {
  const navigate = useNavigate();
  const [g, setG] = useState<GlobalState>({ dark: false, screen: 'signin', reduced: false });
  const [choice, pick] = useChoice();
  const [compare, setCompare] = useState(false);
  const [pair, setPair] = useState<string[]>([]);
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
    (patch: Partial<GlobalState>) => {
      setG((prev) => ({ ...prev, ...patch }));
      send('all', { type: 'lab:set', ...patch });
    },
    [send]
  );

  // A frame that just loaded asks for the current settings (it may have mounted after a change).
  useEffect(() => {
    const onReady = (e: MessageEvent<{ type?: string; id?: string }>) => {
      if (e.origin !== window.location.origin || e.data?.type !== 'lab:ready') return;
      send(e.data.id ?? 'all', { type: 'lab:set', ...g });
    };
    window.addEventListener('message', onReady);
    return () => window.removeEventListener('message', onReady);
  }, [g, send]);

  useEffect(() => {
    document.title = 'Login design lab';
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (/^[1-9]$/.test(e.key) && LOADERS[`v${e.key}`]) navigate(`/dev/login-lab/v${e.key}${window.location.search}`);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  const chosenMeta = choice ? metaOf(choice) : undefined;
  const togglePair = (id: string) => setPair((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p.slice(-1), id]));
  const ready = LOGIN_VARIANTS.filter((v) => LOADERS[v.id]).length;

  const comparePair = useMemo(() => (pair.length === 2 ? pair : null), [pair]);

  if (!labEnabled()) return <Navigate to="/" replace />;

  return (
    <div className="lab-root">
      <header className="lab-top">
        <div className="lab-top-row">
          <div>
            <h1>Login design lab</h1>
            <p>
              Five A4-themed sign-in concepts. Pick one and it becomes the app and website login.{' '}
              <span className="lab-dim">{ready} of {LOGIN_VARIANTS.length} built · press 1-5 to open one full screen.</span>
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
          <div className="lab-seg" role="group" aria-label="Screen">
            {SCREENS.map((s) => (
              <button key={s.id} aria-pressed={g.screen === s.id} onClick={() => update({ screen: s.id })}>
                {s.label}
              </button>
            ))}
          </div>
          <label className="lab-check">
            <input type="checkbox" checked={g.reduced} onChange={(e) => update({ reduced: e.target.checked })} /> Reduced motion
          </label>
          <span className="lab-spacer" />
          <button className="lab-btn" onClick={() => send('all', { type: 'lab:replay' })}>
            ↻ Replay all
          </button>
          <button className="lab-btn" onClick={() => send('all', { type: 'lab:trigger', mode: 'error' })}>
            Trigger error
          </button>
          <button className="lab-btn" onClick={() => send('all', { type: 'lab:trigger', mode: 'success' })}>
            Trigger success
          </button>
          <button className="lab-btn" aria-pressed={compare} onClick={() => setCompare((v) => !v)}>
            {compare ? 'Exit compare' : 'Compare two'}
          </button>
        </div>
        {compare && <p className="lab-hint">Tick Compare on two cards. They open side by side at the top.</p>}
      </header>

      {compare && comparePair && (
        <section className="lab-compare" aria-label="Side by side">
          {comparePair.map((id) => (
            <ComparePane key={id} id={id} g={g} />
          ))}
        </section>
      )}

      <main className="lab-list">
        {LOGIN_VARIANTS.map((meta, i) => (
          <VariantCard
            key={meta.id}
            meta={meta}
            index={i}
            g={g}
            chosen={choice === meta.id}
            onPick={() => pick(choice === meta.id ? null : meta.id)}
            register={register}
            send={send}
            compare={compare}
            inCompare={pair.includes(meta.id)}
            onToggleCompare={() => togglePair(meta.id)}
          />
        ))}
      </main>
    </div>
  );
}

/** A compare pane: the real component (not an iframe), a desktop frame and a phone frame, own copy of the settings. */
function ComparePane({ id, g }: { id: string; g: GlobalState }) {
  const meta = metaOf(id);
  const [screen, setScreen] = useState<LoginScreen>(g.screen);
  const [seen, setSeen] = useState(g.screen);
  if (seen !== g.screen) {
    setSeen(g.screen);
    setScreen(g.screen);
  }
  const triggerRef = useRef<((mode: SubmitMode) => void) | null>(null);
  const [nonce, setNonce] = useState(0);
  return (
    <div className="lab-compare-pane">
      <header>
        <h3>{meta?.name ?? id}</h3>
        <button className="lab-btn" onClick={() => setNonce((n) => n + 1)}>
          ↻ Replay
        </button>
        <button className="lab-btn" onClick={() => triggerRef.current?.('error')}>
          Error
        </button>
        <button className="lab-btn" onClick={() => triggerRef.current?.('success')}>
          Success
        </button>
      </header>
      <div className="lab-compare-stage" style={{ colorScheme: g.dark ? 'dark' : 'light' }}>
        <VariantStage key={nonce} id={id} dark={g.dark} reduced={g.reduced} screen={screen} onScreenChange={setScreen} triggerRef={triggerRef} />
      </div>
    </div>
  );
}
