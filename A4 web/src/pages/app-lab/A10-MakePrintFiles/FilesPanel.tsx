/** A10 Files world: cloud state for the whole account, folders, and every file with its own cloud icon. */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

import { CloudIcon, Icon, type CloudState } from './icons';
import { FILES, FOLDERS } from './data';

const ease = [0.65, 0, 0.35, 1] as const;
const LABEL: Record<CloudState, string> = { synced: 'Synced', syncing: 'Syncing', queued: 'Waiting', offline: 'Phone only' };

export function FilesPanel({ toast }: { toast: (m: string) => void }) {
  const [mode, setMode] = useState<'cloud' | 'phone'>('cloud');
  const [states, setStates] = useState<Record<string, CloudState>>(() => Object.fromEntries(FILES.map((f) => [f.id, f.cloud])));
  const timers = useRef<number[]>([]);
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  // The draft that was syncing when the app opened finishes on its own.
  useEffect(() => {
    const t = window.setTimeout(() => setStates((s) => (s.f1 === 'syncing' ? { ...s, f1: 'synced' } : s)), 2600);
    return () => {
      window.clearTimeout(t);
      timers.current.forEach((x) => window.clearTimeout(x));
    };
  }, []);

  const syncOne = (id: string, delay = 0) => {
    later(delay, () => setStates((s) => ({ ...s, [id]: 'syncing' })));
    later(delay + 1400, () => setStates((s) => ({ ...s, [id]: 'synced' })));
  };
  const tapFile = (id: string) => {
    const st = states[id];
    if (mode === 'phone') return toast('This phone only is on. Turn on cloud sync to upload.');
    if (st === 'synced') return toast('Already on the website too');
    if (st !== 'syncing') syncOne(id);
  };
  const syncAll = () => {
    if (mode === 'phone') return toast('Turn on cloud sync first');
    FILES.filter((f) => states[f.id] !== 'synced').forEach((f, i) => syncOne(f.id, i * 300));
  };
  const switchMode = (m: 'cloud' | 'phone') => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setMode(m);
    if (m === 'phone') setStates(Object.fromEntries(FILES.map((f) => [f.id, 'offline' as CloudState])));
    else FILES.forEach((f, i) => syncOne(f.id, i * 160));
  };

  const all = Object.values(states);
  const overall: CloudState = mode === 'phone' ? 'offline' : all.includes('syncing') ? 'syncing' : all.some((s) => s === 'queued' || s === 'offline') ? 'queued' : 'synced';
  const pending = all.filter((s) => s !== 'synced').length;

  return (
    <div className="a10-panel">
      <div className="a10-ph">
        <small>FILES</small>
        <h1>38 files in 6 folders</h1>
      </div>

      <div className="a10-card a10-cloud">
        <div className="a10-cloud-top">
          <span className="a10-cloud-ico"><CloudIcon state={overall} size={34} /></span>
          <span>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.b key={overall + pending} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.25, ease }}>
                {overall === 'synced' ? 'Everything synced' : overall === 'syncing' ? 'Syncing…' : overall === 'offline' ? 'Kept on this phone' : `${pending} not on the website yet`}
              </motion.b>
            </AnimatePresence>
            <small>{mode === 'cloud' ? 'Phone and website stay the same · 12.4 MB used' : 'Nothing uploads. The website will not see new files.'}</small>
          </span>
        </div>
        <div className="a10-meter big"><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: mode === 'cloud' ? 0.31 : 0 }} transition={{ duration: 0.8, ease }} /></div>
        <div className="a10-cloud-row">
          <div className="a10-mseg">
            {(['cloud', 'phone'] as const).map((m) => (
              <button key={m} className={mode === m ? 'on' : ''} onClick={() => switchMode(m)}>
                {mode === m && <motion.span className="a10-mseg-bg" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22, ease }} />}
                <span>{m === 'cloud' ? 'Cloud sync' : 'This phone only'}</span>
              </button>
            ))}
          </div>
          <button className="a10-ghost" onClick={syncAll}>Sync all</button>
        </div>
      </div>

      <div className="a10-label">Folders</div>
      <div className="a10-folders">
        {FOLDERS.map((f) => {
          const st: CloudState = mode === 'phone' ? 'offline' : f.cloud === 'syncing' && states.f1 === 'synced' ? 'synced' : f.cloud;
          return (
            <motion.button key={f.t} className="a10-folder" initial="rest" whileHover="play" whileTap="play" onClick={() => toast(`${f.t}: ${f.n} files`)}>
              <Icon name="folder" size={24} />
              <b>{f.t}</b>
              <small>{f.n} files</small>
              <span className="a10-folder-cloud"><CloudIcon state={st} size={18} /></span>
            </motion.button>
          );
        })}
      </div>

      <div className="a10-label">Recent <span className="a10-dim">tap a cloud to sync that file</span></div>
      <div className="a10-table">
        {FILES.map((f) => {
          const st = states[f.id];
          return (
            <div key={f.id} className="a10-tr a10-file">
              <span className={`a10-type t-${f.type}`}>{f.type}</span>
              <span className="a10-in-txt"><b>{f.t}</b><small>{f.folder} · {f.meta}</small></span>
              <button className={`a10-fcloud is-${st}`} onClick={() => tapFile(f.id)} aria-label={LABEL[st]}>
                <CloudIcon state={st} size={22} />
                <small>{LABEL[st]}</small>
              </button>
              {st === 'syncing' && <motion.span className="a10-in-bar" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.4, ease: 'linear' }} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
