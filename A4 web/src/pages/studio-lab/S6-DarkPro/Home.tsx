import {
  ArrowUp,
  Baby,
  Briefcase,
  Clock,
  Copy,
  Files,
  FolderOpen,
  GraduationCap,
  LayoutGrid,
  List,
  Pin,
  Plus,
  Printer,
  Send,
  Smartphone,
  Sparkles,
  User,
  type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';

import type { StudioPage } from '../types';
import { FILES_LIST, SPACES, TEMPLATES, type FileItem, type Space } from './data';
import { MiniSheet } from './Sheet';
import { EASE, usePrint } from './shell';

const SPACE_ICON: Record<Space, LucideIcon> = { business: Briefcase, office: Files, kids: Baby, study: GraduationCap, personal: User };

const WEEK = [6, 9, 4, 11, 8, 14, 10];

export function Home({ onNavigate }: { onNavigate: (p: StudioPage) => void }) {
  const reduce = useReducedMotion();
  const { print, job } = usePrint();
  const [space, setSpace] = useState<'all' | 'recent' | 'pinned' | 'phone' | Space>('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [sel, setSel] = useState<FileItem>(FILES_LIST[0]);
  const [ask, setAsk] = useState('');

  const files = FILES_LIST.filter((f) =>
    space === 'all' || space === 'recent' ? true : space === 'pinned' ? f.pinned : space === 'phone' ? f.from === 'phone' : f.space === space
  );
  const title = space === 'all' ? 'All files' : space === 'recent' ? 'Recent' : space === 'pinned' ? 'Pinned' : space === 'phone' ? 'From your phone' : SPACES.find((s) => s.id === space)?.label;

  const LibBtn = ({ id, icon: Icon, label, count }: { id: typeof space; icon: LucideIcon; label: string; count: number }) => (
    <button type="button" className={`s6-tree-i${space === id ? ' on' : ''}`} onClick={() => setSpace(id)}>
      <Icon size={15} />
      <span>{label}</span>
      <em>{count}</em>
    </button>
  );

  return (
    <div className="s6-3col">
      <aside className="s6-panel s6-tree" aria-label="Library">
        <div className="s6-panel-h">
          <b>Library</b>
          <button type="button" className="s6-ib" aria-label="New folder">
            <Plus size={15} />
          </button>
        </div>
        <div className="s6-tree-g">
          <LibBtn id="all" icon={Files} label="All files" count={214} />
          <LibBtn id="recent" icon={Clock} label="Recent" count={10} />
          <LibBtn id="pinned" icon={Pin} label="Pinned" count={2} />
          <LibBtn id="phone" icon={Smartphone} label="From your phone" count={38} />
        </div>
        <p className="s6-tree-l">Spaces</p>
        <div className="s6-tree-g">
          {SPACES.map((s) => (
            <LibBtn key={s.id} id={s.id} icon={SPACE_ICON[s.id]} label={s.label} count={s.count} />
          ))}
        </div>
        <div className="s6-tree-foot">
          <div className="s6-meter-row">
            <span>Cloud storage</span>
            <b>1.3 / 5 GB</b>
          </div>
          <span className="s6-meter">
            <i style={{ width: '26%' }} />
          </span>
          <div className="s6-plan">
            <span className="s6-badge green">PLUS</span>
            <small>Renews 9 Jun 2026</small>
          </div>
        </div>
      </aside>

      <section className="s6-browser" aria-label="Files">
        <form className="s6-ask" onSubmit={(e) => e.preventDefault()}>
          <Sparkles size={16} className="s6-ask-ico" />
          <label className="s6-grow">
            <span className="sr">Ask the Seznik Assistant</span>
            <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Ask the Assistant: bill Deshpande Book Depot for 20 reams of A4 paper…" />
          </label>
          <span className="s6-ask-model">Claude · your key</span>
          <button type="submit" className="s6-ib solid" aria-label="Send">
            <ArrowUp size={15} />
          </button>
        </form>

        <div className="s6-start">
          <div className="s6-row-h">
            <b>Start new</b>
            <button type="button" className="s6-link" onClick={() => onNavigate('create')}>
              All 46 tools
            </button>
          </div>
          <div className="s6-tpls">
            {TEMPLATES.map((t, i) => (
              <motion.button
                type="button"
                key={t.id}
                className="s6-tpl"
                onClick={() => onNavigate(t.kind === 'invoice' ? 'bills' : 'create')}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03, duration: 0.3, ease: EASE }}>
                <span className="s6-tpl-th">
                  <MiniSheet kind={t.kind} size={46} />
                  <span className="s6-tpl-plus">
                    <Plus size={12} strokeWidth={3} />
                  </span>
                </span>
                <span className="s6-tpl-t">
                  <b>{t.label}</b>
                  <kbd>N {t.key}</kbd>
                </span>
              </motion.button>
            ))}
          </div>
        </div>

        <div className="s6-row-h s6-files-h">
          <b>
            {title} <em>{files.length}</em>
          </b>
          <div className="s6-chips s6-mobile-only">
            {(['all', 'business', 'office', 'kids', 'study'] as const).map((s) => (
              <button key={s} type="button" className={space === s ? 'on' : ''} onClick={() => setSpace(s)}>
                {s === 'all' ? 'All' : SPACES.find((x) => x.id === s)?.label}
              </button>
            ))}
          </div>
          <div className="s6-tools">
            <span className="s6-sort">Last edited</span>
            <div className="s6-seg sm" role="radiogroup" aria-label="View">
              <button type="button" role="radio" aria-checked={view === 'grid'} className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')} aria-label="Grid">
                <LayoutGrid size={14} />
              </button>
              <button type="button" role="radio" aria-checked={view === 'list'} className={view === 'list' ? 'on' : ''} onClick={() => setView('list')} aria-label="List">
                <List size={14} />
              </button>
            </div>
          </div>
        </div>

        {files.length === 0 ? (
          <div className="s6-empty">
            <FolderOpen size={26} />
            <b>Nothing here yet</b>
            <p>Files you make in this space show up here, from this browser and your phone.</p>
            <button type="button" className="s6-btn" onClick={() => onNavigate('create')}>
              <Plus size={14} /> New file
            </button>
          </div>
        ) : view === 'grid' ? (
          <ul className="s6-grid">
            <AnimatePresence initial={false}>
              {files.map((f, i) => (
                <motion.li key={f.id} layout={!reduce} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ delay: i * 0.025, duration: 0.25, ease: EASE }}>
                  <button type="button" className={`s6-card${sel.id === f.id ? ' on' : ''}`} onClick={() => setSel(f)} onDoubleClick={() => onNavigate(f.kind === 'invoice' ? 'bills' : 'create')}>
                    <span className="s6-card-th">
                      <MiniSheet kind={f.kind} />
                      {f.pinned ? (
                        <span className="s6-card-pin">
                          <Pin size={11} />
                        </span>
                      ) : null}
                    </span>
                    <span className="s6-card-t">
                      <b>{f.name}</b>
                      <small>
                        <i className={`s6-dot ${f.space}`} />
                        {f.tool} · {f.edited}
                        {f.from === 'phone' ? <Smartphone size={11} aria-label="From phone" /> : null}
                      </small>
                    </span>
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <div className="s6-table" role="table" aria-label="Files">
            <div className="s6-tr s6-thd" role="row">
              <span role="columnheader">Name</span>
              <span role="columnheader">Tool</span>
              <span role="columnheader">Pages</span>
              <span role="columnheader">Edited</span>
              <span role="columnheader">Printed</span>
            </div>
            {files.map((f) => (
              <button type="button" role="row" key={f.id} className={`s6-tr${sel.id === f.id ? ' on' : ''}`} onClick={() => setSel(f)}>
                <span role="cell" className="s6-tr-name">
                  <MiniSheet kind={f.kind} size={18} />
                  {f.name}
                </span>
                <span role="cell">{f.tool}</span>
                <span role="cell" className="mono">{f.pages}</span>
                <span role="cell">{f.edited}</span>
                <span role="cell">{f.printed ?? '—'}</span>
              </button>
            ))}
          </div>
        )}

        <div className="s6-spaces">
          <div className="s6-space">
            <div className="s6-space-h">
              <Briefcase size={15} /> <b>Business</b>
              <button type="button" className="s6-link" onClick={() => onNavigate('bills')}>
                Bills
              </button>
            </div>
            <div className="s6-kpis">
              <span>
                <small>Billed · Dec</small>
                <b className="mono">₹2,46,180</b>
              </span>
              <span>
                <small>Due</small>
                <b className="mono warn">₹41,912</b>
              </span>
            </div>
            <div className="s6-spark" aria-label="Bills per day this week">
              {WEEK.map((v, i) => (
                <motion.i key={i} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.2 + i * 0.04, duration: 0.4, ease: EASE }} style={{ height: `${(v / 14) * 100}%` }} />
              ))}
            </div>
          </div>
          <div className="s6-space">
            <div className="s6-space-h">
              <Baby size={15} /> <b>Kids</b>
              <button type="button" className="s6-link" onClick={() => onNavigate('create')}>
                Open
              </button>
            </div>
            <p className="s6-space-p">Ishaan, 6 · 4 sheets this week. Next up: cursive letters P–T.</p>
            <div className="s6-chips">
              <button type="button">Tracing</button>
              <button type="button">Mazes</button>
              <button type="button">Colouring</button>
            </div>
          </div>
          <div className="s6-space">
            <div className="s6-space-h">
              <GraduationCap size={15} /> <b>Study</b>
              <button type="button" className="s6-link" onClick={() => onNavigate('create')}>
                Open
              </button>
            </div>
            <p className="s6-space-p">Class 4 maths revision. Question paper for Friday’s unit test is a draft.</p>
            <div className="s6-chips">
              <button type="button">Maths sheets</button>
              <button type="button">Question paper</button>
              <button type="button">OMR</button>
            </div>
          </div>
        </div>
      </section>

      <aside className="s6-panel s6-insp" aria-label="Inspector">
        <div className="s6-panel-h">
          <b>Inspector</b>
          <span className="s6-badge">{sel.tool}</span>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={sel.id} className="s6-insp-prev" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <MiniSheet kind={sel.kind} />
          </motion.div>
        </AnimatePresence>
        <p className="s6-insp-name">{sel.name}</p>
        <dl className="s6-props">
          <div>
            <dt>Pages</dt>
            <dd className="mono">{sel.pages} · A4</dd>
          </div>
          <div>
            <dt>Size</dt>
            <dd className="mono">{sel.size}</dd>
          </div>
          <div>
            <dt>Edited</dt>
            <dd>{sel.edited}</dd>
          </div>
          <div>
            <dt>Made on</dt>
            <dd>{sel.from === 'phone' ? 'Galaxy S24' : 'This browser'}</dd>
          </div>
          <div>
            <dt>Last printed</dt>
            <dd>{sel.printed ?? 'Not yet'}</dd>
          </div>
          <div>
            <dt>Sync</dt>
            <dd className="ok">Up to date</dd>
          </div>
        </dl>
        <div className="s6-insp-act">
          <button type="button" className="s6-btn green" onClick={() => print(sel.name.split(' · ')[0], sel.pages)} disabled={!!job && job.state !== 'done'}>
            <Printer size={14} /> {job && job.state !== 'done' ? `Printing ${Math.round(job.progress * 100)}%` : 'Print on Seznik'}
          </button>
          <div className="s6-insp-row">
            <button type="button" className="s6-btn" onClick={() => onNavigate(sel.kind === 'invoice' ? 'bills' : 'create')}>
              Open
            </button>
            <button type="button" className="s6-btn" aria-label="Duplicate">
              <Copy size={14} />
            </button>
            <button type="button" className="s6-btn" aria-label="Send to phone">
              <Send size={14} />
            </button>
          </div>
        </div>
        <div className="s6-devs">
          <p className="s6-tree-l">Devices</p>
          <div className="s6-dev">
            <span className="s6-dev-i">
              <Printer size={14} />
            </span>
            <span>
              <b>A4 HD</b>
              <small>USB · paper loaded · 76%</small>
            </span>
            <i className="s6-live" />
          </div>
          <div className="s6-dev">
            <span className="s6-dev-i">
              <Smartphone size={14} />
            </span>
            <span>
              <b>Galaxy S24</b>
              <small>Online · takes remote prints</small>
            </span>
            <i className="s6-live" />
          </div>
        </div>
      </aside>
    </div>
  );
}
