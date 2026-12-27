/**
 * Phone app redesign lab (dev only, or any build with ?lab=1).
 *
 *   /dev/app-lab                     gallery: every direction as a live phone, switch the screen shown
 *   /dev/app-lab/:id?page=home       one direction in a big phone frame, with a toolbar to move around
 *   ...&embed=1                      bare 390 x 844 screen (what the frames load)
 *
 * Directions are folders A<n>-<Name>/index.tsx (see types.ts). A folder that isn't there yet shows as "not ready".
 */
import { Component, Suspense, lazy, useEffect, useState, type ComponentType, type ErrorInfo, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';

import { labEnabled } from '../site-lab/SiteLab';
import { APP_PAGES, type AppPage, type AppVariantMeta, type AppVariantProps } from './types';
import './app-lab.css';

const PLANNED: { n: number; name: string; idea: string }[] = [
  { n: 1, name: 'Desk Spaces', idea: 'Bottom tabs are the four desks people work at: Office, Legal, Study, Kids. A big print button sits in the middle.' },
  { n: 2, name: 'Ask & Make', idea: 'Home is one box: “What do you want to print?”. Type or tap a suggestion and the right tool opens, already filled.' },
  { n: 3, name: 'Paper Stack', idea: 'Your pages are real A4 sheets in a stack you swipe through. New pages slide in from a drawer.' },
  { n: 4, name: 'Printer First', idea: 'The printer is the home screen: live paper, battery and jobs, with things to print orbiting around it.' },
  { n: 5, name: 'My Profession', idea: 'Pick who you are (advocate, officer, teacher, student, parent) and the whole app rearranges around that work.' },
  { n: 6, name: 'Live Tiles', idea: 'A bento home of live tiles that move: printer, cloud sync, PDF tools, canvas, templates, print inbox.' },
  { n: 7, name: 'Floating Dock', idea: 'Almost no chrome. A floating dock and a radial create menu; the A4 page is always the star.' },
  { n: 8, name: 'Inbox & Timeline', idea: 'A timeline of everything: pages sent from the website or your AI, drafts, prints. Make new things from the feed.' },
  { n: 9, name: 'Icon Toolbox', idea: 'Big self-explaining animated icons in a toolbox grid. Each icon acts out what the tool does. Easy for everyone.' },
  { n: 10, name: 'Make · Print · Files', idea: 'Three modes at the top, each its own world: make a page, print anything, find your files.' },
];

type Mod = { default: ComponentType<AppVariantProps>; meta?: AppVariantMeta };
// Lazy only: the gallery never imports a direction itself (each loads in its own frame), so a half-written
// direction only breaks its own frame.
const FILES = import.meta.glob<Mod>('./A*/index.tsx');

interface Entry { id: string; n: number; meta: AppVariantMeta; Comp: ComponentType<AppVariantProps> }

const ENTRIES: Entry[] = Object.entries(FILES)
  .map(([path, load]) => {
    const m = /\/A(\d+)-([^/]+)\//.exec(path);
    if (!m) return null;
    const n = Number(m[1]);
    const plan = PLANNED.find((x) => x.n === n);
    const meta: AppVariantMeta = { id: `a${n}`, name: plan?.name ?? m[2], idea: plan?.idea ?? '' };
    return { id: `a${n}`, n, meta, Comp: lazy(load) } as Entry;
  })
  .filter((e): e is Entry => !!e)
  .sort((a, b) => a.n - b.n);

const CHOICE_KEY = 'seznik.appLab.choice';
const isPage = (p: string | null): p is AppPage => APP_PAGES.some((x) => x.id === p);
const labQuery = () => (import.meta.env.DEV ? '' : '&lab=1');
const frameUrl = (id: string, page: AppPage) => `/dev/app-lab/${id}?page=${page}&embed=1${labQuery()}`;

class Boundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  componentDidCatch(e: unknown, info: ErrorInfo) {
    console.error('app-lab direction crashed', e, info.componentStack);
  }
  render() {
    return this.state.error ? <div className="alab-crash">This direction crashed: {this.state.error}</div> : this.props.children;
  }
}

/* ------------------------------------------------------------------ gallery */

