/**
 * B4 home: a calm, dense workspace. Top bar with the desk switcher (opens a sheet of desks), search and avatar;
 * Recent · Pinned · Inbox segments; quick actions. Body: slim printer bar, grouped file list with A4 thumbnails
 * and status pills, cloud storage meter, desk templates and the thermal paper note.
 */
import { AnimatePresence, motion } from 'motion/react';
import { useState, type UIEvent } from 'react';

import { CLOUD, INBOX, PRINTER, THERMAL_NOTE } from '../shared/data';
import { Icon } from '../shared/Icon';
import { A4Thumb, PrinterPhoto } from '../shared/parts';
import type { LabPage } from '../types';
import { Ic } from './art';
import { DESKS, DESK_ORDER, GROUPS, STORAGE, deskTemplates, type Desk, type DeskId } from './data';
import { DeskMark, FileRow, GroupHead, QuickAction, Segmented, SourceTag, StatusPill, TopBar, fade } from './ui';

type Nav = (p: LabPage) => void;
type Tab = 'recent' | 'pinned' | 'inbox';

export function PrinterBar({ onPrint }: { onPrint: () => void }) {
  return (
    <div className="b4-printer">
      <span className="b4-printer-ph">
        <PrinterPhoto model={PRINTER.model} style={{ width: 40, height: 'auto' }} />
      </span>
      <span className="b4-printer-txt">
        <b>
          {PRINTER.name}
          <span className="b4-online">
            <i />
            Connected
          </span>
        </b>
        <small>
          <span className="b4-bat">
            <i style={{ width: `${PRINTER.battery}%` }} />
          </span>
          {PRINTER.battery}% · {PRINTER.sheetsLeft} sheets · Thermal A4
        </small>
      </span>
      <button className="b4-btn primary press" onClick={onPrint}>
        <Icon name="printer" size={16} color="#fff" accent="#B9F0CF" />
        Print
      </button>
    </div>
  );
}

export function CloudCard() {
  return (
    <div className="b4-card b4-cloud">
      <div className="b4-cloud-top">
        <span className="b4-cloud-ico">
          <Ic name="cloud" size={18} color="#0B7A3B" />
        </span>
        <span className="b4-cloud-txt">
          <b>Cloud storage</b>
          <small>
            <Ic name="check" size={12} color="#0B7A3B" sw={2.4} />
            Synced {CLOUD.lastSync}
          </small>
        </span>
        <span className="b4-cloud-num">
          <b>{CLOUD.usedMb}</b> of {CLOUD.totalMb} MB
        </span>
      </div>
      <div className="b4-meter" aria-label={`${CLOUD.usedMb} of ${CLOUD.totalMb} MB used`}>
        {STORAGE.map((s, i) => (
          <motion.i key={s.label} style={{ background: s.color }} initial={{ width: 0 }} animate={{ width: `${(s.mb / CLOUD.totalMb) * 100}%` }} transition={{ delay: 0.3 + i * 0.12, duration: 0.7, ease: [0.22, 0.8, 0.24, 1] }} />
        ))}
      </div>
      <div className="b4-legend">
        {STORAGE.map((s) => (
          <span key={s.label}>
            <i style={{ background: s.color }} />
            {s.label} <b>{s.mb} MB</b>
          </span>
        ))}
      </div>
    </div>
  );
}

function FileList({ desk }: { desk: Desk }) {
  return (
    <>
      {GROUPS.map((g, gi) => {
        const files = desk.files.filter((f) => f.group === g);
        if (!files.length) return null;
        return (
          <motion.section key={g} className="b4-group" {...fade(gi + 1)}>
            <GroupHead title={g} note={`${files.length} ${files.length === 1 ? 'file' : 'files'}`} />
            <div className="b4-card b4-list">
              {files.map((f) => (
                <FileRow
                  key={f.id}
                  kind={f.kind}
                  title={f.title}
                  pinned={f.pinned}
                  meta={
                    <>
                      {f.from ? <SourceTag from={f.from} /> : <span>{DESKS[desk.id].name.replace(' desk', '')}</span>}
                      <i className="b4-sep" />
                      <span>
                        {f.pages} {f.pages === 1 ? 'page' : 'pages'}
                      </span>
                      <i className="b4-sep" />
                      <span>{f.when}</span>
                    </>
                  }
                  right={
                    <span className="b4-row-r">
                      <StatusPill status={f.status} />
                      <button className="b4-more" aria-label={`More for ${f.title}`}>
                        <Ic name="vdots" size={18} color="#959C98" />
                      </button>
                    </span>
                  }
                />
              ))}
            </div>
          </motion.section>
        );
      })}
    </>
  );
}

function Pinned({ desk }: { desk: Desk }) {
  const files = desk.files.filter((f) => f.pinned);
  const tpls = deskTemplates(desk.id).slice(0, 3);
  return (
    <>
      <motion.section className="b4-group" {...fade(1)}>
        <GroupHead title="Pinned files" note={`${files.length}`} action="Edit" />
        <div className="b4-card b4-list">
          {files.map((f) => (
            <FileRow key={f.id} kind={f.kind} title={f.title} meta={<span>{f.pages} {f.pages === 1 ? 'page' : 'pages'} · {f.when}</span>} right={<StatusPill status={f.status} />} />
          ))}
        </div>
      </motion.section>
      <motion.section className="b4-group" {...fade(2)}>
        <GroupHead title="Pinned templates" note={`${tpls.length}`} />
        <div className="b4-card b4-list">
          {tpls.map((t) => (
            <FileRow
              key={t.id}
              kind={t.kind}
              title={t.title}
              meta={<span>{t.space} template</span>}
              right={t.premium ? <span className="b4-plus">Plus</span> : <button className="b4-btn sm press">Use</button>}
            />
          ))}
        </div>
      </motion.section>
    </>
  );
}

