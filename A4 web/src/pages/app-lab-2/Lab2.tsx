/**
 * Phone app design lab, round 2 (dev only, or any build with ?lab=1). Same viewer as round 1.
 *
 *   /dev/app-lab-2-2                   gallery: every design as a live phone, switch the screen shown
 *   /dev/app-lab-2-2/:id?page=home     one design in a big phone frame, with a toolbar to move around
 *   ...&embed=1                      bare 390 x 844 screen (what the frames load)
 *
 * Designs are folders B<n>-<Name>/index.tsx (see types.ts). Every design keeps the app's real nav dock.
 */
import { Component, Suspense, lazy, useEffect, useState, type ComponentType, type ErrorInfo, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';

import { labEnabled } from '../site-lab/SiteLab';
import { LAB_PAGES as APP_PAGES, type LabPage as AppPage, type LabProps as AppVariantProps } from './types';
import '../app-lab/app-lab.css';
import './shared/shared.css';

interface AppVariantMeta { id: string; name: string; idea: string }

const PLANNED: { n: number; name: string; idea: string }[] = [
  { n: 1, name: 'Search First', idea: 'Like Canva and Adobe Express: greeting, printer chip and a big search bar on top, quick chips, then Continue editing, top tools, spaces and templates.' },
  { n: 2, name: 'Printer Card', idea: 'Like a banking app: one rich brand card on top shows your printer, battery, paper and cloud, with four big actions under it. Clean sections below.' },
  { n: 3, name: 'Today', idea: 'Like the App Store Today tab: date and a large title, a featured story card, curated collections and tips. Feels premium and editorial.' },
  { n: 4, name: 'Workspace', idea: 'Like Notion and Google Drive: a compact pro top bar with a desk switcher (Legal, Study, Office), search, and a dense, tidy file list. Built for offices.' },
  { n: 5, name: 'Collapsing Hero', idea: 'A deep green hero with a live printer animation that shrinks into a slim header as you scroll, like Apple Music. Light cards below.' },
  { n: 6, name: 'Smart Desk', idea: 'Like Microsoft 365: a greeting and smart cards for what needs you now (pages waiting, low paper), your AI connection, tools and templates for your work.' },
];

type Mod = { default: ComponentType<AppVariantProps>; meta?: AppVariantMeta };
// Lazy only: the gallery never imports a direction itself (each loads in its own frame), so a half-written
// direction only breaks its own frame.
const FILES = import.meta.glob<Mod>('./B*/index.tsx');

interface Entry { id: string; n: number; meta: AppVariantMeta; Comp: ComponentType<AppVariantProps> }

const ENTRIES: Entry[] = Object.entries(FILES)
  .map(([path, load]) => {
    const m = /\/B(\d+)-([^/]+)\//.exec(path);
    if (!m) return null;
    const n = Number(m[1]);
    const plan = PLANNED.find((x) => x.n === n);
    const meta: AppVariantMeta = { id: `b${n}`, name: plan?.name ?? m[2], idea: plan?.idea ?? '' };
    return { id: `b${n}`, n, meta, Comp: lazy(load) } as Entry;
  })
  .filter((e): e is Entry => !!e)
  .sort((a, b) => a.n - b.n);

const CHOICE_KEY = 'seznik.appLab2.choice';
const isPage = (p: string | null): p is AppPage => APP_PAGES.some((x) => x.id === p);
const labQuery = () => (import.meta.env.DEV ? '' : '&lab=1');
const frameUrl = (id: string, page: AppPage) => `/dev/app-lab-2/${id}?page=${page}&embed=1${labQuery()}`;

class Boundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  componentDidCatch(e: unknown, info: ErrorInfo) {
    console.error('app-lab-2 design crashed', e, info.componentStack);
  }
  render() {
    return this.state.error ? <div className="alab-crash">This design crashed: {this.state.error}</div> : this.props.children;
  }
}

/* ------------------------------------------------------------------ gallery */

export function AppLab2() {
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
          <h1>Seznik A4 app · round 2</h1>
          <p>Six home screens based on what leading apps do, each with a professional header and its own sections. The bottom nav bar is your current one in every design. Tap inside a phone to use it; open one to see it big.</p>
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
          const id = `b${n}`;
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
                    <Link to={`/dev/app-lab-2/${id}?page=${page}${labQuery()}`} className="alab-btn">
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

export function AppLab2Variant() {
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
  if (!entry) return <div className="alab-crash">No design “{id}” yet. <Link to={`/dev/app-lab-2${labQuery() ? '?lab=1' : ''}`}>Back to the gallery</Link></div>;

  const go = (to: string, p: AppPage) => navigate(`/dev/app-lab-2/${to}?page=${p}${embed ? '&embed=1' : ''}${labQuery()}`);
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
        <Link to={`/dev/app-lab-2${labQuery() ? '?lab=1' : ''}`} className="alab-bar-home" title="All designs">◫</Link>
        <button onClick={() => go(prev.id, page)} title="Previous design">‹</button>
        <strong>
          {String(entry.n).padStart(2, '0')} · {entry.meta.name}
        </strong>
        <button onClick={() => go(next.id, page)} title="Next design">›</button>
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
