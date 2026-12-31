import { useState } from 'react';
import { ChevronLeft, ChevronRight, Shuffle } from '~/components/icons/glyph';
import { useSearchParams } from 'react-router';

import {
  MONTH_NAMES,
  PAPER_SECTIONS,
  PAPER_TYPES,
  defaultPaperOptions,
  isPaperTypeId,
  paperDocTitle,
  paperHtml,
  paperInfo,
  paperPageCount,
  paperThumbSvg,
  switchPaperType,
  type LineWeight,
  type MathsOp,
  type PaperOptions,
  type PaperSectionId,
  type PaperTypeId,
} from '@/lib/printables/paper';
import { EditorPage, Group, Segmented, TextField, Toggle } from '~/components/ui';
import { Stepper } from '~/pages/kids/Stepper';

import './kids.css';

const WEIGHT_OPTIONS: { value: LineWeight; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'normal', label: 'Normal' },
  { value: 'dark', label: 'Dark' },
];

const OP_OPTIONS: { value: MathsOp; label: string }[] = [
  { value: 'add', label: 'Add' },
  { value: 'sub', label: 'Subtract' },
  { value: 'mul', label: 'Multiply' },
  { value: 'mix', label: 'Mixed' },
];

const DIGIT_OPTIONS: { value: 1 | 2 | 3; label: string }[] = [
  { value: 1, label: '1 digit' },
  { value: 2, label: '2 digits' },
  { value: 3, label: '3 digits' },
];

const COUNT_OPTIONS: (20 | 30 | 40)[] = [20, 30, 40];

const START_HOURS = [5, 6, 7, 8];
const END_HOURS = [18, 20, 22, 23];

function hourText(hour: number) {
  if (hour === 12) return '12 pm';
  return hour < 12 ? `${hour} am` : `${hour - 12} pm`;
}

/** /paper, or /paper?type=<PaperTypeId> to open on one paper. */
export function Paper() {
  const [params] = useSearchParams();
  const raw = params.get('type');
  const initial: PaperTypeId = isPaperTypeId(raw) ? raw : 'wide-ruled';
  // A new ?type= link (from Kids corner or Home) starts fresh on that paper.
  return <PaperEditor key={initial} initial={initial} />;
}

