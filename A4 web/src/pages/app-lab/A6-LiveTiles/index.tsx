/**
 * A6 "Live Tiles": home is a bento of live tiles that show real state and move: the printer (battery, paper),
 * cloud sync (arrows pulse, last synced), the print inbox (pages from your AI), PDF tools, Canvas, Templates.
 * Tiles expand into screens with shared-layout motion. "Make" groups everything by what you start from.
 * Dark theme, thin-line icons with green accents. Floating pill navigation.
 */
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';

import type { AppPage, AppVariantMeta, AppVariantProps } from '../types';
import { GROUPS, SECTIONS, TEMPLATES, type Section, type Tone } from './content';
import {
  LBattery, LCloud, LCompress, LConvert, LGlyph, LG, LHome, LInbox, LLock, LMake, LMe, LMerge, LOcr,
  LPrinter, LScan, LStamp, LTemplates, type CloudState,
} from './icons';
import { MeScreen, PrintScreen, ToolScreen } from './screens';
import { Press, StatusBar, toneVars, TONES } from './ui';
import './a6.css';

export const meta: AppVariantMeta = {
  id: 'a6',
  name: 'Live Tiles',
  idea: 'A dark bento home of live tiles that show real state: printer battery and paper, cloud sync, pages from your AI. Tap a tile and it grows into its screen.',
};

type Nav = (p: AppPage) => void;

/* ------------------------------------------------------------------ nav */

const TABS: { id: AppPage; label: string; Icon: (p: { play?: boolean; size?: number }) => ReactNode }[] = [
  { id: 'home', label: 'Home', Icon: LHome },
  { id: 'create', label: 'Make', Icon: LMake },
  { id: 'print', label: 'Print', Icon: (p) => <LPrinter {...p} /> },
  { id: 'me', label: 'Me', Icon: LMe },
];

function NavPill({ page, nav }: { page: AppPage; nav: Nav }) {
  return (
    <nav className="a6-nav" aria-label="Main">
      <LayoutGroup id="a6-nav">
        {TABS.map((t) => {
          const on = page === t.id;
          return (
            <Press key={t.id} className={`a6-nav-btn${on ? ' on' : ''}`} onClick={() => nav(t.id)} label={t.label} shot={`nav-${t.id}`}>
              {on && <motion.span layoutId="a6-nav-pill" className="a6-nav-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <t.Icon size={24} play={on} />
              <AnimatePresence initial={false}>
                {on && (
                  <motion.span className="a6-nav-label" initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 'auto' }} exit={{ opacity: 0, width: 0 }}>
                    {t.label}
                  </motion.span>
                )}
              </AnimatePresence>
              {t.id === 'print' && !on && <span className="a6-nav-dot">2</span>}
            </Press>
          );
        })}
      </LayoutGroup>
    </nav>
  );
}

/* ----------------------------------------------------------- mini pages */

export function MiniTpl({ kind, tone }: { kind: string; tone: Tone }) {
  const c = TONES[tone];
  return (
    <span className={`a6-mini ${kind}`} style={{ ['--m' as string]: c.acc, ['--mb' as string]: c.bg }}>
      {kind === 'receipt' && (
        <>
          <i className="hd" />
          <em />
          <em className="s" />
          <b>₹ 12,500</b>
          <em />
          <i className="box" />
        </>
      )}
      {kind === 'bio' && (
        <>
          <i className="ph" />
          <i className="hd c" />
          <em />
          <em />
          <em className="s" />
          <em />
        </>
      )}
      {kind === 'grid' && (
        <>
          <i className="hd" />
          <span className="gr">
            {Array.from({ length: 24 }, (_, k) => (
              <i key={k} className={k % 5 === 0 ? 'f' : ''} />
            ))}
          </span>
        </>
      )}
      {kind === 'letter' && (
        <>
          <i className="hd" />
          <em className="s" />
          <em />
          <em />
          <em />
          <em className="s" />
        </>
      )}
      {kind === 'trace' && <span className="tr">अ</span>}
    </span>
  );
}

/* ------------------------------------------------------------------ home */

