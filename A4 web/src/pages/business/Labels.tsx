import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from '~/components/icons/glyph';

import {
  DEFAULT_STYLE,
  KIND_INFO,
  KIND_SLOTS,
  LABEL_GROUPS,
  LABEL_PAGE,
  LABEL_PRESETS,
  LABEL_STARTERS,
  MAX_PAGES,
  buildLabelsHtml,
  countLabels,
  labelTitle,
  parseBulk,
  serialNote,
  presetById,
  resolveLayout,
  specFromPreset,
  type LabelGroup,
  type LabelJob,
  type LabelKind,
  type LabelLayoutSpec,
  type LabelSerial,
  type LabelStyle,
} from '@/lib/printables/labels';
import { DesignPicker } from '~/components/DesignPicker';
import { EditorPage, Group, Segmented, TextField, Toggle, useStoredState } from '~/components/ui';
import { Stepper } from '~/pages/kids/Stepper';

import '~/pages/kids/kids.css';
import '~/pages/tools/tools.css';

type Source = 'same' | 'list' | 'serial';
type SizeGroup = LabelGroup | 'Custom';

const KINDS = Object.keys(KIND_INFO) as LabelKind[];
const DEFAULT_PRESET = 's-64x38';

type LabelForm = {
  kind: LabelKind;
  fields: Record<LabelKind, string[]>;
  source: Source;
  bulk: string;
  serial: { start: string; step: string; pad: string; prefix: string; suffix: string; count: string };
  copies: number;
  group: SizeGroup;
  presetId: string;
  custom: { w: string; h: string; cols: string; rows: string; gapX: string; gapY: string; margin: string };
  single: boolean;
  offset: { x: number; y: number };
  startSlot: number;
  style: LabelStyle;
};

function emptyFields(): Record<LabelKind, string[]> {
  const out = {} as Record<LabelKind, string[]>;
  for (const kind of KINDS) out[kind] = KIND_SLOTS[kind].map(() => '');
  return out;
}

const INITIAL: LabelForm = {
  kind: 'address',
  fields: emptyFields(),
  source: 'same',
  bulk: '',
  serial: { start: '1', step: '1', pad: '3', prefix: '', suffix: '', count: '24' },
  copies: 8,
  group: 'Sticker sheets',
  presetId: DEFAULT_PRESET,
  custom: { w: '60', h: '40', cols: '0', rows: '0', gapX: '2', gapY: '2', margin: '6' },
  single: false,
  offset: { x: 0, y: 0 },
  startSlot: 1,
  style: DEFAULT_STYLE,
};

function num(value: string, fallback = 0) {
  const n = Number(String(value).replace(',', '.'));
  return Number.isFinite(n) ? n : fallback;
}

const trim = (value: number) => String(Math.round(value * 10) / 10);

function manyNote(source: Source, kind: LabelKind) {
  if (source === 'list') return `One label per line. Separate the fields with | (a bar), for example: ${KIND_SLOTS[kind].map((s) => s.label).join(' | ')}`;
  if (source === 'serial') return serialNote(kind);
  return 'The same label, repeated.';
}