function PaperEditor({ initial }: { initial: PaperTypeId }) {
  const [type, setType] = useState<PaperTypeId>(initial);
  const [section, setSection] = useState<PaperSectionId>(() => paperInfo(initial).section);
  const [opts, setOpts] = useState<PaperOptions>(() => defaultPaperOptions(initial));

  const info = paperInfo(type);
  const pageCount = paperPageCount(type, opts);
  const sectionTypes = PAPER_TYPES.filter((item) => item.section === section);

  function update(patch: Partial<PaperOptions>) {
    setOpts((current) => ({ ...current, ...patch }));
  }

  function choose(id: PaperTypeId) {
    setType(id);
    setOpts((current) => switchPaperType(id, current));
  }

  function shiftMonth(delta: number) {
    const index = opts.year * 12 + opts.month + delta;
    update({ year: Math.floor(index / 12), month: ((index % 12) + 12) % 12 });
  }

  const pagesNote =
    type === 'monthly-calendar'
      ? 'Each extra page is the next month.'
      : type === 'maths-worksheet'
        ? 'Each sheet gets new problems.'
        : type === 'letter-tracing' || type === 'number-tracing'
          ? 'Rows continue across pages.'
          : 'Prints the same page again.';

  return (
    <EditorPage
      title="Paper & worksheets"
      caption="Ruled, grid, practice and planner pages, true to size on A4."
      back="/workspace"
      html={paperHtml(type, opts)}
      fileName={paperDocTitle(type, opts)}
      kind="template">
      <Group title="Paper">
        <div className="chip-row" role="group" aria-label="Paper groups">
          {PAPER_SECTIONS.map((item) => (
            <button key={item.id} type="button" className="chip" aria-pressed={item.id === section} onClick={() => setSection(item.id)}>
              {item.title}
            </button>
          ))}
        </div>
        <div className="paper-tiles" role="group" aria-label="Paper types">
          {sectionTypes.map((item) => (
            <button key={item.id} type="button" className="paper-tile" aria-pressed={item.id === type} title={item.blurb} onClick={() => choose(item.id)}>
              <div className="thumb" dangerouslySetInnerHTML={{ __html: paperThumbSvg(item.id) }} />
              <span>{item.name}</span>
            </button>
          ))}
        </div>
        <p className="caption">
          <b>{info.name}</b> · {info.blurb} · {pageCount > 1 ? `${pageCount} pages` : '1 page'}, true to size
        </p>
      </Group>

      <Group title="Options">
        {type === 'letter-tracing' ? (
          <TextField
            label="Text to trace"
            value={opts.traceText}
            onChange={(traceText) => update({ traceText })}
            placeholder="A B C"
            hint="each word or letter gets its own rows"
          />
        ) : null}

        {type === 'maths-worksheet' ? (
          <>
            <Segmented label="Sums" value={opts.mathsOp} options={OP_OPTIONS} onChange={(mathsOp) => update({ mathsOp })} />
            <Segmented label="Number size" value={opts.mathsDigits} options={DIGIT_OPTIONS} onChange={(mathsDigits) => update({ mathsDigits })} />
            <Segmented label="Problems per sheet" value={opts.mathsCount} options={COUNT_OPTIONS} onChange={(mathsCount) => update({ mathsCount })} />
            <Toggle label="Answer key on a separate page" checked={opts.answerKey} onChange={(answerKey) => update({ answerKey })} />
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => update({ seed: opts.seed + 1 })} style={{ justifySelf: 'start' }}>
              <Shuffle size={16} /> New problems
            </button>
          </>
        ) : null}

        {type === 'monthly-calendar' ? (
          <>
            <div className="field">
              <span>Month</span>
              <div className="month-row">
                <button type="button" className="stepper-btn" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
                  <ChevronLeft size={18} />
                </button>
                <b aria-live="polite">
                  {MONTH_NAMES[opts.month]} {opts.year}
                </b>
                <button type="button" className="stepper-btn" aria-label="Next month" onClick={() => shiftMonth(1)}>
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
            <Segmented
              label="Week starts on"
              value={opts.weekStart}
              options={[
                { value: 'mon', label: 'Monday' },
                { value: 'sun', label: 'Sunday' },
              ]}
              onChange={(weekStart) => update({ weekStart })}
            />
          </>
        ) : null}

        {type === 'habit-tracker' ? (
          <>
            <TextField
              label="Habits"
              hint="one per line, or leave empty to write by hand"
              value={opts.habits}
              onChange={(habits) => update({ habits })}
              placeholder={'Drink water\nRead 20 minutes\nWalk'}
              multiline
              rows={4}
            />
            <Stepper label="Rows" value={opts.habitRows} min={3} max={20} onChange={(habitRows) => update({ habitRows })} />
          </>
        ) : null}

        {type === 'daily-schedule' ? (
          <>
            <Segmented
              label="Day starts at"
              value={opts.startHour}
              options={START_HOURS.map((hour) => ({ value: hour, label: hourText(hour) }))}
              onChange={(startHour) => update({ startHour })}
            />
            <Segmented
              label="Day ends at"
              value={opts.endHour}
              options={END_HOURS.map((hour) => ({ value: hour, label: hourText(hour) }))}
              onChange={(endHour) => update({ endHour })}
            />
          </>
        ) : null}

        {type === 'isometric' ? (
          <Segmented
            label="Style"
            value={opts.isoStyle}
            options={[
              { value: 'lines', label: 'Triangles' },
              { value: 'dots', label: 'Dots' },
            ]}
            onChange={(isoStyle) => update({ isoStyle })}
          />
        ) : null}

        {info.spacings ? (
          <Segmented
            label={info.spacingLabel ?? 'Spacing'}
            value={opts.spacing}
            options={info.spacings.map((value) => ({ value, label: `${value} mm` }))}
            onChange={(spacing) => update({ spacing })}
          />
        ) : null}

        <div>
          <Segmented label="Line darkness" value={opts.weight} options={WEIGHT_OPTIONS} onChange={(weight) => update({ weight })} />
          <p className="caption" style={{ marginTop: 6 }}>
            The printer prints black only, so darker means thicker lines.
          </p>
        </div>

        <TextField
          label={type === 'monthly-calendar' ? 'Heading' : 'Title'}
          hint="optional"
          value={opts.title}
          onChange={(title) => update({ title: title.slice(0, 60) })}
          placeholder={type === 'monthly-calendar' ? 'Shown above the month' : 'Printed at the top'}
        />

        {info.header ? <Toggle label="Name and date line at the top" checked={opts.header} onChange={(header) => update({ header })} /> : null}

        <div>
          <Stepper label={type === 'maths-worksheet' ? 'Sheets' : 'Pages'} value={opts.pages} min={1} max={10} onChange={(pages) => update({ pages })} />
          <p className="caption" style={{ marginTop: 6 }}>
            {pagesNote}
          </p>
        </div>
      </Group>
    </EditorPage>
  );
}
