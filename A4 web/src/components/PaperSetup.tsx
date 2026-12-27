import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, Ruler, ScanLine, X } from 'lucide-react';

import {
  CAL_MARKS,
  LIMITS,
  NO_CALIBRATION,
  PAPER_KIND_OPTIONS,
  ROLL_LENGTH_OPTIONS,
  calibrationFrom,
  isCalibrated,
  measuredProblem,
  readCalibration,
  type Calibration,
  type Measured,
  type PaperKind,
  type RollLength,
} from '@/lib/printer/paper';
import { NumberField, NumberInput } from '~/components/form';
import {
  PrinterError,
  cancelPrint,
  ensureConnected,
  findSheetEdge,
  getPrinter,
  printCalibrationPage,
  printerSupport,
  setPaperSetup,
  setPrinterSettings,
  usePaperSetup,
  usePrinter,
  usePrinterSettings,
  type PrintOptions,
} from '~/lib/printer';
import './paper-setup.css';

/**
 * The paper in an A4 printer: a roll or A4 sheets, the roll's page length, and the Calibrate dialog. One setup per
 * browser. The rules are in src/lib/printer/paper.ts, shared with the phone app.
 */

/** Roll or sheets also ends any special paper (labels, black mark, tattoo) chosen on the Printer page. */
function chooseKind(kind: PaperKind) {
  setPaperSetup({ kind });
  setPrinterSettings({ paper: 'continuous' });
}

function RollLengthInput() {
  const { rollMm } = usePaperSetup();
  return (
    <span className="paper-mm">
      <NumberInput className="input" aria-label="Page length in mm" value={rollMm} integer min={LIMITS.rollMm.min} max={LIMITS.rollMm.max} onChange={(mm) => setPaperSetup({ rollMm: mm })} /> mm
    </span>
  );
}

