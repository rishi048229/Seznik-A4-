/**
 * B4 secondary screens, same calm workspace language: compact top bar, segmented control, grouped white cards
 * on a light grey canvas, small status pills.
 */
import { motion } from 'motion/react';
import { useState } from 'react';

import { CLOUD, CREATE_ACTIONS, INBOX, JOBS, PRINTER, TEMPLATES, USER } from '../shared/data';
import { Icon } from '../shared/Icon';
import { A4Thumb, PrinterPhoto } from '../shared/parts';
import type { LabPage } from '../types';
import { Ic, STENCILS, StencilSheet, type IcName } from './art';
import { CloudCard, Workspace } from './Workspace';
import { DeskMark, FileRow, GroupHead, QuickAction, Segmented, SourceTag, StatusPill, TopBar, fade } from './ui';

type Nav = (p: LabPage) => void;

/* ------------------------------------------------------------------ create: command palette */

const TINT: Record<string, string> = { blank: '#D9F1E3', template: '#EDE4FF', pdf: '#E4ECFF', scan: '#FFF2C6', photo: '#FDE7F1', convert: '#FFE2D9' };

export function CreatePage({ onNavigate }: { onNavigate: Nav }) {
  return (
    <>
      <Workspace onNavigate={onNavigate} inert />
      <motion.div className="b4-scrim low" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} onClick={() => onNavigate('home')} />
      <motion.div className="b4-sheet b4-palette" role="dialog" aria-label="Create" initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 40 }}>
        <span className="b4-grab" />
        <div className="b4-cmd">
          <Icon name="search" size={19} color="#666D69" />
          <span className="b4-cmd-ph">
            New page in <b>Legal desk</b>
            <i className="b4-caret" />
          </span>
          <kbd>Type</kbd>
        </div>
        <GroupHead title="Create" />
        <div className="b4-card b4-list">
          {CREATE_ACTIONS.map((a, i) => (
            <motion.button key={a.id} className="b4-row b4-cmd-row" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.03 }}>
              <span className="b4-cmd-ico" style={{ background: TINT[a.id] }}>
                <Icon name={a.icon} size={19} color="#141B18" />
              </span>
              <span className="b4-row-txt">
                <b>{a.label}</b>
              </span>
              <small className="b4-cmd-hint">{a.hint}</small>
              <Ic name="chevR" size={16} color="#C3CAC6" />
            </motion.button>
          ))}
        </div>
        <GroupHead title="Recent templates" action="All templates" />
        <div className="b4-trail tight">
          {TEMPLATES.slice(0, 5).map((t) => (
            <button key={t.id} className="b4-tcard sm press">
              <span className="b4-tcard-art">
                <A4Thumb kind={t.kind} width={40} />
                {t.premium && <span className="b4-plus abs">Plus</span>}
              </span>
              <b>{t.title}</b>
            </button>
          ))}
        </div>
      </motion.div>
    </>
  );
}

/* ------------------------------------------------------------------ tattoos */

type TTab = 'stencils' | 'saved' | 'printed';

