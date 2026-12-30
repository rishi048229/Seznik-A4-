import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BlackMark, Calibrate, Contrast, Copy, FileText, Minus, PaperRoll, Plus, Printer, ScanLine, SheetA4, X } from '~/components/icons/glyph';

import {
  CAL_MARKS,
  LIMITS,
  NO_CALIBRATION,
  PAPER_KIND_OPTIONS,
  ROLL_LENGTH_OPTIONS,
  SHEET_SIZES,
  SHEET_SIZE_OPTIONS,
  calibrationFrom,
  isCalibrated,
  measuredProblem,
  readCalibration,
  type Calibration,
  type Measured,
  type PaperKind,
} from '@/lib/printer/paper';
import { StoryBox } from '~/components/icons/story/StoryIcon';
import { NumberField, NumberInput } from '~/components/form';
import { PagePicker } from '~/components/PagePicker';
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
 * The paper in an A4 printer: a roll, sheets or black mark paper, its length, and the Calibrate dialog. One setup per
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

const KIND_ART: Record<PaperKind, ReactNode> = { roll: <PaperRoll />, sheet: <SheetA4 />, mark: <BlackMark /> };
const KIND_ICON: Record<PaperKind, ReactNode> = { roll: <PaperRoll size={24} />, sheet: <SheetA4 size={24} />, mark: <BlackMark size={24} /> };
const KINDS = PAPER_KIND_OPTIONS.map((option) => ({ ...option, icon: KIND_ART[option.value] }));
/** SDK density behind each word. */
export const DARKNESS_OPTIONS = [
  { value: 2, label: 'Draft' },
  { value: 7, label: 'Standard' },
  { value: 12, label: 'Best' },
];

type Tab = { id: string; icon: ReactNode; label: string; value: string; changed?: boolean; pane: ReactNode };
type PageChoice = { count: number; range: string; setRange: (range: string) => void };

