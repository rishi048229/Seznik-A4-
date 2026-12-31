import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import darkStill from '@/assets/images/print/fade-dark-still.webp';
import darkMoving from '@/assets/images/print/fade-dark.webp';
import lightStill from '@/assets/images/print/fade-light-still.webp';
import lightMoving from '@/assets/images/print/fade-light.webp';
import { Battery, Printer, X } from '~/components/icons/glyph';
import { cancelPrint, closeFinished, continuePrint, dropUnfinished, getPaperSetup, LOW_BATTERY, usePrinter, type PrinterSnapshot } from '~/lib/printer';
import './print-window.css';

const SCENES = { light: { moving: lightMoving, still: lightStill }, dark: { moving: darkMoving, still: darkStill } };

/**
 * What people see while the Seznik printer works: the page number, and why a thermal print needs a photocopy.
 * Mounted once (Layout). It can be made small to keep working; a print that stopped early goes on from here.
 */
export function PrintWindow() {
  const printer = usePrinter();
  const [small, setSmall] = useState(false);
  const { unfinished, finished } = printer;
  const printing = printer.status === 'printing' && !printer.quiet && Boolean(printer.progress);
  const phase = printer.progress?.phase;
  const open = printing || Boolean(unfinished) || Boolean(finished);

  // Each print starts large, and it opens again when it needs a sheet or has stopped.
  const needsYou = phase === 'waiting' || Boolean(unfinished);
  const [was, setWas] = useState({ open, needsYou });
  if (was.open !== open || was.needsYou !== needsYou) {
    setWas({ open, needsYou });
    if (!open || needsYou) setSmall(false);
  }
  if (!open) return null;
  return createPortal(
    small && printing ? <Corner printer={printer} onOpen={() => setSmall(false)} /> : <Card printer={printer} printing={printing} onSmall={() => setSmall(true)} />,
    document.body
  );
}

function pageLine(printer: PrinterSnapshot) {
  const p = printer.progress;
  if (!p) return '';
  const page = p.pages > 1 ? `page ${p.page} of ${p.pages}` : 'your page';
  const copy = p.copies > 1 ? `, copy ${p.copy} of ${p.copies}` : '';
  if (p.phase === 'waiting') return `Put in a sheet for ${page}${copy}`;
  if (p.phase === 'cooling') return 'Letting the printer cool down';
  return p.phase === 'preparing' && p.fraction === 0 ? 'Getting the pages ready' : `Printing ${page}${copy}`;
}

function Corner({ printer, onOpen }: { printer: PrinterSnapshot; onOpen: () => void }) {
  return (
    <button type="button" className="pw-corner" onClick={onOpen} aria-label={`${pageLine(printer)}. Show`}>
      <Printer size={20} />
      <span>{pageLine(printer)}</span>
      <i style={{ transform: `scaleX(${printer.progress?.fraction ?? 0})` }} />
    </button>
  );
}

function Card({ printer, printing, onSmall }: { printer: PrinterSnapshot; printing: boolean; onSmall: () => void }) {
  const card = useRef<HTMLDivElement>(null);
  const { progress, unfinished, battery } = printer;
  const close = printing ? onSmall : unfinished ? dropUnfinished : closeFinished;
  useEffect(() => {
    card.current?.focus();
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // A question on top of this window has the key first.
      if (event.key === 'Escape' && !document.querySelector('.dlg-root')) close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  const low = printer.batteryLow || (battery !== undefined && battery < LOW_BATTERY);
  const metres = progress && getPaperSetup().kind === 'roll' ? Math.round(progress.pages * progress.copies * 0.297) : 0;
  const title = printing
    ? pageLine(printer)
    : unfinished
      ? unfinished.why === 'part'
        ? `${unfinished.next - 1} of ${unfinished.total} pages printed`
        : `Stopped at page ${unfinished.next} of ${unfinished.total}`
      : printer.finished && printer.finished.pages > 1
        ? `All ${printer.finished.pages} pages printed`
        : 'Printed';
  const line = printing
    ? progress?.phase === 'cooling'
      ? 'The print head is hot after many pages. It goes on by itself in a minute or two.'
      : progress && progress.pages * progress.copies >= 20
        ? `A long print. Keep the printer plugged in${metres ? ` and about ${metres} m of paper ready` : ''}.`
        : ''
    : unfinished
      ? unfinished.why === 'part'
        ? 'Charge the printer, then print the rest.'
        : ((printer.status === 'error' && printer.error) || unfinished.message || 'The pages before it are out.')
      : '';

  return (
    <div className="pw-root">
      <div className="pw-scrim" onClick={close} />
      <div ref={card} className="pw-card" role="dialog" aria-modal="true" aria-labelledby="pw-title" tabIndex={-1}>
        <button type="button" className="pw-x" onClick={close} aria-label={printing ? 'Make small and keep working' : 'Close'}>
          <X size={18} />
        </button>
        <FadeScene />
        <div className="pw-keep">
          <b>Thermal paper fades with time</b>
          <span>Keep a photocopy of this document.</span>
        </div>
        <div className="pw-job">
          <h2 id="pw-title" aria-live="polite">
            {title}
          </h2>
          {printing && progress ? (
            <div className="pw-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress.fraction * 100)} aria-label="Print progress">
              <i style={{ transform: `scaleX(${progress.fraction})` }} />
            </div>
          ) : null}
          {line ? <p>{line}</p> : null}
          {low && printing ? (
            <p className="pw-low">
              <Battery size={18} /> Printer battery is low{battery !== undefined ? ` (${battery}%)` : ''}. Plug it in now.
            </p>
          ) : null}
        </div>
        <div className="pw-actions">
          {printing ? (
            <>
              <button type="button" className="btn btn-ghost" disabled={printer.cancelling} title="Stops after the page that has started" onClick={() => cancelPrint()}>
                {printer.cancelling ? 'Stopping…' : 'Stop'}
              </button>
              <button type="button" className="btn btn-primary" onClick={onSmall}>
                Keep working
              </button>
            </>
          ) : unfinished ? (
            <>
              <button type="button" className="btn btn-ghost" onClick={dropUnfinished}>
                Stop here
              </button>
              <button type="button" className="btn btn-primary" disabled={printer.status === 'connecting'} onClick={() => void continuePrint().catch(() => undefined)}>
                {printer.status === 'connecting' ? 'Connecting…' : `Go on from page ${unfinished.next}`}
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={closeFinished}>
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** The print comes out of the A4 Lite, a photocopy is laid beside it, days pass: the print fades and the copy stays. */
function FadeScene() {
  // The look of the page when the window opened.
  const [{ moving, still }] = useState(() => (document.documentElement.dataset.theme === 'dark' ? SCENES.dark : SCENES.light));
  return (
    <picture>
      <source srcSet={still} media="(prefers-reduced-motion: reduce)" />
      <img className="pw-scene" src={moving} width={800} height={500} alt="The thermal print fades with time. Its photocopy stays clear." />
    </picture>
  );
}