/** One line for the print bars: paper, length and Calibrate. Hidden where the choice does not apply. */
export function PaperBar({ options }: { options?: PrintOptions }) {
  const setup = usePaperSetup();
  const settings = usePrinterSettings();
  const printer = usePrinter();
  if (!printerSupport().any || printer.device?.model === 'TSPL' || options?.paper) return null;
  const special = settings.paper !== 'continuous';
  return (
    <div className="paper-bar" role="group" aria-label="Paper in the Seznik printer">
      <span className="paper-bar-label">Paper</span>
      <div className="segmented">
        {PAPER_KIND_OPTIONS.map((option) => (
          <button key={option.value} type="button" aria-pressed={!special && setup.kind === option.value} title={option.hint} onClick={() => chooseKind(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
      {!special && setup.kind === 'roll' && !options?.keepScale ? (
        <>
          <select className="input" aria-label="Page length on the roll" value={setup.rollLength} onChange={(event) => setPaperSetup({ rollLength: event.target.value as RollLength })}>
            {ROLL_LENGTH_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {setup.rollLength === 'custom' ? <RollLengthInput /> : null}
        </>
      ) : null}
      {special ? <span className="small muted">Special paper is set on the Printer page</span> : <CalibrateButton />}
    </div>
  );
}

/** The same choices with their hints, for the Printer page. */
export function PaperFields() {
  const setup = usePaperSetup();
  const special = usePrinterSettings().paper !== 'continuous';
  return (
    <div className="paper-fields">
      <div className="field">
        <span>Paper</span>
        <div className="choice-grid" role="group" aria-label="Paper">
          {PAPER_KIND_OPTIONS.map((option) => (
            <button key={option.value} type="button" className="choice" aria-pressed={!special && setup.kind === option.value} onClick={() => chooseKind(option.value)}>
              <b>{option.label}</b>
              <small>{option.hint}</small>
            </button>
          ))}
        </div>
      </div>
      {!special && setup.kind === 'roll' ? (
        <div className="field">
          <span>Page length</span>
          <div className="choice-grid" role="group" aria-label="Page length">
            {ROLL_LENGTH_OPTIONS.map((option) => (
              <button key={option.value} type="button" className="choice" aria-pressed={setup.rollLength === option.value} onClick={() => setPaperSetup({ rollLength: option.value })}>
                <b>{option.label}</b>
                <small>{option.hint}</small>
              </button>
            ))}
          </div>
          {setup.rollLength === 'custom' ? <RollLengthInput /> : null}
        </div>
      ) : null}
      {special ? null : (
        <div className="cal-actions" style={{ alignItems: 'center' }}>
          <CalibrateButton />
          <span className="small muted">{isCalibrated(setup.calibration[setup.kind]) ? 'Calibrated for this paper' : 'If the print sits too high, low or to one side'}</span>
        </div>
      )}
    </div>
  );
}

export function CalibrateButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
        <Ruler size={16} /> Calibrate
      </button>
      {open ? <CalibrateDialog onClose={() => setOpen(false)} /> : null}
    </>
  );
}

const NOT_MEASURED: Measured = { top: 0, left: 0, length: 0 };
const mmText = (value: number, plus: string, minus: string) => (value === 0 ? '0 mm' : `${Math.abs(value)} mm ${value > 0 ? plus : minus}`);

async function connectA4Printer() {
  await ensureConnected();
  if (getPrinter().device?.model === 'TSPL') throw new PrinterError('Calibration is only for the A4 printers.');
}

function CalibrateDialog({ onClose }: { onClose: () => void }) {
  const setup = usePaperSetup();
  const printer = usePrinter();
  const kind = setup.kind;
  const sheet = kind === 'sheet';
  const calibration = setup.calibration[kind];
  const [measured, setMeasured] = useState(NOT_MEASURED);
  const [problem, setProblem] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const busy = printer.status === 'connecting' || printer.status === 'printing';
  const waiting = printer.progress?.phase === 'waiting';
  const card = useRef<HTMLDivElement>(null);

  // Focus goes into the dialog and back to the button afterwards; the page behind does not scroll.
  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    card.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = overflow;
      before?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        // "Put in the next A4 sheet" is on top: Escape cancels that first.
        if (waiting) cancelPrint();
        else onClose();
        return;
      }
      if (event.key !== 'Tab' || !card.current) return;
      const inside = waiting ? document.querySelector('.dlg-loading') : card.current;
      const items = [...(inside ?? card.current).querySelectorAll<HTMLElement>('button:not([disabled]), input')];
      if (!items.length) return;
      const at = items.indexOf(document.activeElement as HTMLElement);
      const next = event.shiftKey ? (at <= 0 ? items.length - 1 : -1) : at < 0 || at === items.length - 1 ? 0 : -1;
      if (next < 0) return;
      event.preventDefault();
      items[next].focus();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, waiting]);

  const run = async (task: () => Promise<void>, done: string, before = '') => {
    setNote(null);
    try {
      await connectA4Printer();
      await task();
      setNote({ text: before + done });
    } catch (error) {
      if (error instanceof PrinterError && error.code === 'cancelled') setNote(before ? { text: `${before}The check page was not printed.` } : null);
      else setNote({ text: before + (error instanceof Error ? error.message : 'The printer did not print.'), bad: true });
    }
  };

  const save = (next: Calibration) => setPaperSetup({ calibration: { ...setup.calibration, [kind]: readCalibration(next) } });
  const checkPage = (before = '') => run(() => printCalibrationPage(true), 'The check page is printed. Measure it again: it should match the numbers on it.', before);

  const measure = (key: keyof Measured, value: number) => {
    setMeasured((previous) => ({ ...previous, [key]: value }));
    setProblem(null);
  };
  const saveMeasured = () => {
    // A roll has no top edge to measure from.
    const values = sheet ? measured : { ...measured, top: CAL_MARKS.top };
    const wrong = values.top && values.left && values.length ? measuredProblem(values, kind) : `Type ${sheet ? 'all three' : 'both'} numbers first.`;
    setProblem(wrong);
    if (wrong) return;
    save(calibrationFrom(values, kind));
    void checkPage('Saved. ');
  };

  const steps = [
    ...(sheet
      ? [
          {
            title: 'Find the sheet edge',
            body: (
              <>
                <p>Put an A4 sheet in the printer. It learns where a sheet starts and ends, and may push out a sheet or two.</p>
                <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => void run(findSheetEdge, 'Sent to the printer. When the paper stops moving, go to step 2.')}>
                  <ScanLine size={16} /> Find the sheet edge
                </button>
              </>
            ),
          },
        ]
      : []),
    {
      title: 'Print the calibration page',
      body: (
        <>
          <p>It has lines marked A, B and C to measure with a ruler.</p>
          <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => void run(() => printCalibrationPage(false), 'Printed. Now measure the page with a ruler.')}>
            <Printer size={16} /> Print the page
          </button>
        </>
      ),
    },
    {
      title: 'Measure this page, in mm',
      body: (
        <>
          <div className="cal-measures">
            {sheet ? <NumberField label="Top edge to line A" hint={`Should be ${CAL_MARKS.top} mm`} value={measured.top} onChange={(value) => measure('top', value)} /> : null}
            <NumberField label="Left edge to line B" hint={`Should be ${CAL_MARKS.left} mm`} value={measured.left} onChange={(value) => measure('left', value)} />
            <NumberField label="Line A to line C" hint={`Should be ${CAL_MARKS.length} mm`} value={measured.length} onChange={(value) => measure('length', value)} />
          </div>
          {problem ? (
            <p className="form-error" role="alert">
              {problem}
            </p>
          ) : null}
        </>
      ),
    },
    {
      title: 'Save and check',
      body: (
        <>
          <p>Saves the correction and prints a check page with it.</p>
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={saveMeasured}>
            <Printer size={16} /> Save and print
          </button>
        </>
      ),
    },
  ];

  const nudge = (label: string, value: string, minus: string, plus: string, move: (by: 1 | -1) => Calibration) => (
    <div className="cal-nudge" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => save(move(-1))}>
        {minus}
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => save(move(1))}>
        {plus}
      </button>
    </div>
  );

  // On <body>: print bars sit in transformed / sticky panels that would trap a fixed overlay.
  return createPortal(
    <div className="dlg-root" onMouseDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
      <div className="dlg-backdrop" />
      <div ref={card} className="dlg-card cal-card" role="dialog" aria-modal="true" aria-labelledby="cal-title" aria-describedby="cal-intro" tabIndex={-1}>
        <div className="cal-head">
          <div>
            <h2 id="cal-title" className="dlg-title">
              Calibrate {sheet ? 'A4 sheets' : 'the paper roll'}
            </h2>
            <p id="cal-intro">Do this once for your paper, so every print sits in the right place and has the right size.</p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <ol className="cal-steps">
          {steps.map((step, index) => (
            <li key={step.title} className="cal-step">
              <span className="cal-number" aria-hidden>
                {index + 1}
              </span>
              <div className="cal-body">
                <h3>{step.title}</h3>
                {step.body}
              </div>
            </li>
          ))}
        </ol>
        <div role="status">
          {busy ? (
            <p className="cal-note">{printer.status === 'connecting' ? 'Pick your printer in the browser’s list…' : waiting ? 'Waiting for an A4 sheet…' : 'The printer is working…'}</p>
          ) : note ? (
            <p className={`cal-note${note.bad ? ' is-problem' : ''}`}>{note.text}</p>
          ) : null}
        </div>
        <div className="cal-fine">
          <h3>Small changes</h3>
          <p>If the check page is still a little off, move the print here. It is saved straight away.</p>
          {sheet ? nudge('Up or down', mmText(calibration.topMm, 'down', 'up'), 'Up', 'Down', (by) => ({ ...calibration, topMm: calibration.topMm + by * 0.5 })) : null}
          {nudge('Left or right', mmText(calibration.leftMm, 'right', 'left'), 'Left', 'Right', (by) => ({ ...calibration, leftMm: calibration.leftMm + by * 0.5 }))}
          {nudge('Length', `${calibration.lengthPct}%`, 'Shorter', 'Longer', (by) => ({ ...calibration, lengthPct: calibration.lengthPct + by * 0.2 }))}
          <div className="cal-actions">
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => void checkPage()}>
              <Printer size={16} /> Print a check page
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={!isCalibrated(calibration)}
              onClick={() => {
                save(NO_CALIBRATION);
                setNote({ text: 'Reset. Pages print without a correction now.' });
              }}>
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