/** Print settings as in a photo editor: a bar of icons, and the choices of the picked one just above it. The same bar as in the phone app. */
export function PaperBar({ options, copies, onCopies, pages }: { options?: PrintOptions; copies?: number; onCopies?: (copies: number) => void; /** Which pages of a file with more than one. */ pages?: PageChoice }) {
  const setup = usePaperSetup();
  const settings = usePrinterSettings();
  const printer = usePrinter();
  const [chosen, setChosen] = useState('paper');
  const [calibrating, setCalibrating] = useState(false);
  const id = useId();
  const picker = pages && pages.count > 1 ? <PagePicker count={pages.count} range={pages.range} onChange={pages.setRange} /> : null;
  // No paper to set up here, but any printer can print some of the pages.
  if (!printerSupport().any || printer.device?.model === 'TSPL' || options?.paper) return picker;
  const special = settings.paper !== 'continuous';
  const roll = setup.kind === 'roll';
  const sized = !special && !(roll && options?.keepScale);
  const kind = PAPER_KIND_OPTIONS.find((option) => option.value === setup.kind);
  const calibrated = isCalibrated(setup.calibration[setup.kind]);
  const darkness = DARKNESS_OPTIONS.find((option) => option.value === settings.density)?.label ?? 'Standard';
  const tabs: Tab[] = [
    ...(picker && pages ? [{ id: 'pages', icon: <FileText size={24} />, label: 'Pages', value: pages.range === 'all' ? 'All' : 'Some', changed: pages.range !== 'all', pane: picker }] : []),
    {
      id: 'paper',
      icon: special ? <Printer size={24} /> : KIND_ICON[setup.kind],
      label: 'Paper',
      value: special ? 'Special paper' : (kind?.label ?? ''),
      changed: special,
      pane: (
        <>
          <div className="ed-picks" role="group" aria-label="Paper in the printer">
            {PAPER_KIND_OPTIONS.map((option) => (
              <button key={option.value} type="button" className="ed-pick" aria-pressed={!special && setup.kind === option.value} title={option.hint} onClick={() => chooseKind(option.value)}>
                {KIND_ICON[option.value]}
                {option.label}
              </button>
            ))}
          </div>
          {sized ? <PaperSizeTrack /> : <small className="choice-hint">{special ? 'Special paper is chosen on the Printer page. Pick one of these to print on normal paper.' : kind?.hint}</small>}
        </>
      ),
    },
    {
      id: 'darkness',
      icon: <Contrast size={24} />,
      label: 'Darkness',
      value: darkness,
      pane: (
        <>
          <div className="ed-picks" role="group" aria-label="How dark it prints">
            {DARKNESS_OPTIONS.map((option) => (
              <button key={option.value} type="button" className="ed-pick" aria-pressed={darkness === option.label} onClick={() => setPrinterSettings({ density: option.value })}>
                <span className="ed-ink" style={{ opacity: 0.35 + 0.325 * DARKNESS_OPTIONS.indexOf(option) }} aria-hidden>
                  Aa
                </span>
                {option.label}
              </button>
            ))}
          </div>
          <small className="choice-hint">Best is the darkest and easiest to read. Draft is light and saves battery.</small>
        </>
      ),
    },
    ...(special
      ? []
      : [
          {
            id: 'calibrate',
            icon: <Calibrate size={24} />,
            label: 'Calibrate',
            value: calibrated ? 'Done' : 'Not done',
            pane: (
              <>
                <small className="choice-hint">{calibrated ? 'Calibrate is done for this paper. Do it again if prints have moved.' : 'If the print sits too high, low or to one side, set it right once with a ruler.'}</small>
                <button type="button" className="btn btn-ghost" onClick={() => setCalibrating(true)}>
                  <Calibrate size={18} /> {calibrated ? 'Calibrate again' : 'Calibrate this paper'}
                </button>
              </>
            ),
          },
        ]),
    ...(copies === undefined || !onCopies
      ? []
      : [
          {
            id: 'copies',
            icon: <Copy size={24} />,
            label: 'Copies',
            value: String(copies),
            changed: copies > 1,
            pane: (
              <>
                <div className="count-stepper" role="group" aria-label="Copies">
                  <button type="button" aria-label="Fewer copies" disabled={copies <= 1} onClick={() => onCopies(copies - 1)}>
                    <Minus size={18} />
                  </button>
                  <output aria-live="polite">{copies}</output>
                  <button type="button" aria-label="More copies" disabled={copies >= 99} onClick={() => onCopies(copies + 1)}>
                    <Plus size={18} />
                  </button>
                </div>
                <small className="choice-hint">Copies of each page</small>
              </>
            ),
          },
        ]),
  ];
  const open = tabs.find((tab) => tab.id === chosen) ?? tabs[0];
  return (
    <div className="ed-bar">
      <div key={open.id} id={`${id}-pane`} role="tabpanel" aria-labelledby={`${id}-${open.id}`} className="ed-pane fade-in">
        {open.pane}
      </div>
      <div className="ed-tabs" role="tablist" aria-label="Print settings">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`${id}-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={tab === open}
            aria-controls={`${id}-pane`}
            tabIndex={tab === open ? 0 : -1}
            title={`${tab.label}: ${tab.value}`}
            className={tab.changed ? 'is-changed' : undefined}
            onClick={() => setChosen(tab.id)}
            onKeyDown={(event) => {
              const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
              if (!by) return;
              const next = tabs[(tabs.indexOf(tab) + by + tabs.length) % tabs.length];
              setChosen(next.id);
              document.getElementById(`${id}-${next.id}`)?.focus();
            }}>
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>
      {calibrating ? <CalibrateDialog onClose={() => setCalibrating(false)} /> : null}
    </div>
  );
}

/** Words side by side in one track, with the hint of the chosen one below. */
function Choices<T extends string | number>({ label, value, options, onChange }: { label: string; value: T | undefined; options: readonly { value: T; label: string; hint?: string }[]; onChange: (value: T) => void }) {
  const hint = options.find((option) => option.value === value)?.hint;
  return (
    <div className="field">
      <span>{label}</span>
      <div className="segmented" role="group" aria-label={label}>
        {options.map((option) => (
          <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
      {hint ? <small className="choice-hint">{hint}</small> : null}
    </div>
  );
}

function PaperKindField() {
  const setup = usePaperSetup();
  const special = usePrinterSettings().paper !== 'continuous';
  return (
    <div className="field">
      <span>Paper in the printer</span>
      <div className="choice-grid is-three" role="group" aria-label="Paper in the printer">
        {KINDS.map((option) => (
          <button key={option.value} type="button" className="choice" aria-pressed={!special && setup.kind === option.value} title={option.hint} onClick={() => chooseKind(option.value)}>
            <StoryBox className="choice-art">{option.icon}</StoryBox>
            <b>{option.label}</b>
          </button>
        ))}
      </div>
      <small className="choice-hint">{special ? 'Special paper is chosen on the Printer page. Pick one of these to print on normal paper.' : KINDS.find((option) => option.value === setup.kind)?.hint}</small>
    </div>
  );
}

/** The same choice without its heading, for the bar. */
function PaperSizeTrack() {
  const setup = usePaperSetup();
  const roll = setup.kind === 'roll';
  return (
    <div className="ed-size">
      <div className="segmented" role="group" aria-label={roll ? 'Page length' : 'Paper size'}>
        {roll
          ? ROLL_LENGTH_OPTIONS.map((option) => (
              <button key={option.value} type="button" title={option.hint} aria-pressed={setup.rollLength === option.value} onClick={() => setPaperSetup({ rollLength: option.value })}>
                {option.label}
              </button>
            ))
          : SHEET_SIZE_OPTIONS.map((option) => (
              <button key={option.value} type="button" title={option.hint} aria-pressed={setup.size === option.value} onClick={() => setPaperSetup({ size: option.value })}>
                {option.label}
              </button>
            ))}
      </div>
      {roll && setup.rollLength === 'custom' ? <RollLengthInput /> : null}
    </div>
  );
}

/** The length of a page on a roll, or the size of a sheet. */
function PaperSizeField() {
  const setup = usePaperSetup();
  if (setup.kind !== 'roll') return <Choices label="Paper size" value={setup.size} options={SHEET_SIZE_OPTIONS} onChange={(size) => setPaperSetup({ size })} />;
  return (
    <>
      <Choices label="Page length" value={setup.rollLength} options={ROLL_LENGTH_OPTIONS} onChange={(rollLength) => setPaperSetup({ rollLength })} />
      {setup.rollLength === 'custom' ? <RollLengthInput /> : null}
    </>
  );
}

/** Which paper, its length or size, and Calibrate: all of it, for the Printer page. */
export function PaperFields({ keepScale }: { keepScale?: boolean }) {
  const setup = usePaperSetup();
  const special = usePrinterSettings().paper !== 'continuous';
  return (
    <div className="paper-fields">
      <PaperKindField />
      {special || (setup.kind === 'roll' && keepScale) ? null : <PaperSizeField />}
      {special ? null : (
        <div className="cal-row">
          <StoryBox className="print-panel-art">
            <Calibrate />
          </StoryBox>
          <span className="print-panel-text">
            <b>Calibrate paper</b>
            <small>{isCalibrated(setup.calibration[setup.kind]) ? 'Done for this paper' : 'If the print sits too high, low or to one side'}</small>
          </span>
          <CalibrateButton />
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
        <Calibrate size={16} /> Calibrate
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
  const sheet = kind !== 'roll';
  const mark = kind === 'mark';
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
        // "Put in the next sheet" is on top: Escape cancels that first.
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

  const run = async (task: () => Promise<void | boolean>, done: string, before = '') => {
    setNote(null);
    try {
      await connectA4Printer();
      const sure = await task();
      setNote({ text: before + (sure === false ? 'The printer did not say if it found it. Print the page in step 2 to check.' : done) });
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
            title: mark ? 'Find the black mark' : 'Find the sheet edge',
            body: (
              <>
                <p>Put {mark ? 'the paper' : `a ${SHEET_SIZES[setup.size].label} sheet`} in the printer. {mark ? 'It moves to the next black mark and stops at the tear line.' : 'The printer moves it until it finds the end of the sheet.'}</p>
                <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => void run(findSheetEdge, mark ? 'Check that the tear line is at the tear bar. If it stopped half way, press it again.' : 'Check that the sheet moved to its end. If it stopped half way, press it again.')}>
                  <ScanLine size={16} /> {mark ? 'Find the black mark' : 'Find the sheet edge'}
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
              Calibrate {mark ? 'black mark paper' : sheet ? 'sheet paper' : 'the paper roll'}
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
            <p className="cal-note">{printer.status === 'connecting' ? 'Pick your printer in the browser’s list…' : waiting ? 'Waiting for a sheet…' : 'The printer is working…'}</p>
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
