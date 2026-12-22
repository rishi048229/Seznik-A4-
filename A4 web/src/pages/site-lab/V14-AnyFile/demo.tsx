/**
 * V14 hero demo: drag (or tap) a sample file onto the A4 page. It converts to a PDF, gets a highlight, a
 * signature and a stamp, then prints from the A4 Lite. Plays through the samples on its own until touched.
 */
import { Check, Download, Highlighter, MousePointerClick, PenLine, Printer as PrinterIcon, RefreshCw, Stamp, type LucideIcon } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type DragEvent } from 'react';

import { seg, useInView } from '../a4kit/core';
import { FILE_DOC, FILE_INFO, FileIcon, Printer } from '../a4kit/devices';
import { Doc } from '../a4kit/docs';

type Kind = 'word' | 'md' | 'scan' | 'image';
const ORDER: Kind[] = ['word', 'md', 'scan', 'image'];
const MS = 7800;
const HOLD = 1800;

const STEPS: { label: string; icon: LucideIcon; a: number; b: number }[] = [
  { label: 'Drop', icon: Download, a: 0, b: 0.1 },
  { label: 'Convert', icon: RefreshCw, a: 0.1, b: 0.36 },
  { label: 'Edit', icon: PenLine, a: 0.36, b: 0.7 },
  { label: 'Print', icon: PrinterIcon, a: 0.7, b: 0.98 },
];

export function HeroDemo() {
  const reduce = !!useReducedMotion();
  const [ref, inView] = useInView<HTMLDivElement>(0.15);
  const [file, setFile] = useState<Kind>('word');
  const [t, setT] = useState(reduce ? 0.99 : 0);
  const [over, setOver] = useState(false);
  const st = useRef({ start: 0, file: 'word' as Kind, elapsed: 0 });

  const start = useCallback(
    (k: Kind) => {
      st.current = { start: performance.now(), file: k, elapsed: 0 };
      setFile(k);
      setT(reduce ? 0.99 : 0);
    },
    [reduce]
  );

  useEffect(() => {
    if (reduce || !inView) return;
    let raf = 0;
    // resume from where we were
    st.current.start = performance.now() - st.current.elapsed;
    const tick = (now: number) => {
      const el = now - st.current.start;
      st.current.elapsed = el;
      if (el > MS + HOLD) {
        const next = ORDER[(ORDER.indexOf(st.current.file) + 1) % ORDER.length];
        st.current = { start: now, file: next, elapsed: 0 };
        setFile(next);
        setT(0);
      } else setT(Math.min(1, el / MS));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce]);

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const k = e.dataTransfer.getData('text/x-seznik-file') as Kind;
    if (ORDER.includes(k)) start(k);
  };

  const land = seg(t, 0, 0.1);
  const reveal = seg(t, 0.12, 0.34);
  const hi = seg(t, 0.38, 0.47);
  const sig = seg(t, 0.49, 0.6);
  const stamp = t > 0.64 ? 1 : 0;
  const p = seg(t, 0.74, 0.97);
  const phase = STEPS.findIndex((s) => t < s.b);
  const tool = t < 0.36 ? -1 : t < 0.48 ? 0 : t < 0.62 ? 1 : t < 0.7 ? 2 : -1;
  const doc = FILE_DOC[file];
  const edits = { hi, sig, stamp };
  const status =
    t < 0.1 ? 'Dropped' : t < 0.36 ? `Converting to PDF · ${Math.round(reveal * 100)}%` : t < 0.7 ? 'PDF · editing' : t < 0.98 ? 'Printing on A4 Lite' : 'Printed';

  return (
    <div ref={ref} className="v14-demo" aria-label="Interactive demo: turn a file into a printed A4 page">
      <div className="v14-demo-steps" aria-hidden>
        {STEPS.map((s, i) => (
          <span key={s.label} className={`${i === phase ? 'on' : ''} ${i < phase || t >= 0.98 ? 'done' : ''}`}>
            <i className="v14-demo-step-ic">{i < phase || t >= 0.98 ? <Check size={13} /> : <s.icon size={13} />}</i>
            {s.label}
            <b style={{ transform: `scaleX(${seg(t, s.a, s.b)})` }} />
          </span>
        ))}
      </div>

      <div className="v14-demo-body">
        <div className="v14-demo-tray">
          <p className="v14-demo-hint">
            <MousePointerClick size={15} aria-hidden /> Drag a file onto the page, or tap one
          </p>
          <div className="v14-demo-files">
            {ORDER.map((k) => (
              <button
                key={k}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/x-seznik-file', k);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => start(k)}
                aria-pressed={file === k}
                className={`v14-demo-file ${file === k ? 'on' : ''}`}
                style={{ '--fc': FILE_INFO[k].color } as CSSProperties}>
                <FileIcon kind={k} />
                <span>
                  <b>{FILE_INFO[k].label}</b>
                  <small>{FILE_INFO[k].name}</small>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="v14-demo-stage">
          <div
            className={`v14-drop ${over ? 'over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={onDrop}>
            <div className="v14-drop-page" key={file}>
              <div className="v14-drop-doc" style={{ clipPath: `inset(0 0 ${100 - reveal * 100}% 0)` }}>
                <Doc kind={doc} edits={edits} />
              </div>
              {reveal > 0 && reveal < 1 ? <i className="v14-scanline" style={{ top: `${reveal * 100}%` }} aria-hidden /> : null}
              <span className="v14-drop-icon" style={{ opacity: 1 - seg(t, 0.16, 0.3), transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * land - 0.25 * seg(t, 0.16, 0.3)})` }} aria-hidden>
                <FileIcon kind={file} />
              </span>
              <div className={`v14-tools ${tool >= 0 ? 'on' : ''}`} aria-hidden>
                {[Highlighter, PenLine, Stamp].map((Ic, i) => (
                  <i key={i} className={tool === i ? 'on' : ''}>
                    <Ic size={14} />
                  </i>
                ))}
              </div>
              <span className={`v14-status ${t >= 0.98 ? 'ok' : ''}`}>
                {t >= 0.98 ? <Check size={13} aria-hidden /> : <i className="v14-status-dot" aria-hidden />}
                {status}
              </span>
            </div>
            {over ? <span className="v14-drop-over">Drop to convert</span> : null}
          </div>
          <div className="v14-demo-printer">
            <span className="v14-demo-plabel">A4 Lite · Bluetooth</span>
            <Printer model="lite" p={p} busy={t > 0.7 && t < 0.98} page={<Doc kind={doc} edits={{ hi, sig, stamp }} className="v14-printed" />} />
          </div>
        </div>
      </div>
    </div>
  );
}
