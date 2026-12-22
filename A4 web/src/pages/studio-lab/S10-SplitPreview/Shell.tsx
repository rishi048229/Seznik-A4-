import { Bluetooth, Check, ChevronUp, Download, FileText, Minus, MoreHorizontal, Plus, Printer, Send, Smartphone, Usb } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import type { StudioPage } from '../types';
import { PRINTER, USER } from './data';
import { EASE } from './kit';

const NAV: { id: StudioPage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'create', label: 'Create' },
  { id: 'bills', label: 'Bills' },
  { id: 'me', label: 'Me' },
];

export type PrintDoc = { title: string; pages: number };

export function Shell({ page, onNavigate, doc, children }: { page: StudioPage; onNavigate: (p: StudioPage) => void; doc: PrintDoc; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <div className="s10-app">
      <header className="s10-top">
        <a className="s10-brand" href="#home" onClick={(e) => { e.preventDefault(); onNavigate('home'); }} aria-label="Seznik A4 Studio, home">
          <img src="/favicon.svg" alt="" width={28} height={28} />
          <span>
            Seznik <b>A4</b>
          </span>
          <em>Studio</em>
        </a>
        <nav className="s10-nav" aria-label="Studio">
          {NAV.map((n) => {
            const on = n.id === page;
            return (
              <button key={n.id} type="button" className={on ? 'is-on' : ''} aria-current={on ? 'page' : undefined} onClick={() => onNavigate(n.id)}>
                {n.label}
                {on ? <motion.span layoutId="s10-underline" className="s10-underline" transition={{ type: 'spring', stiffness: 520, damping: 40 }} /> : null}
              </button>
            );
          })}
        </nav>
        <div className="s10-top-right">
          <span className="s10-sync" title="Cloud sync is on">
            <span className="s10-sync-dot" />
            <span className="s10-sync-text">Synced 2 min ago</span>
          </span>
          <span className="s10-pstat">
            <Printer size={15} />
            <span>{PRINTER.name}</span>
            <em>Ready</em>
          </span>
          <button type="button" className="s10-me-btn" onClick={() => onNavigate('me')} aria-label={`${USER.name}, your account`}>
            {USER.initials}
          </button>
        </div>
      </header>

      <motion.main key={page} className="s10-main" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35, ease: EASE }}>
        {children}
      </motion.main>

      <PrintBar doc={doc} />
    </div>
  );
}

