/**
 * Website redesign lab (dev only, or any build with ?lab=1).
 *
 *   /dev/site-lab                       gallery: every variation, live desktop + phone frames, pick one
 *   /dev/site-lab/:id?page=home         one variation full screen with a small floating toolbar
 *   ...&embed=1                         bare variation (what the gallery frames load)
 *
 * Variations are folders V<n>-<Name>/index.tsx (see types.ts). A folder that is not there yet shows as "not ready".
 */
import { Component, Suspense, lazy, useEffect, useState, type ComponentType, type ErrorInfo, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';

import './site-lab.css';
import { SITE_PAGES, type SitePage, type VariantMeta, type VariantProps } from './types';

export function labEnabled() {
  return import.meta.env.DEV || new URLSearchParams(window.location.search).get('lab') === '1';
}

const PLANNED: { n: number; name: string; idea: string }[] = [
  { n: 1, name: 'Paper Editorial', idea: 'Magazine layout where every section is an A4 sheet that stacks and turns as you scroll.' },
  { n: 2, name: 'Thermal Receipt', idea: 'Sections print out line by line, like paper feeding from the printer head.' },
  { n: 3, name: 'Bento', idea: 'Rounded bento cards, each a small live demo of the product.' },
  { n: 4, name: 'Dark Studio', idea: 'Dark and cinematic; the A4 Lite lit like a hero product, with a scroll story.' },
  { n: 5, name: 'Blueprint', idea: 'Technical drawing: lines draw themselves, with spec callouts around the printers.' },
  { n: 6, name: 'Bazaar Bright', idea: 'Warm and local, for Indian shop owners, with Hindi/English touches and GST stories.' },
  { n: 7, name: 'Scrollytelling', idea: 'One pinned scene: a bill is typed, syncs, prints in another city, then the AI makes one.' },
  { n: 8, name: 'Swiss Kinetic', idea: 'Strict grid and huge type; words slide, mask and reveal as you scroll.' },
  { n: 9, name: 'Playful Pop', idea: 'Colourful and bouncy; leads with kids worksheets, study sheets and stickers.' },
  { n: 10, name: 'Connected Network', idea: 'A map of India with print jobs flying between cities; cloud and your-own-AI first.' },
  { n: 11, name: 'Every Desk', idea: 'Audience first: pick Government office, Advocate, Police, Student, Kids or Shop and the hero, the live app screen and the use cases re-theme for you.' },
  { n: 12, name: 'The Story Reel', idea: 'Leads with a short product film: four chapters (advocate at court, student at night, officer on patrol, kid’s worksheet) played out as live app screens and a printer feeding paper, then crisp feature rows.' },
  { n: 13, name: 'Field Kit', idea: 'The portable printer as a professional field tool: a tilting printer close-up, a field reel of police, court, camp and hostel jobs, a spec strip and a rugged charcoal look.' },
  { n: 14, name: 'Any File → Paper', idea: 'Converter and PDF-editor first: drag a file onto an A4 page, it converts, gets signed and stamped, and prints. Then Canvas templates and a story to watch.' },
  { n: 15, name: 'Classroom to Courtroom', idea: 'Editorial and warm: persona chapters you swipe across, Kids to Police, each with its app screen and its printed page.' },
  { n: 16, name: 'Pro Minimal', idea: 'Premium hardware-brand style: a huge printer that turns on scroll, a pinned screen that changes per feature, specs and a framed story.' },
];

type Mod = { default: ComponentType<VariantProps>; meta?: VariantMeta };
// Lazy only: the gallery never imports a variation itself (each one loads inside its own frame), so a
// variation that is half-written or broken only breaks its own frame, not the whole gallery.
const FILES = import.meta.glob<Mod>('./V*/index.tsx');

interface Entry { id: string; n: number; meta: VariantMeta; Comp: ComponentType<VariantProps> }

const ENTRIES: Entry[] = Object.entries(FILES)
  .map(([path, load]) => {
    const m = /\/V(\d+)-([^/]+)\//.exec(path);
    if (!m) return null;
    const n = Number(m[1]);
    const plan = PLANNED.find((x) => x.n === n);
    const meta: VariantMeta = { id: `v${n}`, name: plan?.name ?? m[2], idea: plan?.idea ?? '' };
    return { id: `v${n}`, n, meta, Comp: lazy(load) } as Entry;
  })
  .filter((e): e is Entry => !!e)
  .sort((a, b) => a.n - b.n);


const CHOICE_KEY = 'seznik.siteLab.choice';
const isPage = (p: string | null): p is SitePage => SITE_PAGES.some((x) => x.id === p);
const frameUrl = (id: string, page: SitePage) => `/dev/site-lab/${id}?page=${page}&embed=1${labQuery()}`;
const labQuery = () => (import.meta.env.DEV ? '' : '&lab=1');

class Boundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  componentDidCatch(e: unknown, info: ErrorInfo) {
    console.error('site-lab variant crashed', e, info.componentStack);
  }
  render() {
    return this.state.error ? <div className="slab-crash">This variation crashed: {this.state.error}</div> : this.props.children;
  }
}

/* ------------------------------------------------------------------ gallery */

export function SiteLab() {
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
          <h1>Website redesign · 10 directions</h1>
          <p>Each direction redesigns Home, Features and Printers. Open one to scroll it full screen; frames below are live.</p>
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
          const id = `v${n}`;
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
                      <Link key={p.id} to={`/dev/site-lab/${id}?page=${p.id}${labQuery()}`} className="slab-btn">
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

export function SiteLabVariant() {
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
  if (!entry) return <div className="slab-crash">No variation “{id}” yet. <Link to="/dev/site-lab">Back to the gallery</Link></div>;

  const go = (to: string, p: SitePage) => navigate(`/dev/site-lab/${to}?page=${p}${embed ? '&embed=1' : ''}${labQuery()}`);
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
          <Link to={`/dev/site-lab${labQuery() ? '?lab=1' : ''}`} className="slab-bar-home" title="All directions">◫</Link>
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