type TileId = 'printer' | 'cloud' | 'inbox' | 'templates';
const TILE_TONE: Record<TileId, Tone> = { printer: 'green', cloud: 'sky', inbox: 'sun', templates: 'mint' };

const INBOX = [
  { title: 'Notice to tenant, Flat 3B', from: 'Claude', pages: 1, when: '8 min ago' },
  { title: 'Class 5 worksheet · Fractions', from: 'ChatGPT', pages: 1, when: '25 min ago' },
];

function useCloudCycle() {
  const [cloud, setCloud] = useState<CloudState>('synced');
  const [ago, setAgo] = useState('2 min ago');
  useEffect(() => {
    let t = 0;
    const i = window.setInterval(() => {
      setCloud('syncing');
      t = window.setTimeout(() => {
        setCloud('synced');
        setAgo('just now');
      }, 2200);
    }, 7000);
    return () => {
      clearInterval(i);
      clearTimeout(t);
    };
  }, []);
  return [cloud, ago, setCloud, setAgo] as const;
}

const PDF_CYCLE = [
  { Icon: LConvert, name: 'Word to PDF' },
  { Icon: LMerge, name: 'Merge' },
  { Icon: LCompress, name: 'Compress' },
  { Icon: LOcr, name: 'OCR' },
];

function useTick(n: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((x) => (x + 1) % n), ms);
    return () => clearInterval(t);
  }, [n, ms]);
  return i;
}

function Sheet({ id, onClose, children }: { id: string; onClose: () => void; children: ReactNode }) {
  return (
    <>
      <motion.div className="a6-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div layoutId={id} className="a6-sheet" style={{ borderRadius: 32 }} transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
        <motion.div className="a6-sheet-in" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.16, duration: 0.25 } }} exit={{ opacity: 0, transition: { duration: 0.08 } }}>
          <button type="button" className="a6-sheet-x" onClick={onClose} aria-label="Close" data-shot="sheet-close">
            <LGlyph d={LG.close} />
          </button>
          {children}
        </motion.div>
      </motion.div>
    </>
  );
}