export function TattoosPage({ onNavigate }: { onNavigate: Nav }) {
  const [tab, setTab] = useState<TTab>('stencils');
  const [scrolled, setScrolled] = useState(false);
  const [sel, setSel] = useState('k1');
  const [cm, setCm] = useState(10);
  const [mirror, setMirror] = useState(true);
  const current = STENCILS.find((s) => s.id === sel) ?? STENCILS[0];
  const list = tab === 'saved' ? STENCILS.filter((_, i) => i % 2 === 0) : STENCILS;

  return (
    <div className="b4-screen">
      <TopBar
        eyebrow="Tattoo artist"
        title="Stencil desk"
        mark={<DeskMark letter="T" color="#7C4DFF" />}
        scrolled={scrolled}
        seg={
          <Segmented<TTab>
            id="tattoo"
            value={tab}
            onChange={setTab}
            items={[
              { id: 'stencils', label: 'Library' },
              { id: 'saved', label: 'Saved' },
              { id: 'printed', label: 'Printed' },
            ]}
          />
        }
        actions={
          <>
            <QuickAction icon="upload" label="Upload art" />
            <QuickAction ic="mirror" label={mirror ? 'Mirror on' : 'Mirror off'} on={mirror} onClick={() => setMirror(!mirror)} />
            <QuickAction ic="ruler" label={`${cm} cm`} />
            <QuickAction icon="photo" label="From photo" />
          </>
        }
      />
      <div className="b4-scroll" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 6)}>
        <motion.div className="b4-card b4-setup" {...fade(0)}>
          <span className="b4-setup-prev">
            <StencilSheet art={current.art} width={84} scale={0.5 + (cm / 20) * 0.5} mirror={mirror} />
          </span>
          <span className="b4-setup-ctl">
            <span className="b4-setup-name">
              <b>{current.title}</b>
              <small>{current.style} · on A4 stencil paper</small>
            </span>
            <span className="b4-kv">
              <span>Size</span>
              <span className="b4-stepper">
                <button aria-label="Smaller" onClick={() => setCm(Math.max(4, cm - 2))}>
                  <Ic name="minus" size={14} sw={2.2} />
                </button>
                <b>{cm} cm</b>
                <button aria-label="Bigger" onClick={() => setCm(Math.min(20, cm + 2))}>
                  <Ic name="plus" size={14} sw={2.2} />
                </button>
              </span>
            </span>
            <span className="b4-kv">
              <span>Mirror for transfer</span>
              <button role="switch" aria-checked={mirror} aria-label="Mirror" className={`b4-toggle${mirror ? ' on' : ''}`} onClick={() => setMirror(!mirror)} />
            </span>
            <button className="b4-btn primary wide press" onClick={() => onNavigate('jobs')}>
              <Icon name="printer" size={16} color="#fff" accent="#B9F0CF" />
              Print on A4
            </button>
          </span>
        </motion.div>

        {tab === 'printed' ? (
          <motion.section className="b4-group" {...fade(1)}>
            <GroupHead title="Printed this week" note="3" />
            <div className="b4-card b4-list">
              {STENCILS.slice(0, 3).map((s, i) => (
                <div key={s.id} className="b4-row">
                  <span className="b4-thumb st">
                    <StencilSheet art={s.art} width={32} />
                  </span>
                  <span className="b4-row-txt">
                    <b>{s.title}</b>
                    <span className="b4-row-meta">
                      <span>{s.cm} cm</span>
                      <i className="b4-sep" />
                      <span>Mirrored</span>
                      <i className="b4-sep" />
                      <span>{['Today', 'Yesterday', 'Mon'][i]}</span>
                    </span>
                  </span>
                  <button className="b4-btn sm press">Reprint</button>
                </div>
              ))}
            </div>
          </motion.section>
        ) : (
          <motion.section key={tab} className="b4-group" {...fade(1)}>
            <GroupHead title={tab === 'saved' ? 'Saved stencils' : 'Stencil library'} note={`${list.length}`} action="Sort" />
            <div className="b4-sgrid">
              {list.map((s) => (
                <button key={s.id} className={`b4-stile press${s.id === sel ? ' on' : ''}`} onClick={() => setSel(s.id)}>
                  <span className="b4-stile-art">
                    <StencilSheet art={s.art} width={58} />
                    {s.id === sel && (
                      <span className="b4-stile-check">
                        <Ic name="check" size={12} color="#fff" sw={2.6} />
                      </span>
                    )}
                  </span>
                  <b>{s.title}</b>
                  <small>
                    {s.style} · {s.cm} cm
                  </small>
                </button>
              ))}
            </div>
          </motion.section>
        )}

        <motion.div className="b4-callout" {...fade(2)}>
          <Icon name="tattoo" size={18} color="#0B7A3B" />
          <span>Print mirrored on thermal stencil paper and transfer with stencil gel. Keep lines at 0.3 mm or thicker for a clean transfer.</span>
        </motion.div>
        <div className="b4-pad" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ jobs */

type JTab = 'all' | 'queue' | 'history';

