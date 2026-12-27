import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';

import type { AppPage } from '../types';
import { ConvertG, GridG, L, Line, MergeG, MeG, OcrG, PageG, PencilG, PrinterG, ScanG, ShapesG, StampG, type PrinterState } from './glyphs';

export function StatusBar() {
  return (
    <div className="a7-status">
      <span>9:41</span>
      <span className="a7-status-r" aria-hidden="true">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" /><rect x="5" y="5.5" width="3" height="6.5" /><rect x="10" y="3" width="3" height="9" /><rect x="15" y="0" width="3" height="12" /></svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M1.5 4.2a9.5 9.5 0 0 1 13 0M4 7a6 6 0 0 1 8 0" /><rect x="7" y="9" width="2" height="2" fill="currentColor" stroke="none" /></svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none"><rect x="0.5" y="0.5" width="23" height="12" rx="2" stroke="currentColor" opacity="0.45" /><rect x="2" y="2" width="17" height="9" rx="1" fill="currentColor" /><rect x="24.5" y="4.5" width="2" height="4" fill="currentColor" opacity="0.45" /></svg>
      </span>
    </div>
  );
}

export function HomeBar() {
  return <div className="a7-homebar" aria-hidden="true" />;
}

// Two rings around the "+": the three most used tools close in, four more further out.
const ring = (r: number, deg: number) => ({ x: Math.cos((deg * Math.PI) / 180) * r, y: -Math.sin((deg * Math.PI) / 180) * r - 34 });
const MAKE: { label: string; to: AppPage; glyph: ReactNode; at: { x: number; y: number } }[] = [
  { label: 'Affidavit', to: 'tool', glyph: <StampG size={26} />, at: ring(104, 90) },
  { label: 'Scan & sign', to: 'create', glyph: <ScanG size={26} />, at: ring(104, 145) },
  { label: 'Convert', to: 'create', glyph: <ConvertG size={26} />, at: ring(104, 35) },
  { label: 'Text from photo', to: 'create', glyph: <OcrG size={26} />, at: ring(186, 150) },
  { label: 'Worksheet', to: 'create', glyph: <PencilG size={26} />, at: ring(186, 111) },
  { label: 'Canvas', to: 'create', glyph: <ShapesG size={26} />, at: ring(186, 69) },
  { label: 'Merge PDFs', to: 'create', glyph: <MergeG size={26} />, at: ring(186, 30) },
];

export function Dock({ page, onNavigate, printer = 'ready' }: { page: AppPage; onNavigate: (p: AppPage) => void; printer?: PrinterState }) {
  const [open, setOpen] = useState(false);
  const item = (id: AppPage, label: string, glyph: ReactNode) => {
    const on = page === id;
    return (
      <motion.button className={`a7-dock-i${on ? ' on' : ''}`} whileTap={{ scale: 0.82 }} onClick={() => onNavigate(id)} aria-label={label} aria-current={on ? 'page' : undefined}>
        {glyph}
        {on ? <motion.span layoutId="a7-dock-dot" className="a7-dock-dot" /> : null}
      </motion.button>
    );
  };

  return (
    <>
      <AnimatePresence>
        {open ? (
          <motion.div key="veil" className="a7-veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.p className="a7-veil-t" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 0.1 }}>
              Make something new
              <small>Tap one. The page opens filled with a sample.</small>
            </motion.p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="a7-radial" aria-hidden={!open}>
        <AnimatePresence>
          {open
            ? MAKE.map((m, i) => (
                <motion.button
                  key={m.label}
                  className="a7-burst"
                  initial={{ x: 0, y: 0, scale: 0.2, opacity: 0 }}
                  animate={{ x: m.at.x, y: m.at.y, scale: 1, opacity: 1 }}
                  exit={{ x: 0, y: 0, scale: 0.2, opacity: 0, transition: { duration: 0.18, delay: (MAKE.length - i) * 0.015 } }}
                  transition={{ type: 'spring', stiffness: 380, damping: 22, delay: i * 0.035 }}
                  whileTap={{ scale: 0.88 }}
                  onClick={() => {
                    setOpen(false);
                    onNavigate(m.to);
                  }}
                >
                  <span className="a7-burst-c">{m.glyph}</span>
                  <span className="a7-burst-l">{m.label}</span>
                </motion.button>
              ))
            : null}
        </AnimatePresence>
      </div>

      <nav className={`a7-dock${open ? ' open' : ''}`} aria-label="Main">
        {item('home', 'Pages', <PageG size={24} active={page === 'home'} />)}
        {item('create', 'Make', <GridG size={22} active={page === 'create'} />)}
        <motion.button className="a7-plus" whileTap={{ scale: 0.88 }} animate={{ rotate: open ? 135 : 0 }} transition={{ type: 'spring', stiffness: 420, damping: 20 }} onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close' : 'Make something new'} aria-expanded={open}>
          <Line d={L.plus} size={26} w={2.4} />
        </motion.button>
        {item('print', 'Print', <PrinterG size={24} state={printer} glow={page === 'print' || printer !== 'ready'} />)}
        {item('me', 'Me', <MeG size={22} active={page === 'me'} />)}
      </nav>
    </>
  );
}