/** Full label tool: real label sizes on A4 sticker sheets or plain paper, seven kinds, lists and serial numbers. */
export function Labels() {
  const [form, setForm] = useStoredState<LabelForm>('labels.v2', INITIAL);
  const [sheetPage, setSheetPage] = useState(0);
  const set = (patch: Partial<LabelForm>) => setForm((current) => ({ ...current, ...patch }));
  const [starter, setStarter] = useState('');

  /** Loads a ready-made label: its kind, size, look and sample text (all editable after). */
  function applyStarter(id: string) {
    const item = LABEL_STARTERS.find((entry) => entry.id === id);
    if (!item) return;
    const preset = presetById(item.presetId);
    setStarter(id);
    setForm((current) => ({
      ...current,
      kind: item.kind,
      fields: { ...emptyFields(), ...current.fields, [item.kind]: KIND_SLOTS[item.kind].map((_, i) => item.fields[i] ?? '') },
      group: preset?.group ?? current.group,
      presetId: preset?.id ?? current.presetId,
      single: false,
      startSlot: 1,
      style: { ...DEFAULT_STYLE, ...item.style },
      source: item.serial ? 'serial' : 'same',
      serial: item.serial
        ? { start: String(item.serial.start), step: '1', pad: String(item.serial.pad), prefix: item.serial.prefix, suffix: '', count: String(item.serial.count) }
        : current.serial,
      copies: item.serial ? 1 : preset ? resolveLayout(specFromPreset(preset)).perPage : current.copies,
    }));
  }

  // Stored forms from an older visit may lack newer fields: fall back to the defaults.
  const kind: LabelKind = KINDS.includes(form.kind) ? form.kind : 'address';
  const info = KIND_INFO[kind];
  const slots = KIND_SLOTS[kind];
  const values = form.fields?.[kind] ?? slots.map(() => '');
  const serialAllowed = info.serialSlot !== null;
  const source: Source = form.source === 'serial' && !serialAllowed ? 'same' : form.source;
  const style = { ...DEFAULT_STYLE, ...form.style };
  const custom = { ...INITIAL.custom, ...form.custom };
  const serial = { ...INITIAL.serial, ...form.serial };
  const offset = { ...INITIAL.offset, ...form.offset };

  const spec: LabelLayoutSpec = useMemo(() => {
    const base: LabelLayoutSpec =
      form.group === 'Custom'
        ? {
            w: num(custom.w, 60),
            h: num(custom.h, 40),
            cols: Math.max(0, Math.floor(num(custom.cols))),
            rows: Math.max(0, Math.floor(num(custom.rows))),
            gapX: num(custom.gapX, 2),
            gapY: num(custom.gapY, 2),
            margin: num(custom.margin, 6),
            offsetX: 0,
            offsetY: 0,
            single: false,
          }
        : specFromPreset(presetById(form.presetId) ?? LABEL_PRESETS[0]);
    return { ...base, single: form.single, offsetX: offset.x, offsetY: offset.y };
  }, [form.group, form.presetId, form.single, custom.w, custom.h, custom.cols, custom.rows, custom.gapX, custom.gapY, custom.margin, offset.x, offset.y]);

  const job: LabelJob = useMemo(() => {
    const serialJob: LabelSerial | null =
      source === 'serial'
        ? {
            start: Math.floor(num(serial.start, 1)),
            step: Math.floor(num(serial.step, 1)) || 1,
            pad: Math.max(0, Math.floor(num(serial.pad, 0))),
            prefix: serial.prefix,
            suffix: serial.suffix,
            count: Math.max(1, Math.floor(num(serial.count, 1))),
          }
        : null;
    return {
      kind,
      fields: values,
      rows: source === 'list' ? parseBulk(form.bulk) : undefined,
      serial: serialJob,
      copies: form.copies,
      layout: spec,
      style,
      startSlot: form.startSlot,
    };
  }, [kind, values, source, form.bulk, serial, form.copies, spec, style, form.startSlot]);

  const counts = useMemo(() => countLabels(job), [job]);
  const layout = counts.layout;
  const perPage = layout.perPage;
  const skip = form.single ? 0 : Math.min(perPage, Math.max(1, form.startSlot)) - 1;
  const page = Math.min(sheetPage, counts.pages - 1);
  const pageSkip = page === 0 ? skip : 0;
  const labelsBefore = Math.max(0, page * perPage - skip);
  const pageUsed = Math.max(0, Math.min(perPage - pageSkip, counts.labels - labelsBefore));
  const usesCode = info.codeSlot !== null;

  const html = useMemo(() => buildLabelsHtml(job), [job]);
  const hasContent = source === 'serial' ? true : source === 'list' ? job.rows !== undefined && job.rows.length > 0 : values.some((value) => value.trim());

  function setField(index: number, text: string) {
    const next = { ...form.fields };
    next[kind] = [...(form.fields?.[kind] ?? slots.map(() => ''))];
    next[kind][index] = text;
    set({ fields: next });
  }

  function pickGroup(group: SizeGroup) {
    const patch: Partial<LabelForm> = { group };
    if (group !== 'Custom' && presetById(form.presetId)?.group !== group) {
      const first = LABEL_PRESETS.find((p) => p.group === group);
      if (first) patch.presetId = first.id;
    }
    set(patch);
    setSheetPage(0);
  }

  const sizeText = `${trim(layout.w)} × ${trim(layout.h)} mm${layout.round ? ' round' : ''}`;
  const layoutText = form.single ? 'One label centred on each sheet' : `${layout.cols} × ${layout.rows} = ${perPage} per sheet`;

  return (
    <EditorPage
      title="Labels"
      eyebrow="Print on A4"
      caption="Pick a label size, fill it in, print on A4. Sticker sheets or plain paper."
      back="/workspace"
      html={html}
      fileName={labelTitle(job)}
      kind="label"
      canPrint={hasContent}
      emptyHint="Type what goes on the label, and the sheet shows up here.">
      <Group title="What to print">
        <DesignPicker
          kind="label"
          label="Start from a ready label"
          value={starter}
          onChange={applyStarter}
          options={LABEL_STARTERS.map((item) => ({ value: item.id, label: item.name, hint: item.hint }))}
        />
        <div className="chip-row" role="group" aria-label="Label kind">
          {KINDS.map((item) => (
            <button
              key={item}
              type="button"
              className="chip"
              aria-pressed={item === kind}
              onClick={() => set({ kind: item, source: form.source === 'serial' && KIND_INFO[item].serialSlot === null ? 'same' : form.source })}>
              {KIND_INFO[item].label}
            </button>
          ))}
        </div>
        <p className="caption">{info.hint}</p>
      </Group>

      <Group title="Label size">
        <div className="chip-row" role="group" aria-label="Label size group">
          {[...LABEL_GROUPS, 'Custom' as const].map((item) => (
            <button key={item} type="button" className="chip" aria-pressed={item === form.group} onClick={() => pickGroup(item)}>
              {item}
            </button>
          ))}
        </div>
        {form.group === 'Custom' ? (
          <>
            <div className="lbl-row2">
              <TextField label="Width (mm)" type="number" value={custom.w} onChange={(w) => set({ custom: { ...custom, w } })} />
              <TextField label="Height (mm)" type="number" value={custom.h} onChange={(h) => set({ custom: { ...custom, h } })} />
              <TextField label="Across" hint="0 = auto" type="number" value={custom.cols} onChange={(cols) => set({ custom: { ...custom, cols } })} />
              <TextField label="Down" hint="0 = auto" type="number" value={custom.rows} onChange={(rows) => set({ custom: { ...custom, rows } })} />
              <TextField label="Gap across (mm)" type="number" value={custom.gapX} onChange={(gapX) => set({ custom: { ...custom, gapX } })} />
              <TextField label="Gap down (mm)" type="number" value={custom.gapY} onChange={(gapY) => set({ custom: { ...custom, gapY } })} />
            </div>
            <TextField label="Page margin (mm)" type="number" value={custom.margin} onChange={(margin) => set({ custom: { ...custom, margin } })} />
          </>
        ) : (
          <div className="lbl-presets" role="group" aria-label="Label sizes">
            {LABEL_PRESETS.filter((p) => p.group === form.group).map((item) => (
              <button key={item.id} type="button" className="lbl-preset" aria-pressed={item.id === form.presetId} onClick={() => { set({ presetId: item.id }); setSheetPage(0); }}>
                <b>{item.name}</b>
                <small>{item.hint}</small>
              </button>
            ))}
          </div>
        )}
        <p className="caption">
          {sizeText} · {layoutText}
        </p>
        {layout.clamped ? <p className="lbl-warn">That label is bigger than the sheet, so it was shrunk to fit A4.</p> : null}
        {layout.tight && !form.single ? (
          <p className="lbl-warn">
            This sheet is labelled right up to the paper edge. The print head cannot reach the outer 1 mm, so the edge labels may print slightly cut. Use the shift controls below, or cut your own labels from plain paper.
          </p>
        ) : null}
      </Group>

      <Group title="Label content">
        {slots.map((slot, index) => (
          <TextField
            key={`${kind}-${slot.key}`}
            label={slot.label}
            type={slot.key.toLowerCase().includes('phone') ? 'tel' : 'text'}
            value={values[index] ?? ''}
            onChange={(text) => setField(index, text)}
            placeholder={slot.placeholder}
            multiline={slot.multiline}
            rows={3}
          />
        ))}
      </Group>

      <Group title="How many">
        <Segmented<Source>
          value={source}
          onChange={(next) => set({ source: next })}
          options={[
            { value: 'same', label: 'Same label' },
            { value: 'list', label: 'List' },
            ...(serialAllowed ? [{ value: 'serial' as const, label: 'Numbers' }] : []),
          ]}
        />
        <p className="caption">{manyNote(source, kind)}</p>
        {source === 'list' ? (
          <TextField label="One label per line" value={form.bulk} onChange={(bulk) => set({ bulk })} multiline rows={6} placeholder={slots.map((s) => s.label).join(' | ')} />
        ) : null}
        {source === 'serial' ? (
          <div className="lbl-row3">
            <TextField label="Start at" type="number" value={serial.start} onChange={(start) => set({ serial: { ...serial, start } })} />
            <TextField label="Count up by" type="number" value={serial.step} onChange={(step) => set({ serial: { ...serial, step } })} />
            <TextField label="Digits" hint="3 gives 001" type="number" value={serial.pad} onChange={(pad) => set({ serial: { ...serial, pad } })} />
            <TextField label="How many numbers" type="number" value={serial.count} onChange={(count) => set({ serial: { ...serial, count } })} />
            <TextField label="Text before" value={serial.prefix} placeholder="SZ-" onChange={(prefix) => set({ serial: { ...serial, prefix } })} />
            <TextField label="Text after" value={serial.suffix} onChange={(suffix) => set({ serial: { ...serial, suffix } })} />
          </div>
        ) : (
          <Stepper label={source === 'list' ? 'Copies of each' : 'Number of labels'} value={form.copies} min={1} max={source === 'list' ? 50 : 500} onChange={(copies) => set({ copies })} />
        )}
      </Group>

      <Group title="Placement">
        <Toggle label="One label per sheet (centred on each A4 page)" checked={form.single} onChange={(single) => { set({ single }); setSheetPage(0); }} />
        {!form.single ? <Stepper label="Start at label no. (skip labels already used)" value={skip + 1} min={1} max={Math.max(1, perPage)} onChange={(startSlot) => set({ startSlot })} /> : null}
        <Stepper label="Shift sideways (mm)" value={offset.x} min={-10} max={10} onChange={(x) => set({ offset: { ...offset, x } })} />
        <Stepper label="Shift up/down (mm)" value={offset.y} min={-10} max={10} onChange={(y) => set({ offset: { ...offset, y } })} />
        <p className="caption">Shifting fixes a sheet that prints a little off.</p>
      </Group>

      <Group title="Look">
        <Segmented<LabelStyle['border']>
          label="Border"
          value={style.border}
          onChange={(border) => set({ style: { ...style, border } })}
          options={[
            { value: 'none', label: 'None' },
            { value: 'dashed', label: 'Cut guide' },
            { value: 'solid', label: 'Solid' },
          ]}
        />
        <Segmented<LabelStyle['align']>
          label="Align"
          value={style.align}
          onChange={(align) => set({ style: { ...style, align } })}
          options={[
            { value: 'left', label: 'Left' },
            { value: 'center', label: 'Centre' },
            { value: 'right', label: 'Right' },
          ]}
        />
        {usesCode ? (
          <Segmented<LabelStyle['codeType']>
            label="Code"
            value={style.codeType}
            onChange={(codeType) => set({ style: { ...style, codeType } })}
            options={[
              { value: 'barcode', label: 'Barcode' },
              { value: 'qr', label: 'QR code' },
            ]}
          />
        ) : null}
        {kind === 'code' ? null : <Toggle label="Bold text" checked={style.bold} onChange={(bold) => set({ style: { ...style, bold } })} />}
        {!layout.round ? <Stepper label="Rounded corners (mm)" value={Math.round(style.radius)} min={0} max={10} onChange={(radius) => set({ style: { ...style, radius } })} /> : null}
        <Stepper label={style.fontPt === 0 ? 'Text size (pt): auto, the largest that fits' : 'Text size (pt)'} value={style.fontPt} min={0} max={60} onChange={(fontPt) => set({ style: { ...style, fontPt } })} />
      </Group>

      <Group title="Sheet map">
        <div className="lbl-map">
          <svg viewBox={`0 0 ${LABEL_PAGE.width} ${LABEL_PAGE.height}`} role="img" aria-label={`Sheet ${page + 1} of ${counts.pages}: ${pageUsed} labels`}>
            {Array.from({ length: layout.cols * layout.rows }, (_, slot) => {
              const col = slot % layout.cols;
              const row = Math.floor(slot / layout.cols);
              const state = slot < pageSkip ? 'skipped' : slot < pageSkip + pageUsed ? 'used' : 'empty';
              const fill = state === 'used' ? '#1db954' : state === 'skipped' ? '#d4d4d4' : 'none';
              const stroke = state === 'empty' ? '#bdbdbd' : state === 'used' ? '#0a7a35' : '#9a9a9a';
              const x = layout.xs[col];
              const y = layout.ys[row];
              return layout.round ? (
                <ellipse key={slot} cx={x + layout.w / 2} cy={y + layout.h / 2} rx={layout.w / 2} ry={layout.h / 2} fill={fill} fillOpacity={0.55} stroke={stroke} strokeWidth={0.6} />
              ) : (
                <rect key={slot} x={x} y={y} width={layout.w} height={layout.h} rx={1.5} fill={fill} fillOpacity={0.55} stroke={stroke} strokeWidth={0.6} />
              );
            })}
          </svg>
          <p className="lbl-stats">
            <span>
              <b>{counts.labels}</b> {counts.labels === 1 ? 'label' : 'labels'}
            </span>
            <span>
              <b>{counts.pages}</b> {counts.pages === 1 ? 'sheet' : 'sheets'}
            </span>
            <span>
              <b>{perPage}</b> per sheet
            </span>
            {counts.truncated ? <span>limited to {MAX_PAGES} sheets</span> : null}
          </p>
          {counts.pages > 1 ? (
            <div className="tool-pager" role="group" aria-label="Sheets">
              <button type="button" className="icon-btn" aria-label="Previous sheet" disabled={page === 0} onClick={() => setSheetPage(page - 1)}>
                <ChevronLeft size={18} />
              </button>
              <span className="small">
                Sheet <b>{page + 1}</b> of {counts.pages}
              </span>
              <button type="button" className="icon-btn" aria-label="Next sheet" disabled={page >= counts.pages - 1} onClick={() => setSheetPage(page + 1)}>
                <ChevronRight size={18} />
              </button>
            </div>
          ) : null}
        </div>
        <p className="caption">
          Green labels print, grey ones are skipped. The printer prints on plain paper; for sticky labels use a sticker sheet of the same size. The page is A4, {LABEL_PAGE.width} × 297 mm, and the print head leaves the outer 1 mm blank.
        </p>
      </Group>
    </EditorPage>
  );
}