function Inbox({ onNavigate }: { onNavigate: Nav }) {
  return (
    <>
      <motion.section className="b4-group" {...fade(1)}>
        <GroupHead title="Waiting to print" note={`${INBOX.length}`} action="Print all" onAction={() => onNavigate('jobs')} />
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
                <span className="b4-row-r">
                  <button className="b4-btn sm press" onClick={() => onNavigate('jobs')}>
                    Print
                  </button>
                  <button className="b4-more" aria-label="Dismiss">
                    <Ic name="x" size={16} color="#959C98" />
                  </button>
                </span>
              }
            />
          ))}
        </div>
      </motion.section>
      <motion.div className="b4-callout" {...fade(2)}>
        <Ic name="globe" size={18} color="#0B7A3B" />
        <span>Pages you send from the Seznik website, or ask a connected AI to print, arrive here. Nothing prints until you tap Print.</span>
      </motion.div>
    </>
  );
}

function DeskSheet({ current, onPick, onClose }: { current: DeskId; onPick: (d: DeskId) => void; onClose: () => void }) {
  return (
    <>
      <motion.div className="b4-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div className="b4-sheet" role="dialog" aria-label="Switch desk" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 38 }}>
        <span className="b4-grab" />
        <div className="b4-sheet-h">
          <b>Switch desk</b>
          <button className="b4-gh-a">Edit</button>
        </div>
        <div className="b4-card b4-list">
          {DESK_ORDER.map((id) => {
            const d = DESKS[id];
            return (
              <button key={id} className={`b4-row b4-desk-row${id === current ? ' on' : ''}`} onClick={() => onPick(id)}>
                <DeskMark letter={d.letter} color={d.color} size={34} />
                <span className="b4-row-txt">
                  <b>{d.full}</b>
                  <span className="b4-row-meta">
                    <span>{d.files.length} files</span>
                    <i className="b4-sep" />
                    <span>{d.templates} templates</span>
                  </span>
                </span>
                {id === current && <Ic name="check" size={20} color="#0B7A3B" sw={2.2} />}
              </button>
            );
          })}
        </div>
        <button className="b4-newdesk press">
          <Ic name="plus" size={18} color="#2F3431" />
          New desk
        </button>
      </motion.div>
    </>
  );
}

export function Workspace({ onNavigate, inert = false }: { onNavigate: Nav; inert?: boolean }) {
  const [deskId, setDeskId] = useState<DeskId>('legal');
  const [tab, setTab] = useState<Tab>('recent');
  const [scrolled, setScrolled] = useState(false);
  const [sheet, setSheet] = useState(false);
  const desk = DESKS[deskId];
  const tpls = deskTemplates(deskId);

  return (
    <div className="b4-screen" inert={inert}>
      <TopBar
        eyebrow="Ananya's workspace"
        title={desk.name}
        mark={<DeskMark letter={desk.letter} color={desk.color} />}
        onTitle={() => setSheet(true)}
        scrolled={scrolled}
        seg={
          <Segmented<Tab>
            id="home"
            value={tab}
            onChange={setTab}
            items={[
              { id: 'recent', label: 'Recent' },
              { id: 'pinned', label: 'Pinned' },
              { id: 'inbox', label: 'Inbox', count: INBOX.length },
            ]}
          />
        }
        actions={
          <>
            <QuickAction icon="layers" label="New page" onClick={() => onNavigate('create')} />
            <QuickAction icon="scan" label="Scan" />
            <QuickAction icon="document" label="Open PDF" />
            <QuickAction icon="upload" label="Convert" />
          </>
        }
      />

      <div className="b4-scroll" onScroll={(e: UIEvent<HTMLDivElement>) => setScrolled(e.currentTarget.scrollTop > 6)}>
        <motion.div {...fade(0)}>
          <PrinterBar onPrint={() => onNavigate('jobs')} />
        </motion.div>

        <div key={`${deskId}-${tab}`}>
          {tab === 'recent' && <FileList desk={desk} />}
          {tab === 'pinned' && <Pinned desk={desk} />}
          {tab === 'inbox' && <Inbox onNavigate={onNavigate} />}
        </div>

        <motion.section className="b4-group" {...fade(5)}>
          <GroupHead title="Storage" action="Get Plus" />
          <CloudCard />
        </motion.section>

        <motion.section className="b4-group" {...fade(6)}>
          <GroupHead title={`Templates for ${desk.name.replace(' desk', '').toLowerCase()}`} note={`${desk.templates}`} action="Browse" />
          <div className="b4-trail">
            {tpls.map((t) => (
              <button key={t.id} className="b4-tcard press">
                <span className="b4-tcard-art">
                  <A4Thumb kind={t.kind} width={50} />
                  {t.premium && <span className="b4-plus abs">Plus</span>}
                </span>
                <b>{t.title}</b>
                <small>{t.space}</small>
              </button>
            ))}
          </div>
        </motion.section>

        <motion.div className="b4-callout warm" {...fade(7)}>
          <Ic name="paper" size={18} color="#B4502F" />
          <span>
            <b>Records you must keep: </b>
            {THERMAL_NOTE.replace('Thermal paper can fade over time. ', 'thermal paper can fade. ').replace('For records you must keep, use', 'Use')}
          </span>
        </motion.div>

        <div className="b4-pad" />
      </div>

      <AnimatePresence>
        {sheet && (
          <DeskSheet
            current={deskId}
            onClose={() => setSheet(false)}
            onPick={(d) => {
              setDeskId(d);
              setSheet(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