export function JobsPage({ onNavigate }: { onNavigate: Nav }) {
  const [tab, setTab] = useState<JTab>('all');
  const [scrolled, setScrolled] = useState(false);
  const printing = JOBS.find((j) => j.status === 'printing');
  const history = JOBS.filter((j) => j.status === 'done' || j.status === 'failed' || j.status === 'draft');
  const showQueue = tab !== 'history';
  const showHistory = tab !== 'queue';

  return (
    <div className="b4-screen">
      <TopBar
        eyebrow="Print activity"
        title="Jobs"
        mark={
          <span className="b4-mark ink">
            <Icon name="jobs" size={17} color="#fff" accent="#7FDCA6" />
          </span>
        }
        scrolled={scrolled}
        seg={
          <Segmented<JTab>
            id="jobs"
            value={tab}
            onChange={setTab}
            items={[
              { id: 'all', label: 'All' },
              { id: 'queue', label: 'Queue', count: INBOX.length + 1 },
              { id: 'history', label: 'History' },
            ]}
          />
        }
      />
      <div className="b4-scroll" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 6)}>
        {showQueue && printing && (
          <motion.section className="b4-group first" {...fade(0)}>
            <GroupHead title="Printing now" />
            <div className="b4-card b4-now">
              <span className="b4-thumb lg">
                <A4Thumb kind={printing.kind} width={40} />
                <span className="b4-feed" />
              </span>
              <span className="b4-row-txt">
                <b>{printing.title}</b>
                <span className="b4-row-meta">
                  <span>Page 1 of {printing.pages}</span>
                  <i className="b4-sep" />
                  <span>20 s left</span>
                </span>
                <span className="b4-progress">
                  <i />
                </span>
              </span>
              <button className="b4-btn sm ghost press">Cancel</button>
            </div>
          </motion.section>
        )}

        {showQueue && (
          <motion.section className="b4-group" {...fade(1)}>
            <GroupHead title="Print inbox" note={`${INBOX.length} waiting`} action="Print all" />
            <div className="b4-card b4-list">
              {INBOX.map((j) => (
                <FileRow
                  key={j.id}
                  kind={j.kind}
                  title={j.title}
                  meta={
                    <>
                      <SourceTag from={j.from} />
                      <i className="b4-sep" />
                      <span>Today, {j.when}</span>
                    </>
                  }
                  right={
                    <button className="b4-btn sm press" onClick={() => onNavigate('jobs')}>
                      Print
                    </button>
                  }
                />
              ))}
            </div>
          </motion.section>
        )}

        {showHistory && (
          <motion.section className="b4-group" {...fade(2)}>
            <GroupHead title="History" note={`${history.length}`} action="Export" />
            <div className="b4-card b4-list">
              {history.map((j) => (
                <FileRow
                  key={j.id}
                  kind={j.kind}
                  title={j.title}
                  meta={
                    <>
                      <span>
                        {j.pages} {j.pages === 1 ? 'page' : 'pages'}
                      </span>
                      <i className="b4-sep" />
                      <span>{j.when}</span>
                    </>
                  }
                  right={
                    j.status === 'failed' ? (
                      <span className="b4-row-r">
                        <StatusPill status="failed" label="Paper out" />
                        <button className="b4-more" aria-label="Retry">
                          <Ic name="refresh" size={17} color="#2F3431" />
                        </button>
                      </span>
                    ) : j.status === 'done' ? (
                      <StatusPill status="synced" label="Printed" />
                    ) : (
                      <StatusPill status="draft" />
                    )
                  }
                />
              ))}
            </div>
          </motion.section>
        )}

        <motion.div className="b4-stats" {...fade(3)}>
          <span>
            <b>42</b>
            <small>pages this week</small>
          </span>
          <span>
            <b>{PRINTER.sheetsLeft}</b>
            <small>sheets left</small>
          </span>
          <span>
            <b>2</b>
            <small>from AI</small>
          </span>
        </motion.div>
        <div className="b4-pad" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ me */

const AIS = [
  { id: 'claude', name: 'Claude', note: 'Can create, edit and print pages', on: true, mono: 'Cl', bg: '#F1E6DC', fg: '#8A4B2A' },
  { id: 'chatgpt', name: 'ChatGPT', note: 'Not connected', on: false, mono: 'GP', bg: '#E6EEEA', fg: '#2F3431' },
  { id: 'gemini', name: 'Gemini', note: 'Not connected', on: false, mono: 'Ge', bg: '#E4ECFF', fg: '#3D6BE0' },
];

const PREFS: { icon: IcName; label: string; value?: string }[] = [
  { icon: 'paper', label: 'Default paper', value: 'Thermal A4' },
  { icon: 'lang', label: 'Language', value: 'English' },
  { icon: 'bell', label: 'Notifications', value: 'Inbox only' },
  { icon: 'lock', label: 'App lock', value: 'Off' },
  { icon: 'help', label: 'Help and support' },
];