export function AppLab() {
  const [choice, setChoice] = useState(() => localStorage.getItem(CHOICE_KEY));
  const [page, setPage] = useState<AppPage>('home');
  if (!labEnabled()) return <Navigate to="/" replace />;

  const pick = (id: string) => {
    localStorage.setItem(CHOICE_KEY, id);
    setChoice(id);
  };
  const byN = new Map(ENTRIES.map((e) => [e.n, e]));

  return (
    <div className="alab">
      <header className="alab-head">
        <div>
          <h1>Seznik A4 app · 10 directions</h1>
          <p>Each direction restructures the phone app: pages, sections, navigation and live icons that act out what they do. Tap inside a phone to use it; open one to see it big.</p>
        </div>
        <div className="alab-tabs" role="tablist" aria-label="Screen shown in the phones">
          {APP_PAGES.map((p) => (
            <button key={p.id} role="tab" aria-selected={page === p.id} className={page === p.id ? 'on' : ''} onClick={() => setPage(p.id)} title={p.hint}>
              {p.label}
            </button>
          ))}
        </div>
      </header>

      <div className="alab-grid">
        {PLANNED.map(({ n, name, idea }) => {
          const e = byN.get(n);
          const id = `a${n}`;
          return (
            <article key={n} className={`alab-card${choice === id ? ' picked' : ''}`}>
              <div className="alab-card-top">
                <span className="alab-num">{String(n).padStart(2, '0')}</span>
                <div>
                  <h2>{e?.meta.name ?? name}</h2>
                  <p>{e?.meta.idea || idea}</p>
                </div>
              </div>
              {e ? (
                <>
                  <div className="alab-phone">
                    <iframe title={`${name}, ${page}`} src={frameUrl(id, page)} loading="lazy" />
                  </div>
                  <div className="alab-actions">
                    <Link to={`/dev/app-lab/${id}?page=${page}${labQuery()}`} className="alab-btn">
                      Open big
                    </Link>
                    <button className={`alab-btn pick${choice === id ? ' on' : ''}`} onClick={() => pick(id)}>
                      {choice === id ? 'Picked ✓' : 'Pick this one'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="alab-wait">Not ready yet</div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ one direction */

export function AppLabVariant() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const raw = params.get('page');
  const page: AppPage = isPage(raw) ? raw : 'home';
  const embed = params.get('embed') === '1';
  const idx = ENTRIES.findIndex((e) => e.id === id);
  const entry = ENTRIES[idx];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id, page]);

  if (!labEnabled()) return <Navigate to="/" replace />;
  if (!entry) return <div className="alab-crash">No direction “{id}” yet. <Link to={`/dev/app-lab${labQuery() ? '?lab=1' : ''}`}>Back to the gallery</Link></div>;

  const go = (to: string, p: AppPage) => navigate(`/dev/app-lab/${to}?page=${p}${embed ? '&embed=1' : ''}${labQuery()}`);
  const prev = ENTRIES[(idx - 1 + ENTRIES.length) % ENTRIES.length];
  const next = ENTRIES[(idx + 1) % ENTRIES.length];
  const { Comp } = entry;

  const screen = (
    <Boundary key={`${id}-${page}`}>
      <Suspense fallback={<div className="alab-loading">Loading…</div>}>
        <Comp page={page} onNavigate={(p) => go(id, p)} />
      </Suspense>
    </Boundary>
  );

  if (embed) return <div className="alab-screen">{screen}</div>;

  return (
    <div className="alab-stage">
      <div className="alab-device">
        <div className="alab-screen">{screen}</div>
      </div>
      <nav className="alab-bar" aria-label="Lab">
        <Link to={`/dev/app-lab${labQuery() ? '?lab=1' : ''}`} className="alab-bar-home" title="All directions">◫</Link>
        <button onClick={() => go(prev.id, page)} title="Previous direction">‹</button>
        <strong>
          {String(entry.n).padStart(2, '0')} · {entry.meta.name}
        </strong>
        <button onClick={() => go(next.id, page)} title="Next direction">›</button>
        <span className="alab-bar-sep" />
        {APP_PAGES.map((p) => (
          <button key={p.id} className={p.id === page ? 'on' : ''} onClick={() => go(id, p.id)} title={p.hint}>
            {p.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
