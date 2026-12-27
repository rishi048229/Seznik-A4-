/**
 * Print: the job queue. The printer card shows live battery and paper; the job at the top prints with live
 * progress and its page fills in line by line; finished jobs move to "Done today" with the printer and time.
 * Switch printers from the sheet: A4 HD or A4 Lite, connecting over Bluetooth.
 */
import { AnimatePresence, Reorder, motion, useDragControls } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { AppPage } from '../types';
import { Header, SourceTag, TabBar, Thumb } from './chrome';
import { DONE, QUEUE, type Job } from './data';
import { Glyph, StateBadge, Tile, type Badge } from './icons';
import { A4Page } from './pages';

type Model = 'A4 HD' | 'A4 Lite';
type Link = 'connected' | 'connecting' | 'off';
const BATTERY: Record<Model, number> = { 'A4 HD': 82, 'A4 Lite': 64 };
const PER_PAGE_MS = 6500;

export function Queue({ nav }: { nav: (p: AppPage) => void }) {
  const [model, setModel] = useState<Model>('A4 HD');
  const [link, setLink] = useState<Link>('connected');
  const [jobs, setJobs] = useState<Job[]>(QUEUE);
  const [done, setDone] = useState(DONE.map((d) => ({ ...d })));
  const [pct, setPct] = useState(22);
  const [paused, setPaused] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [minute, setMinute] = useState(44);
  const [drain, setDrain] = useState(0);
  const pctRef = useRef(22);

  const head = jobs[0];
  const runnable = head && !head.note;
  const printing = !!runnable && link === 'connected' && !paused;

  useEffect(() => {
    if (!head || head.note || link !== 'connected' || paused) return;
    const job = head;
    const step = (100 * 100) / (PER_PAGE_MS * job.pages);
    let p = pctRef.current;
    const t = window.setInterval(() => {
      p = Math.min(100, p + step);
      pctRef.current = p;
      setPct(p);
      if (p >= 100) {
        window.clearInterval(t);
        pctRef.current = 0;
        setMinute((m) => m + 1);
        setDrain((x) => x + 1);
        setDone((ds) => [{ title: job.title, source: job.source, printer: model, time: `10:${String(minute + 1).padStart(2, '0')}`, pages: job.pages, kind: job.kind }, ...ds]);
        setJobs((js) => js.slice(1));
        setPct(0);
      }
    }, 100);
    return () => window.clearInterval(t);
  }, [head, link, paused, model, minute]);

  useEffect(() => {
    if (link !== 'connecting') return;
    const t = window.setTimeout(() => setLink('connected'), 1700);
    return () => window.clearTimeout(t);
  }, [link]);

  const battery = BATTERY[model] - (model === 'A4 HD' ? drain : 0);
  const printerBadge: Badge = link === 'off' ? 'off' : link === 'connecting' ? 'busy' : printing ? 'busy' : 'ok';
  const pageNow = head ? Math.min(head.pages, Math.floor((pct / 100) * head.pages) + 1) : 0;
  const secsLeft = head ? Math.ceil(((100 - pct) / 100) * (PER_PAGE_MS * head.pages) / 1000) : 0;
  const pagePct = head ? ((pct / 100) * head.pages - (pageNow - 1)) * 100 : 0;

  const pick = (m: Model) => {
    setModel(m);
    setLink('connecting');
    setSheet(false);
  };
  const cancel = () => {
    pctRef.current = 0;
    setPct(0);
    setJobs((js) => js.slice(1));
  };

  return (
    <div className="a8-screen">
      <Header kicker="Print queue" title="Queue" right={<Tile name="printer" tint={link === 'off' ? 'red' : 'green'} badge={printerBadge} size={36} label={`Printer ${link}`} />} />

      <div className="a8-scroll a8-queue">
        <motion.div className="a8-printer" layout>
          <div className="a8-printer-top">
            <Tile name="printer" tint={link === 'off' ? 'grey' : 'green'} badge={printerBadge} size={44} active={printing} />
            <span className="a8-printer-t">
              <b>Seznik {model}</b>
              <small>
                {link === 'off' ? 'Disconnected · tap Switch to connect' : link === 'connecting' ? 'Connecting over Bluetooth…' : printing ? 'Printing · Bluetooth · 1 m away' : 'Connected · Bluetooth · 1 m away'}
              </small>
            </span>
            <button className="a8-btn sm" onClick={() => setSheet(true)}>
              Switch
            </button>
          </div>
          <div className="a8-printer-stats">
            <span>
              <Glyph name="battery" size={20} level={battery} />
              <b>{battery}%</b>
              <small>{link === 'off' ? 'last seen' : 'battery'}</small>
            </span>
            <span>
              <Glyph name="page" size={18} />
              <b>Paper in</b>
              <small>A4 thermal</small>
            </span>
            <span>
              <Glyph name="printer" size={18} />
              <b>203 dpi</b>
              <small>black</small>
            </span>
          </div>
        </motion.div>

        <h2 className="a8-qh">
          Now printing <span>{jobs.filter((j) => !j.note).length ? `${jobs.length} in queue` : ''}</span>
        </h2>
        <AnimatePresence mode="popLayout">
          {head && !head.note ? (
            <motion.div key={head.id} className={`a8-now${paused ? ' paused' : ''}${link !== 'connected' ? ' blocked' : ''}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -60, scale: 0.95 }} layout>
              <div className="a8-now-page">
                <div className="a8-now-reveal" style={{ clipPath: `inset(0 0 ${100 - Math.max(0, Math.min(100, pagePct))}% 0)` }}>
                  <A4Page kind={head.kind} width={96} />
                </div>
                <div className="a8-now-ghost">
                  <A4Page kind={head.kind} width={96} />
                </div>
                {printing && <i className="a8-now-head" style={{ top: `${(Math.max(0, Math.min(100, pagePct)) * 136) / 100}px` }} />}
              </div>
              <div className="a8-now-r">
                <SourceTag source={head.source} />
                <b>{head.title}</b>
                <small>
                  {link === 'off' ? 'Waiting for the printer' : link === 'connecting' ? 'Waiting while the printer connects' : paused ? 'Paused' : `Page ${pageNow} of ${head.pages} · about ${secsLeft} s left`}
                </small>
                <div className="a8-bar big">
                  <motion.i style={{ width: `${pct}%` }} />
                </div>
                <div className="a8-now-btns">
                  <span className="a8-now-pct">
                    <StateBadge state={link !== 'connected' ? 'err' : paused ? 'wait' : 'busy'} size={14} />
                    {Math.round(pct)}%
                  </span>
                  <button className="a8-btn sm" onClick={() => setPaused((p) => !p)} disabled={link !== 'connected'}>
                    {paused ? 'Resume' : 'Pause'}
                  </button>
                  <button className="a8-btn sm ghost danger" onClick={cancel}>
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div key="idle" className="a8-now idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} layout>
              <Tile name="printer" tint="green" badge="ok" size={44} />
              <div className="a8-now-r">
                <b>All caught up</b>
                <small>{head ? `${head.title} prints at 5:00 pm` : 'Nothing waiting. Send pages from the website or your AI.'}</small>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {jobs.length > 1 && (
          <>
            <h2 className="a8-qh">
              Up next <span>drag to reorder</span>
            </h2>
            <Reorder.Group as="div" axis="y" className="a8-jobs" values={jobs.slice(1)} onReorder={(rest: Job[]) => setJobs((js) => [js[0], ...rest])}>
              <AnimatePresence initial={false}>
                {jobs.slice(1).map((j, i) => (
                  <QueueRow key={j.id} job={j} n={i + 2} />
                ))}
              </AnimatePresence>
            </Reorder.Group>
          </>
        )}

        <h2 className="a8-qh">
          Done today <span>{done.length}</span>
        </h2>
        <div className="a8-jobs">
          <AnimatePresence initial={false}>
            {done.map((d) => (
              <motion.div key={`${d.title}${d.time}`} className="a8-job done" layout initial={{ opacity: 0, x: 40, backgroundColor: 'rgba(0,180,81,0.22)' }} animate={{ opacity: 1, x: 0, backgroundColor: 'rgba(0,180,81,0)' }} transition={{ duration: 0.6 }}>
                <StateBadge state="ok" size={16} />
                <Thumb kind={d.kind} w={30} />
                <span className="a8-job-t">
                  <b>{d.title}</b>
                  <small>
                    Printed on {d.printer} at {d.time} · {d.pages} {d.pages > 1 ? 'pages' : 'page'}
                  </small>
                </span>
                <button className="a8-again" aria-label={`Print ${d.title} again`}>
                  <Glyph name="rotate" size={16} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <p className="a8-tip">
          <Glyph name="shop" size={16} /> Thermal prints fade over time. For papers that must last, use Seznik long-life paper.
        </p>
      </div>

      <AnimatePresence>
        {sheet && (
          <>
            <motion.div className="a8-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(false)} />
            <motion.div className="a8-sheet" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 320, damping: 34 }}>
              <div className="a8-sheet-grab" />
              <h3>Choose a printer</h3>
              <p className="a8-sheet-sub">
                <Glyph name="bluetooth" size={14} /> Looking nearby · 2 found
              </p>
              {(['A4 HD', 'A4 Lite'] as const).map((m) => (
                <motion.button key={m} className={`a8-prow${model === m && link !== 'off' ? ' on' : ''}`} whileTap={{ scale: 0.98 }} onClick={() => pick(m)}>
                  <Tile name="printer" tint={m === 'A4 HD' ? 'green' : 'grey'} badge={model === m && link === 'connected' ? 'ok' : null} size={40} />
                  <span>
                    <b>Seznik {m}</b>
                    <small>{model === m && link === 'connected' ? 'Connected' : m === 'A4 Lite' ? 'Nearby · 2 m' : 'Nearby · 1 m'}</small>
                  </span>
                  <span className="a8-prow-bat">
                    <Glyph name="battery" size={20} level={BATTERY[m]} /> {BATTERY[m]}%
                  </span>
                </motion.button>
              ))}
              <button
                className="a8-btn ghost danger wide"
                onClick={() => {
                  setLink('off');
                  setSheet(false);
                }}
              >
                Disconnect {model}
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <TabBar page="print" nav={nav} badges={{ home: 2, print: printing ? 'busy' : link === 'off' ? 'err' : null, me: 'ok' }} />
    </div>
  );
}

/** One waiting job. Drag it by the grip to change the print order; the numbers follow. */
function QueueRow({ job: j, n }: { job: Job; n: number }) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      as="div"
      value={j}
      className="a8-job"
      dragListener={false}
      dragControls={controls}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0 }}
      whileDrag={{ scale: 1.03, boxShadow: '0 12px 28px rgba(0,0,0,0.45)', zIndex: 5 }}
    >
      <span className="a8-job-n">{n}</span>
      <Thumb kind={j.kind} w={30} />
      <span className="a8-job-t">
        <b>{j.title}</b>
        <small>
          <SourceTag source={j.source} /> · {j.pages} {j.pages > 1 ? 'pages' : 'page'}
        </small>
      </span>
      {j.note ? (
        <span className="a8-sched">
          <Glyph name="clock" size={14} active /> 5:00 pm
        </span>
      ) : (
        <StateBadge state="wait" size={16} />
      )}
      <span className="a8-grip" aria-label="Drag to reorder" onPointerDown={(e) => controls.start(e)}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          {[3, 7, 11].map((y) => (
            <g key={y}>
              <circle cx="4.5" cy={y} r="1.2" fill="currentColor" />
              <circle cx="9.5" cy={y} r="1.2" fill="currentColor" />
            </g>
          ))}
        </svg>
      </span>
    </Reorder.Item>
  );
}