export function MePage({ onNavigate }: { onNavigate: Nav }) {
  const [scrolled, setScrolled] = useState(false);
  return (
    <div className="b4-screen">
      <TopBar
        eyebrow="Account"
        title={USER.full}
        mark={<span className="b4-av lg">{USER.initials}</span>}
        scrolled={scrolled}
        right={
          <button className="b4-ibtn press" aria-label="Settings">
            <Ic name="gear" size={19} />
          </button>
        }
      />
      <div className="b4-scroll" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 6)}>
        <motion.section className="b4-group first" {...fade(0)}>
          <div className="b4-card b4-plan">
            <span className="b4-plan-top">
              <span>
                <small>Current plan</small>
                <b>
                  {USER.plan} · {USER.role}
                </b>
              </span>
              <button className="b4-btn plus press">
                <Ic name="star" size={14} color="#FFB7A4" sw={2.4} />
                Upgrade to Plus
              </button>
            </span>
            <ul className="b4-plan-list">
              <li>
                <Ic name="check" size={14} color="#0B7A3B" sw={2.4} />
                200 MB cloud sync across phone and web
              </li>
              <li>
                <Ic name="check" size={14} color="#0B7A3B" sw={2.4} />
                Premium legal, study and office templates
              </li>
            </ul>
          </div>
        </motion.section>

        <motion.section className="b4-group" {...fade(1)}>
          <GroupHead title="Storage" note={`${CLOUD.usedMb} of ${CLOUD.totalMb} MB`} />
          <CloudCard />
        </motion.section>

        <motion.section className="b4-group" {...fade(2)}>
          <GroupHead title="Printer" action="Pair another" />
          <div className="b4-card b4-pcard">
            <div className="b4-pcard-top">
              <span className="b4-pcard-ph">
                <PrinterPhoto model={PRINTER.model} style={{ width: 84, height: 'auto' }} />
              </span>
              <span className="b4-row-txt">
                <b>
                  {PRINTER.name}
                  <span className="b4-online">
                    <i />
                    Connected
                  </span>
                </b>
                <span className="b4-row-meta">
                  <Icon name="bluetooth" size={14} color="#666D69" />
                  <span>{PRINTER.btName}</span>
                </span>
              </span>
            </div>
            <div className="b4-kvgrid">
              <span>
                <small>Battery</small>
                <b>{PRINTER.battery}%</b>
              </span>
              <span>
                <small>Paper</small>
                <b>Thermal A4</b>
              </span>
              <span>
                <small>Sheets</small>
                <b>{PRINTER.sheetsLeft} left</b>
              </span>
            </div>
            <div className="b4-pcard-btns">
              <button className="b4-btn press" onClick={() => onNavigate('jobs')}>
                Test print
              </button>
              <button className="b4-btn press">Settings</button>
            </div>
          </div>
        </motion.section>

        <motion.section className="b4-group" {...fade(3)}>
          <GroupHead title="Connected AIs" note="MCP" action="Add" />
          <div className="b4-card b4-list">
            {AIS.map((a) => (
              <div key={a.id} className="b4-row">
                <span className="b4-mono" style={{ background: a.bg, color: a.fg }}>
                  {a.mono}
                </span>
                <span className="b4-row-txt">
                  <b>{a.name}</b>
                  <span className="b4-row-meta">
                    <span>{a.note}</span>
                  </span>
                </span>
                {a.on ? <StatusPill status="synced" label="Connected" /> : <button className="b4-btn sm press">Connect</button>}
              </div>
            ))}
          </div>
        </motion.section>

        <motion.section className="b4-group" {...fade(4)}>
          <GroupHead title="Preferences" />
          <div className="b4-card b4-list">
            {PREFS.map((p) => (
              <button key={p.label} className="b4-row b4-pref">
                <span className="b4-pref-ico">
                  <Ic name={p.icon} size={17} color="#2F3431" />
                </span>
                <span className="b4-row-txt">
                  <b>{p.label}</b>
                </span>
                {p.value && <small className="b4-pref-val">{p.value}</small>}
                <Ic name="chevR" size={16} color="#C3CAC6" />
              </button>
            ))}
          </div>
          <button className="b4-signout press">
            <Ic name="signout" size={17} />
            Sign out
          </button>
        </motion.section>
        <div className="b4-pad" />
      </div>
    </div>
  );
}
