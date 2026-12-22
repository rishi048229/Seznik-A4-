/**
 * Studio (signed-in app) redesign lab (dev only, or any build with ?lab=1).
 *
 *   /dev/studio-lab                       gallery: every variation, live desktop + phone frames, pick one
 *   /dev/studio-lab/:id?page=home         one variation full screen with a small floating toolbar
 *   ...&embed=1                         bare variation (what the gallery frames load)
 *
 * Variations are folders S<n>-<Name>/index.tsx (see types.ts). A folder that is not there yet shows as "not ready".
 */
import { Component, Suspense, lazy, useEffect, useState, type ComponentType, type ErrorInfo, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';

import '../site-lab/site-lab.css';
import { STUDIO_PAGES as SITE_PAGES, type StudioPage as SitePage, type StudioVariantMeta as VariantMeta, type StudioVariantProps as VariantProps } from './types';

import { labEnabled } from '../site-lab/SiteLab';

const PLANNED: { n: number; name: string; idea: string }[] = [
  { n: 1, name: 'Sidebar Pro', idea: 'Refined left sidebar, dense clean lists and a Ctrl K command palette, like a modern pro tool.' },
  { n: 2, name: 'Dock & Canvas', idea: 'Almost no chrome: a floating dock and a big workspace where the A4 page is the star.' },
  { n: 3, name: 'Spaces', idea: 'Top bar with colour-coded spaces: Business, Office, Personal, Kids, Study.' },
  { n: 4, name: 'Business Dashboard', idea: 'Shop-owner first: today\'s sales, GST summary, recent bills and printer status up front.' },
  { n: 5, name: 'A4 Desk', idea: 'Documents are A4 sheets on a desk; drag one to the printer tray to print.' },
  { n: 6, name: 'Dark Pro', idea: 'Dark, focused editor with an inspector panel and a live preview, like a design tool.' },
  { n: 7, name: 'Big Touch', idea: 'Large friendly cards and bottom sheets, easy for shopkeepers on tablets and laptops.' },
  { n: 8, name: 'Ask First', idea: 'One big box: “What do you want to print?”, with the AI assistant built into every screen.' },
  { n: 9, name: 'Bento Home', idea: 'A bento dashboard of live tiles: printer, sync, quick bill, recent prints, kids and study.' },
  { n: 10, name: 'Split Preview', idea: 'Every screen pairs the form with a live A4 preview and a print bar that is always there.' },
];

type Mod = { default: ComponentType<VariantProps>; meta?: VariantMeta };
// Lazy only: the gallery never imports a variation itself (each one loads inside its own frame), so a
// variation that is half-written or broken only breaks its own frame, not the whole gallery.
const FILES = import.meta.glob<Mod>('./S*/index.tsx');

interface Entry { id: string; n: number; meta: VariantMeta; Comp: ComponentType<VariantProps> }

const ENTRIES: Entry[] = Object.entries(FILES)
  .map(([path, load]) => {
    const m = /\/S(\d+)-([^/]+)\//.exec(path);
    if (!m) return null;
    const n = Number(m[1]);
    const plan = PLANNED.find((x) => x.n === n);
    const meta: VariantMeta = { id: `s${n}`, name: plan?.name ?? m[2], idea: plan?.idea ?? '' };
    return { id: `s${n}`, n, meta, Comp: lazy(load) } as Entry;
  })
  .filter((e): e is Entry => !!e)
  .sort((a, b) => a.n - b.n);


const CHOICE_KEY = 'seznik.studioLab.choice';
const isPage = (p: string | null): p is SitePage => SITE_PAGES.some((x) => x.id === p);
const frameUrl = (id: string, page: SitePage) => `/dev/studio-lab/${id}?page=${page}&embed=1${labQuery()}`;
const labQuery = () => (import.meta.env.DEV ? '' : '&lab=1');

class Boundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  componentDidCatch(e: unknown, info: ErrorInfo) {
    console.error('studio-lab variant crashed', e, info.componentStack);
  }
  render() {
    return this.state.error ? <div className="slab-crash">This variation crashed: {this.state.error}</div> : this.props.children;
  }
}

/* ------------------------------------------------------------------ gallery */