function Home({ nav }: { nav: Nav }) {
  const [open, setOpen] = useState<TileId | null>(null);
  const [cloud, ago, setCloud, setAgo] = useCloudCycle();
  const [offline, setOffline] = useState(false);
  const pdf = useTick(PDF_CYCLE.length, 2200);
  const P = PDF_CYCLE[pdf];
  const cloudShown: CloudState = offline ? 'offline' : cloud;

  const syncNow = () => {
    if (offline) return;
    setCloud('syncing');
    setTimeout(() => {
      setCloud('synced');
      setAgo('just now');
    }, 1800);
  };
  const tile = (id: TileId) => ({ layoutId: `a6-tile-${id}`, onClick: () => setOpen(id), style: { ...toneVars(TILE_TONE[id]), borderRadius: 26 }, shot: `tile-${id}` });

  return (
    <>
      <div className="a6-scroll">
        <header className="a6-head">
          <div>
            <small>Sat, 26 Dec · शुभ संध्या</small>
            <h1>Good evening, Meera</h1>
          </div>
          <Press className="a6-av" onClick={() => nav('me')} label="Me">
            MS
          </Press>
        </header>
        <Press className="a6-search" onClick={() => nav('create')}>
          <LGlyph d={LG.search} size={18} />
          <span>Search 108 templates, 41 PDF tools…</span>
        </Press>

        <div className="a6-bento">
          {/* printer */}
          <Press className="a6-tile printer tall" {...tile('printer')}>
            <span className="a6-tile-top">
              <b>A4 HD</b>
              <span className="a6-live">
                <i /> Ready
              </span>
            </span>
            <span className="a6-printer-art">
              <LPrinter size={92} play />
            </span>
            <span className="a6-meter">
              <span>
                <LBattery level={0.76} size={20} /> 76%
              </span>
              <span className="a6-meter-bar">
                <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: 0.76 }} transition={{ duration: 1.4, ease: [0.2, 0.8, 0.2, 1] }} />
              </span>
            </span>
            <span className="a6-paper-row">
              <span className="a6-sheets">
                {[0, 1, 2].map((k) => (
                  <motion.i key={k} animate={{ y: [0, -3, 0] }} transition={{ duration: 1.6, repeat: Infinity, delay: k * 0.2 }} />
                ))}
              </span>
              Paper in · A4
            </span>
          </Press>

          {/* cloud */}
          <Press className="a6-tile cloud" {...tile('cloud')}>
            <span className="a6-cloud-art">
              {cloudShown === 'syncing' && <motion.span className="a6-pulse" animate={{ scale: [0.8, 1.6], opacity: [0.5, 0] }} transition={{ duration: 1.2, repeat: Infinity }} />}
              <LCloud state={cloudShown} size={42} />
            </span>
            <b>{offline ? 'This phone only' : cloudShown === 'syncing' ? 'Syncing 3 pages' : 'Synced'}</b>
            <small>{offline ? 'Not uploading' : cloudShown === 'syncing' ? 'with seznik.in…' : ago}</small>
          </Press>

          {/* inbox */}
          <Press className="a6-tile inbox" {...tile('inbox')}>
            <span className="a6-stack">
              {[0, 1].map((k) => (
                <motion.i key={k} initial={{ y: -30, opacity: 0, rotate: 0 }} animate={{ y: [-30, k * 5, k * 5], opacity: [0, 1, 1], rotate: k ? 6 : -4 }} transition={{ duration: 3, repeat: Infinity, delay: k * 0.35, times: [0, 0.25, 1] }}>
                  <em />
                  <em />
                </motion.i>
              ))}
              <span className="a6-stack-n">2</span>
            </span>
            <b>pages from your AI</b>
            <small>Claude · ChatGPT</small>
          </Press>

          {/* make a document */}
          <Press className="a6-tile doc wide" onClick={() => nav('tool')} style={{ ...toneVars('lilac'), borderRadius: 26 }} shot="tile-doc">
            <span className="a6-doc-t">
              <small>Legal & government · 22</small>
              <b>Address affidavit</b>
              <span>Fill 8 boxes, see the real A4 page, print.</span>
              <em>
                Start <LGlyph d={LG.chev} size={14} />
              </em>
            </span>
            <span className="a6-doc-page">
              <i className="h" />
              {[0, 1, 2, 3, 4].map((k) => (
                <motion.em key={k} style={{ originX: 0 }} animate={{ scaleX: [0, 1, 1, 0] }} transition={{ duration: 4, repeat: Infinity, times: [k * 0.08, k * 0.08 + 0.14, 0.9, 1] }} />
              ))}
              <motion.span className="seal" animate={{ scale: [0, 0, 1.3, 1, 1], opacity: [0, 0, 1, 1, 0], rotate: -14 }} transition={{ duration: 4, repeat: Infinity, times: [0, 0.55, 0.62, 0.68, 1] }}>
                <LStamp size={22} />
              </motion.span>
            </span>
          </Press>

          {/* pdf */}
          <Press className="a6-tile pdf" onClick={() => nav('create')} style={{ ...toneVars('peach'), borderRadius: 26 }}>
            <span className="a6-pdf-art">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={pdf} initial={{ y: 26, opacity: 0, rotate: -10 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ y: -26, opacity: 0, rotate: 10 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}>
                  <P.Icon size={40} play />
                </motion.span>
              </AnimatePresence>
            </span>
            <b>41 PDF tools</b>
            <AnimatePresence mode="wait" initial={false}>
              <motion.small key={pdf} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                {P.name}
              </motion.small>
            </AnimatePresence>
          </Press>

          {/* canvas */}
          <Press className="a6-tile canvas" onClick={() => nav('create')} style={{ ...toneVars('dark'), borderRadius: 26 }}>
            <span className="a6-canvas-art">
              <motion.i className="c" animate={{ x: [0, 46, 20, 0], y: [0, 10, 34, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} />
              <motion.i className="s" animate={{ rotate: [0, 90, 180], x: [0, -20, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }} />
              <motion.i className="t" animate={{ y: [0, -12, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }} />
              <span className="cursor" />
            </span>
            <b>Canvas</b>
            <small>Design any page</small>
          </Press>

          {/* templates */}
          <Press className="a6-tile tpl wide" {...tile('templates')}>
            <span className="a6-tile-top">
              <b>
                <LTemplates size={22} /> Templates
              </b>
              <span className="a6-count">108 · 50 Plus</span>
            </span>
            <span className="a6-marquee">
              <motion.span className="a6-marquee-in" animate={{ x: [0, -372] }} transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}>
                {[...TEMPLATES, ...TEMPLATES].map((t, k) => (
                  <span key={k} className="a6-mq-item">
                    <MiniTpl kind={t.kind} tone={t.tone} />
                    {t.plus && (
                      <span className="a6-plus-badge">
                        <LLock size={12} /> Plus
                      </span>
                    )}
                  </span>
                ))}
              </motion.span>
            </span>
          </Press>

          {/* small tools */}
          <Press className="a6-tile a6-sm" onClick={() => nav('create')} style={{ ...toneVars('dark'), borderRadius: 22 }}>
            <LOcr size={28} play />
            <span>
              <b>Text from photo</b>
              <small>English · हिन्दी</small>
            </span>
          </Press>
          <Press className="a6-tile a6-sm" onClick={() => nav('create')} style={{ ...toneVars('dark'), borderRadius: 22 }}>
            <LScan size={28} play />
            <span>
              <b>Scan & sign</b>
              <small>Camera to A4</small>
            </span>
          </Press>
          <Press className="a6-tile shop wide" onClick={() => nav('me')} style={{ ...toneVars('sun'), borderRadius: 22 }}>
            <span>
              <b>Long-life paper</b>
              <small>Thermal prints fade. For papers that must last.</small>
            </span>
            <em>Shop</em>
          </Press>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <Sheet key={open} id={`a6-tile-${open}`} onClose={() => setOpen(null)}>
            <div className="a6-sheet-tone" style={toneVars(TILE_TONE[open])}>
              {open === 'printer' && (
                <>
                  <small className="a6-sh-k">Your printer</small>
                  <h2>Seznik A4 HD</h2>
                  <div className="a6-sh-printer">
                    <LPrinter size={130} play />
                  </div>
                  <div className="a6-sh-stats">
                    <span>
                      <LBattery level={0.76} size={26} />
                      <b>76%</b>
                      <small>about 140 pages</small>
                    </span>
                    <span>
                      <LInbox count={2} size={26} />
                      <b>2 waiting</b>
                      <small>from your AI</small>
                    </span>
                  </div>
                  <ul className="a6-sh-list">
                    <li>
                      <span>Paper</span>
                      <b>A4 thermal · loaded</b>
                    </li>
                    <li>
                      <span>Darkness</span>
                      <b>Normal</b>
                    </li>
                    <li>
                      <span>Bluetooth</span>
                      <b>Connected · 2 m</b>
                    </li>
                    <li>
                      <span>Firmware</span>
                      <b>2.4 · up to date</b>
                    </li>
                  </ul>
                  <Press className="a6-btn light" onClick={() => nav('print')} shot="sheet-print">
                    <LPrinter size={22} /> Open printing
                  </Press>
                </>
              )}
              {open === 'cloud' && (
                <>
                  <small className="a6-sh-k">Cloud sync</small>
                  <h2>{offline ? 'This phone only' : cloudShown === 'syncing' ? 'Syncing…' : `Synced ${ago}`}</h2>
                  <div className="a6-sh-cloud">
                    <LCloud state={cloudShown} size={110} />
                  </div>
                  <div className="a6-sh-store">
                    <span>
                      <b>12.4 MB</b> used · 38 pages
                    </span>
                    <span className="a6-sh-bar">
                      <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: 0.062 }} transition={{ duration: 0.8 }} />
                    </span>
                    <small>Plus gives you 200 MB</small>
                  </div>
                  <ul className="a6-sh-list">
                    <li>
                      <span>
                        <LGlyph d={LG.phone} size={18} /> This phone
                      </span>
                      <b>Pixel 7 · now</b>
                    </li>
                    <li>
                      <span>
                        <LGlyph d={LG.laptop} size={18} /> seznik.in
                      </span>
                      <b>Chrome · laptop · {ago}</b>
                    </li>
                    <li>
                      <span>Keep pages on this phone only</span>
                      <button type="button" role="switch" aria-checked={offline} className={`a6-switch${offline ? ' on' : ''}`} onClick={() => setOffline((o) => !o)}>
                        <motion.i layout />
                      </button>
                    </li>
                  </ul>
                  <Press className="a6-btn dark" onClick={syncNow} disabled={offline}>
                    <LCloud state={offline ? 'offline' : 'syncing'} size={22} /> {offline ? 'Sync is off' : 'Sync now'}
                  </Press>
                </>
              )}
              {open === 'inbox' && (
                <>
                  <small className="a6-sh-k">Print inbox</small>
                  <h2>2 pages from your AI</h2>
                  <div className="a6-sh-inbox">
                    {INBOX.map((x, k) => (
                      <motion.div key={x.title} className="a6-sh-in" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + k * 0.1 }}>
                        <span className="a6-from">{x.from}</span>
                        <span>
                          <b>{x.title}</b>
                          <small>
                            {x.pages} {x.pages > 1 ? 'pages' : 'page'} · {x.when}
                          </small>
                        </span>
                        <Press className="a6-mini-btn" onClick={() => nav('print')}>
                          Print
                        </Press>
                      </motion.div>
                    ))}
                  </div>
                  <p className="a6-sh-p">Pages come from your AI and from seznik.in. They wait here until you print.</p>
                  <div className="a6-sh-src">
                    {[
                      ['Claude', true],
                      ['ChatGPT', true],
                      ['Gemini', false],
                      ['Cursor', false],
                      ['seznik.in', true],
                    ].map(([n, on]) => (
                      <span key={String(n)} className={on ? 'on' : ''}>
                        <i />
                        {n}
                      </span>
                    ))}
                  </div>
                  <div className="a6-sh-how">
                    <b>Try it</b>
                    <span>Ask your AI: “Make a rent receipt for Flat 3B and send it to my Seznik.”</span>
                  </div>
                  <Press className="a6-btn dark" onClick={() => nav('print')}>
                    <LPrinter size={22} /> Print both pages
                  </Press>
                </>
              )}
              {open === 'templates' && (
                <>
                  <small className="a6-sh-k">Templates</small>
                  <h2>108 ready pages</h2>
                  <div className="a6-sh-tpls">
                    {TEMPLATES.map((t, k) => (
                      <motion.button type="button" key={t.name} className="a6-sh-tpl" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + k * 0.05 }} onClick={() => (t.plus ? undefined : nav('create'))}>
                        <MiniTpl kind={t.kind} tone={t.tone} />
                        {t.plus && (
                          <span className="a6-plus-badge">
                            <LLock size={12} /> Plus
                          </span>
                        )}
                        <b>{t.name}</b>
                      </motion.button>
                    ))}
                  </div>
                  <div className="a6-sh-cats">
                    {[
                      ['Office', 28],
                      ['Legal', 22],
                      ['Study', 24],
                      ['Kids', 18],
                      ['Shop', 16],
                    ].map(([n, c]) => (
                      <span key={String(n)}>
                        {n} <b>{c}</b>
                      </span>
                    ))}
                  </div>
                  <p className="a6-sh-p">50 Plus templates unlock with Seznik Plus, coming soon. Every preview is the real page.</p>
                  <Press className="a6-btn dark" onClick={() => nav('create')}>
                    <LTemplates size={22} /> See all 108
                  </Press>
                </>
              )}
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </>
  );
}