function PrintBar({ doc }: { doc: PrintDoc }) {
  const [copies, setCopies] = useState(1);
  const [state, setState] = useState<'idle' | 'printing' | 'done'>('idle');
  const [toast, setToast] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [more, setMore] = useState(false);
  const [target, setTarget] = useState<'hd' | 'lite'>('hd');
  const wrap = useRef<HTMLDivElement>(null);
  const total = doc.pages * copies;

  useEffect(() => {
    if (state === 'idle') return;
    const t = setTimeout(() => {
      if (state === 'printing') {
        setState('done');
        setToast(target === 'hd' ? `Printed ${total} ${total === 1 ? 'page' : 'pages'} on A4 HD` : 'Sent to Pixel 8. It is printing on A4 Lite');
      } else setState('idle');
    }, state === 'printing' ? 1900 : 1600);
    return () => clearTimeout(t);
  }, [state, total, target]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!menu && !more) return;
    const off = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) {
        setMenu(false);
        setMore(false);
      }
    };
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, [menu, more]);

  return (
    <div className="s10-bar" ref={wrap} role="region" aria-label="Print">
      <AnimatePresence>
        {state === 'printing' ? (
          <motion.span className="s10-bar-progress" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }} transition={{ duration: 1.8, ease: 'linear' }} />
        ) : null}
      </AnimatePresence>
      <AnimatePresence>
        {toast ? (
          <motion.div className="s10-toast" role="status" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.22, ease: EASE }}>
            <Check size={16} /> {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="s10-bar-in">
        <div className="s10-bar-doc">
          <span className="s10-bar-icon">
            <FileText size={17} />
          </span>
          <span>
            <b>{doc.title}</b>
            <small>
              A4 · {doc.pages} {doc.pages === 1 ? 'page' : 'pages'} · black on thermal paper
            </small>
          </span>
        </div>

        <div className="s10-bar-printer">
          <button type="button" className="s10-bar-sel" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <span className="s10-dot" />
            {target === 'hd' ? 'A4 HD · USB' : 'A4 Lite · via Pixel 8'}
            <ChevronUp size={15} />
          </button>
          <AnimatePresence>
            {menu ? (
              <motion.div className="s10-menu" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.18, ease: EASE }}>
                <small>Print on</small>
                <button type="button" className={target === 'hd' ? 'is-on' : ''} onClick={() => { setTarget('hd'); setMenu(false); }}>
                  <Usb size={16} />
                  <span>
                    <b>A4 HD</b>
                    <small>Connected to this laptop by USB · 64% battery</small>
                  </span>
                  {target === 'hd' ? <Check size={16} /> : null}
                </button>
                <button type="button" className={target === 'lite' ? 'is-on' : ''} onClick={() => { setTarget('lite'); setMenu(false); }}>
                  <Bluetooth size={16} />
                  <span>
                    <b>A4 Lite</b>
                    <small>Print from anywhere: goes to Pixel 8, at the shop</small>
                  </span>
                  {target === 'lite' ? <Check size={16} /> : null}
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <div className="s10-stepper" role="group" aria-label="Copies">
          <button type="button" aria-label="One copy less" onClick={() => setCopies((c) => Math.max(1, c - 1))} disabled={copies === 1}>
            <Minus size={14} />
          </button>
          <span>
            <b>{copies}</b> {copies === 1 ? 'copy' : 'copies'}
          </span>
          <button type="button" aria-label="One copy more" onClick={() => setCopies((c) => Math.min(20, c + 1))}>
            <Plus size={14} />
          </button>
        </div>

        <div className="s10-bar-actions">
          <button type="button" className="s10-btn s10-btn-line s10-hide-sm">
            <Download size={16} /> Save PDF
          </button>
          <button type="button" className="s10-btn s10-btn-line s10-hide-sm" onClick={() => setToast('Sent to Pixel 8. Tap print there')}>
            <Smartphone size={16} /> Send to phone
          </button>
          <div className="s10-more-wrap s10-show-sm">
            <button type="button" className="s10-btn s10-btn-line s10-btn-icon" aria-label="More ways to print" aria-expanded={more} onClick={() => setMore((m) => !m)}>
              <MoreHorizontal size={18} />
            </button>
            <AnimatePresence>
              {more ? (
                <motion.div className="s10-menu s10-menu-right" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.18, ease: EASE }}>
                  <button type="button" onClick={() => setMore(false)}>
                    <Download size={16} /> <span>Save PDF</span>
                  </button>
                  <button type="button" onClick={() => { setMore(false); setToast('Sent to Pixel 8. Tap print there'); }}>
                    <Send size={16} /> <span>Send to phone</span>
                  </button>
                  <button type="button" onClick={() => setMore(false)}>
                    <Printer size={16} /> <span>Print with another printer…</span>
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
          <motion.button type="button" className={`s10-btn s10-btn-print is-${state}`} whileTap={{ scale: 0.97 }} onClick={() => state === 'idle' && setState('printing')}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={state} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.16 }}>
                {state === 'idle' ? (
                  <>
                    <Printer size={17} /> Print on Seznik
                  </>
                ) : state === 'printing' ? (
                  <>
                    <span className="s10-spinner" /> Printing {total > 1 ? `${total} pages` : ''}…
                  </>
                ) : (
                  <>
                    <Check size={17} /> Printed
                  </>
                )}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