export function StudioLab() {
  const [choice, setChoice] = useState(() => localStorage.getItem(CHOICE_KEY));
  const [page, setPage] = useState<SitePage>('home');
  if (!labEnabled()) return <Navigate to="/" replace />;

  const pick = (id: string) => {
    localStorage.setItem(CHOICE_KEY, id);
    setChoice(id);
  };
  const byN = new Map(ENTRIES.map((e) => [e.n, e]));

  return (
    <div className="slab">
      <header className="slab-head">
        <div>
          <h1>Studio redesign · 10 directions</h1>
          <p>Each direction redesigns the signed-in app: Home, Create, Bills and Me. Open one to scroll it full screen; frames below are live.</p>
        </div>
        <div className="slab-tabs" role="tablist" aria-label="Page shown in the frames">
          {SITE_PAGES.map((p) => (
            <button key={p.id} role="tab" aria-selected={page === p.id} className={page === p.id ? 'on' : ''} onClick={() => setPage(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
      </header>

      <div className="slab-grid">
        {PLANNED.map(({ n, name }) => {
          const e = byN.get(n);
          const id = `s${n}`;
          return (
            <article key={n} className={`slab-card${choice === id ? ' picked' : ''}`}>
              <div className="slab-card-top">
                <span className="slab-num">{String(n).padStart(2, '0')}</span>
                <div>
                  <h2>{e?.meta.name ?? name}</h2>
                  <p>{e?.meta.idea ?? ''}</p>
                </div>
              </div>
              {e ? (
                <>
                  <div className="slab-frames">
                    <div className="slab-desk">
                      <iframe title={`${name} desktop`} src={frameUrl(id, page)} loading="lazy" />
                    </div>
                    <div className="slab-phone">
                      <iframe title={`${name} phone`} src={frameUrl(id, page)} loading="lazy" />
                    </div>
                  </div>
                  <div className="slab-actions">
                    {SITE_PAGES.map((p) => (
                      <Link key={p.id} to={`/dev/studio-lab/${id}?page=${p.id}${labQuery()}`} className="slab-btn">
                        Open {p.label}
                      </Link>
                    ))}
                    <button className={`slab-btn pick${choice === id ? ' on' : ''}`} onClick={() => pick(id)}>
                      {choice === id ? 'Picked ✓' : 'Pick this one'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="slab-wait">Not ready yet</div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ one variant */

export function StudioLabVariant() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const raw = params.get('page');
  const page: SitePage = isPage(raw) ? raw : 'home';
  const embed = params.get('embed') === '1';
  const idx = ENTRIES.findIndex((e) => e.id === id);
  const entry = ENTRIES[idx];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id, page]);

  if (!labEnabled()) return <Navigate to="/" replace />;
  if (!entry) return <div className="slab-crash">No variation “{id}” yet. <Link to="/dev/studio-lab">Back to the gallery</Link></div>;

  const go = (to: string, p: SitePage) => navigate(`/dev/studio-lab/${to}?page=${p}${embed ? '&embed=1' : ''}${labQuery()}`);
  const prev = ENTRIES[(idx - 1 + ENTRIES.length) % ENTRIES.length];
  const next = ENTRIES[(idx + 1) % ENTRIES.length];
  const { Comp } = entry;

  return (
    <>
      <Boundary key={`${id}-${page}`}>
        <Suspense fallback={<div className="slab-loading">Loading…</div>}>
          <Comp page={page} onNavigate={(p) => go(id, p)} />
        </Suspense>
      </Boundary>
      {!embed && (
        <nav className="slab-bar" aria-label="Lab">
          <Link to={`/dev/studio-lab${labQuery() ? '?lab=1' : ''}`} className="slab-bar-home" title="All directions">◫</Link>
          <button onClick={() => go(prev.id, page)} title="Previous direction">‹</button>
          <strong>
            {String(entry.n).padStart(2, '0')} · {entry.meta.name}
          </strong>
          <button onClick={() => go(next.id, page)} title="Next direction">›</button>
          <span className="slab-bar-sep" />
          {SITE_PAGES.map((p) => (
            <button key={p.id} className={p.id === page ? 'on' : ''} onClick={() => go(id, p.id)}>
              {p.label}
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