/* ------------------------------------------------------------------ make */

function Make({ nav }: { nav: Nav }) {
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const ql = q.trim().toLowerCase();
  const sec = SECTIONS.find((s) => s.id === open);
  const results = ql ? SECTIONS.flatMap((s) => s.items.filter((i) => i.name.toLowerCase().includes(ql) || i.hint.toLowerCase().includes(ql)).map((i) => ({ i, s }))) : [];

  const secTile = (s: Section) => (
    <Press key={s.id} layoutId={`a6-sec-${s.id}`} className={`a6-sec${s.wide ? ' wide' : ''}`} onClick={() => setOpen(s.id)} style={{ ...toneVars(s.tone), borderRadius: 24 }} shot={`sec-${s.id}`}>
      <span className="a6-sec-ic">
        <s.Icon size={s.wide ? 34 : 28} />
      </span>
      <b>{s.name}</b>
      <small>{s.count}</small>
      {s.wide && (
        <span className="a6-sec-peek">
          {s.items.slice(0, 3).map((i) => (
            <em key={i.name}>{i.name}</em>
          ))}
        </span>
      )}
    </Press>
  );

  return (
    <>
      <div className="a6-scroll">
        <header className="a6-head">
          <div>
            <small>Everything in the app</small>
            <h1>Make</h1>
          </div>
        </header>
        <label className="a6-search field">
          <LGlyph d={LG.search} size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="affidavit, receipt, merge, tracing…" />
          {q && (
            <button type="button" onClick={() => setQ('')} aria-label="Clear">
              <LGlyph d={LG.close} size={16} />
            </button>
          )}
        </label>

        {ql ? (
          <div className="a6-results">
            <p className="a6-group">{results.length ? `${results.length} found` : `Nothing for “${q}”`}</p>
            {results.map(({ i, s }) => (
              <Press key={`${s.id}-${i.name}`} className="a6-item" onClick={() => (i.demo ? nav('tool') : setOpen(s.id))} style={toneVars('dark')}>
                <span className="a6-item-ic" style={toneVars(s.tone)}>
                  <s.Icon size={20} />
                </span>
                <span>
                  <b>{i.name}</b>
                  <small>
                    {s.name} · {i.hint}
                  </small>
                </span>
              </Press>
            ))}
          </div>
        ) : (
          GROUPS.map((g) => (
            <section key={g}>
              <p className="a6-group">{g}</p>
              <div className="a6-secs">{SECTIONS.filter((s) => s.group === g).map(secTile)}</div>
            </section>
          ))
        )}
        <p className="a6-foot">
          <LCloud state="synced" size={18} /> Drafts sync with seznik.in
        </p>
      </div>

      <AnimatePresence>
        {sec && (
          <Sheet key={sec.id} id={`a6-sec-${sec.id}`} onClose={() => setOpen(null)}>
            <div className="a6-sheet-tone" style={toneVars(sec.tone)}>
              <div className="a6-sh-head">
                <span className="a6-sec-ic big">
                  <sec.Icon size={36} play />
                </span>
                <div>
                  <small className="a6-sh-k">{sec.group}</small>
                  <h2>{sec.name}</h2>
                  <small className="a6-sh-c">{sec.count}</small>
                </div>
              </div>
              <div className="a6-sh-items">
                {sec.items.map((i, k) => {
                  const Ic = i.Icon;
                  return (
                    <motion.div key={i.name} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 + k * 0.03 }}>
                      <Press className={`a6-sh-item${i.demo ? ' demo' : ''}`} onClick={() => (i.demo ? nav('tool') : undefined)} shot={i.demo ? 'open-affidavit' : undefined}>
                        <span className="a6-sh-item-ic">{Ic ? <Ic size={22} /> : <sec.Icon size={22} />}</span>
                        <span>
                          <b>{i.name}</b>
                          <small>{i.hint}</small>
                        </span>
                        {i.plus ? <LLock size={20} /> : i.demo ? <em>Try</em> : <LGlyph d={LG.chev} size={16} />}
                      </Press>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </>
  );
}

/* ------------------------------------------------------------------ root */

export default function LiveTiles({ page, onNavigate }: AppVariantProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="ap-a6">
        <StatusBar />
        <LayoutGroup id="a6-root">
          {page === 'home' && <Home nav={onNavigate} />}
          {page === 'create' && <Make nav={onNavigate} />}
          {page === 'tool' && <ToolScreen nav={onNavigate} />}
          {page === 'print' && <PrintScreen nav={onNavigate} />}
          {page === 'me' && <MeScreen nav={onNavigate} />}
        </LayoutGroup>
        {page !== 'tool' && <NavPill page={page} nav={onNavigate} />}
        <div className="a6-homebar" aria-hidden />
      </div>
    </MotionConfig>
  );
}

