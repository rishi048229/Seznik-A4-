import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Chip } from '@/components/chip';
import { Segmented, SettingGroup, Stepper, ToggleRow } from '@/components/print-controls';
import { FormActionBar, FormField, FormJumpBar, FormSection, FormSections } from '@/components/form';
import { Screen } from '@/components/screen';
import { TemplatePicker } from '@/components/template-picker';
import { ThemedText } from '@/components/themed-text';
import { cardBleed } from '@/constants/layout';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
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

type Source = 'same' | 'list' | 'serial';
type Group = LabelGroup | 'Custom';

const KINDS = Object.keys(KIND_INFO) as LabelKind[];
const DEFAULT_PRESET = 's-64x38';

const CUSTOM_SPEC: LabelLayoutSpec = {
  w: 60,
  h: 40,
  cols: 0,
  rows: 0,
  gapX: 2,
  gapY: 2,
  margin: 6,
  offsetX: 0,
  offsetY: 0,
  single: false,
};

function num(value: string, fallback = 0) {
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) ? n : fallback;
}

export default function LabelsScreen() {
  const [starter, setStarter] = useState('');
  const [kind, setKind] = useState<LabelKind>('address');
  const [fields, setFields] = useState<Record<LabelKind, string[]>>(() => emptyFields());
  const [source, setSource] = useState<Source>('same');
  const [bulk, setBulk] = useState('');
  const [serial, setSerial] = useState({ start: '1', step: '1', pad: '3', prefix: '', suffix: '', count: '24' });
  const [copies, setCopies] = useState(8);

  const [group, setGroup] = useState<Group>('Sticker sheets');
  const [presetId, setPresetId] = useState(DEFAULT_PRESET);
  const [custom, setCustom] = useState({ w: '60', h: '40', cols: '0', rows: '0', gapX: '2', gapY: '2', margin: '6' });
  const [single, setSingle] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [startSlot, setStartSlot] = useState(1);

  const [style, setStyle] = useState<LabelStyle>(DEFAULT_STYLE);
  const [sheetPage, setSheetPage] = useState(0);

  const info = KIND_INFO[kind];
  const slots = KIND_SLOTS[kind];
  const values = fields[kind];
  const serialAllowed = info.serialSlot !== null;
  const effectiveSource: Source = source === 'serial' && !serialAllowed ? 'same' : source;

  const spec: LabelLayoutSpec = useMemo(() => {
    const base =
      group === 'Custom'
        ? {
            ...CUSTOM_SPEC,
            w: num(custom.w, 60),
            h: num(custom.h, 40),
            cols: Math.max(0, Math.floor(num(custom.cols))),
            rows: Math.max(0, Math.floor(num(custom.rows))),
            gapX: num(custom.gapX, 2),
            gapY: num(custom.gapY, 2),
            margin: num(custom.margin, 6),
          }
        : specFromPreset(presetById(presetId) ?? LABEL_PRESETS[0]);
    return { ...base, single, offsetX: offset.x, offsetY: offset.y };
  }, [group, custom, presetId, single, offset]);

  const job: LabelJob = useMemo(() => {
    const serialJob: LabelSerial | null =
      effectiveSource === 'serial'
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
      rows: effectiveSource === 'list' ? parseBulk(bulk) : undefined,
      serial: serialJob,
      copies,
      layout: spec,
      style,
      startSlot,
    };
  }, [kind, values, effectiveSource, bulk, serial, copies, spec, style, startSlot]);

  const counts = useMemo(() => countLabels(job), [job]);
  const layout = counts.layout;
  const perPage = layout.perPage;
  const skip = single ? 0 : Math.min(perPage, Math.max(1, startSlot)) - 1;
  const page = Math.min(sheetPage, counts.pages - 1);

  const usesCode = KIND_INFO[kind].codeSlot !== null;
  // Slots on the sheet being previewed: the first `pageSkip` are used up, then `pageUsed` are printed.
  const pageSkip = page === 0 ? skip : 0;
  const labelsBefore = Math.max(0, page * perPage - skip);
  const pageUsed = Math.max(0, Math.min(perPage - pageSkip, counts.labels - labelsBefore));

  function setField(index: number, text: string) {
    setFields((current) => {
      const next = { ...current, [kind]: [...current[kind]] };
      next[kind][index] = text;
      return next;
    });
  }

  /** Loads a ready-made label: its kind, size, look and sample text (all editable after). */
  function applyStarter(id: string) {
    const starter = LABEL_STARTERS.find((item) => item.id === id);
    if (!starter) return;
    const preset = presetById(starter.presetId);
    setStarter(id);
    setKind(starter.kind);
    setFields((current) => ({ ...current, [starter.kind]: KIND_SLOTS[starter.kind].map((_, i) => starter.fields[i] ?? '') }));
    if (preset) {
      setGroup(preset.group);
      setPresetId(preset.id);
    }
    setSingle(false);
    setStartSlot(1);
    setStyle({ ...DEFAULT_STYLE, ...starter.style });
    if (starter.serial) {
      const { start, pad, prefix, count } = starter.serial;
      setSource('serial');
      setSerial({ start: String(start), step: '1', pad: String(pad), prefix, suffix: '', count: String(count) });
      setCopies(1);
    } else {
      setSource('same');
      setCopies(preset ? resolveLayout(specFromPreset(preset)).perPage : copies);
    }
  }

  function pickKind(next: LabelKind) {
    setKind(next);
    if (source === 'serial' && KIND_INFO[next].serialSlot === null) setSource('same');
  }

  function openLabels() {
    openPreview({ title: labelTitle(job), kind: 'label', html: buildLabelsHtml(job), pageCount: counts.pages });
  }

  const sizeText = `${trim(layout.w)} × ${trim(layout.h)} mm${layout.round ? ' round' : ''}`;
  const layoutText = single
    ? 'One label centred on each sheet'
    : `${layout.cols} × ${layout.rows} = ${perPage} per sheet`;

  return (
    <Screen
      title="Print labels"
      subtitle="Pick a label size, fill it in, print on A4."
      tabBar={false}
      backdrop="flat"
      footer={
        <FormActionBar
          summary={{ label: `${counts.pages} sheet${counts.pages === 1 ? '' : 's'}`, value: `${counts.labels} label${counts.labels === 1 ? '' : 's'}` }}
          primary={{ label: 'Preview & print', icon: 'pricetag', onPress: openLabels }}
        />
      }>
      <FormSections>
      <FormJumpBar
        items={[
          { id: 'what', title: 'What', done: true },
          { id: 'size', title: 'Size', done: true },
          { id: 'content', title: 'Content', done: values.some((value) => (value ?? '').trim() !== '') },
          { id: 'many', title: 'How many', done: true },
          { id: 'placement', title: 'Placement', done: true },
          { id: 'look', title: 'Look', done: true },
          { id: 'sheet', title: 'Sheet', done: true },
        ]}
      />
      <FormSection id="what" title="What to print" icon="pricetag-outline">
        <SettingGroup title="Start from a ready label">
          <TemplatePicker
            kind="label"
            value={starter}
            onChange={applyStarter}
            options={LABEL_STARTERS.map((item) => ({ value: item.id, label: item.name, hint: item.hint, thumb: { landscape: true, layout: 'grid', header: 'none' } }))}
          />
        </SettingGroup>
        <SettingGroup title="Or choose what goes on the label" note={info.hint}>
          <View style={styles.wrap}>
            {KINDS.map((item) => (
              <Chip key={item} label={KIND_INFO[item].label} selected={item === kind} onPress={() => pickKind(item)} />
            ))}
          </View>
        </SettingGroup>
      </FormSection>

      <FormSection id="size" title="Label size" hint="Pick a sticker sheet size, or your own." icon="resize-outline">
        <View style={styles.wrap}>
          {[...LABEL_GROUPS, 'Custom' as const].map((item) => (
            <Chip
              key={item}
              label={item}
              selected={item === group}
              onPress={() => {
                setGroup(item);
                if (item !== 'Custom') {
                  const first = LABEL_PRESETS.find((p) => p.group === item);
                  if (first && presetById(presetId)?.group !== item) setPresetId(first.id);
                }
              }}
            />
          ))}
        </View>
        {group === 'Custom' ? (
          <View style={styles.grid}>
            <NumField label="Width (mm)" value={custom.w} onChange={(w) => setCustom({ ...custom, w })} />
            <NumField label="Height (mm)" value={custom.h} onChange={(h) => setCustom({ ...custom, h })} />
            <NumField label="Across (0 = auto)" value={custom.cols} onChange={(cols) => setCustom({ ...custom, cols })} />
            <NumField label="Down (0 = auto)" value={custom.rows} onChange={(rows) => setCustom({ ...custom, rows })} />
            <NumField label="Gap across (mm)" value={custom.gapX} onChange={(gapX) => setCustom({ ...custom, gapX })} />
            <NumField label="Gap down (mm)" value={custom.gapY} onChange={(gapY) => setCustom({ ...custom, gapY })} />
            <NumField label="Page margin (mm)" value={custom.margin} onChange={(margin) => setCustom({ ...custom, margin })} />
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={cardBleed.row} contentContainerStyle={styles.presetRow}>
            {LABEL_PRESETS.filter((p) => p.group === group).map((item) => (
              <AnimatedPressable
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected: item.id === presetId }}
                onPress={() => setPresetId(item.id)}
                style={[styles.preset, item.id === presetId && styles.presetOn]}>
                <ThemedText type="smallBold" style={item.id === presetId ? styles.onInk : undefined} numberOfLines={1}>
                  {item.name}
                </ThemedText>
                <ThemedText type="caption" style={item.id === presetId ? styles.onInkSoft : styles.muted} numberOfLines={1}>
                  {item.hint}
                </ThemedText>
              </AnimatedPressable>
            ))}
          </ScrollView>
        )}
        <ThemedText type="caption" themeColor="textSecondary">
          {`${sizeText} · ${layoutText}`}
        </ThemedText>
        {layout.clamped ? (
          <ThemedText type="caption" style={styles.warn}>
            That label is bigger than the sheet, so it was shrunk to fit A4.
          </ThemedText>
        ) : null}
        {layout.tight && !single ? (
          <ThemedText type="caption" style={styles.warn}>
            This sheet is labelled right up to the paper edge. The print head cannot reach the outer 1 mm, so the edge labels may print slightly cut. Use the shift controls below, or cut your own labels from plain paper.
          </ThemedText>
        ) : null}
      </FormSection>

      <FormSection id="content" title="Label content" hint="What goes on each label." icon="create-outline">
        {slots.map((slot, index) => (
          <FormField
            key={`${kind}-${slot.key}`}
            label={slot.label}
            value={values[index] ?? ''}
            onChangeText={(text) => setField(index, text)}
            placeholder={slot.placeholder}
            kind={slot.multiline ? 'multiline' : slot.key.toLowerCase().includes('phone') ? 'phone' : 'text'}
          />
        ))}
      </FormSection>

      <FormSection id="many" title="How many" hint={manyNote(effectiveSource, kind)} icon="copy-outline">
        <Segmented<Source>
          value={effectiveSource}
          onChange={setSource}
          options={[
            { value: 'same', label: 'Same label' },
            { value: 'list', label: 'List' },
            ...(serialAllowed ? [{ value: 'serial' as const, label: 'Numbers' }] : []),
          ]}
        />
        {effectiveSource === 'list' ? (
          <FormField
            label="One label per line"
            value={bulk}
            onChangeText={setBulk}
            kind="multiline"
            placeholder={slots.map((s) => s.label).join(' | ')}
            autoCapitalize="none"
            inputStyle={styles.bulk}
          />
        ) : null}
        {effectiveSource === 'serial' ? (
          <View style={styles.grid}>
            <NumField label="Start at" value={serial.start} onChange={(start) => setSerial({ ...serial, start })} />
            <NumField label="Count up by" value={serial.step} onChange={(step) => setSerial({ ...serial, step })} />
            <NumField label="Digits, e.g. 3 = 001" value={serial.pad} onChange={(pad) => setSerial({ ...serial, pad })} />
            <NumField label="How many" value={serial.count} onChange={(count) => setSerial({ ...serial, count })} />
            <TextField label="Text before" value={serial.prefix} onChange={(prefix) => setSerial({ ...serial, prefix })} placeholder="SZ-" />
            <TextField label="Text after" value={serial.suffix} onChange={(suffix) => setSerial({ ...serial, suffix })} placeholder="" />
          </View>
        ) : null}
        {effectiveSource !== 'serial' ? (
          <View style={styles.stepRow}>
            <ThemedText type="small">{effectiveSource === 'list' ? 'Copies of each' : 'Number of labels'}</ThemedText>
            <Stepper value={copies} min={1} max={effectiveSource === 'list' ? 50 : 500} onChange={setCopies} label="Copies" />
          </View>
        ) : null}
      </FormSection>

      <FormSection id="placement" title="Placement" hint="Reuse part-used sheets and fix small offsets." icon="move-outline">
        <ToggleRow
          title="One label per sheet"
          hint="Centre a single label on each A4 page"
          value={single}
          onChange={(value) => {
            setSingle(value);
            setSheetPage(0);
          }}
        />
        {!single ? (
          <View style={styles.stepRow}>
            <View style={styles.flex}>
              <ThemedText type="small">Start at label no.</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                Skip labels you already used on the sheet
              </ThemedText>
            </View>
            <Stepper value={skip + 1} min={1} max={Math.max(1, perPage)} onChange={setStartSlot} label="Start position" />
          </View>
        ) : null}
        <View style={styles.stepRow}>
          <View style={styles.flex}>
            <ThemedText type="small">Shift sideways (mm)</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              Fixes a sheet that prints a little off
            </ThemedText>
          </View>
          <Stepper value={offset.x} min={-10} max={10} onChange={(x) => setOffset({ ...offset, x })} label="Sideways shift" />
        </View>
        <View style={styles.stepRow}>
          <ThemedText type="small" style={styles.flex}>
            Shift up/down (mm)
          </ThemedText>
          <Stepper value={offset.y} min={-10} max={10} onChange={(y) => setOffset({ ...offset, y })} label="Vertical shift" />
        </View>
      </FormSection>

      <FormSection id="look" title="Look" icon="color-palette-outline">
        <SettingGroup title="Border">
          <Segmented<LabelStyle['border']>
            value={style.border}
            onChange={(border) => setStyle({ ...style, border })}
            options={[
              { value: 'none', label: 'No border' },
              { value: 'dashed', label: 'Cut guide', hint: 'A dashed line to cut along' },
              { value: 'solid', label: 'Solid' },
            ]}
          />
        </SettingGroup>
        <SettingGroup title="Text position">
          <Segmented<LabelStyle['align']>
            value={style.align}
            onChange={(align) => setStyle({ ...style, align })}
            options={[
              { value: 'left', label: 'Left' },
              { value: 'center', label: 'Centre' },
              { value: 'right', label: 'Right' },
            ]}
          />
        </SettingGroup>
        {usesCode ? (
          <SettingGroup title="Kind of code">
            <Segmented<LabelStyle['codeType']>
              value={style.codeType}
              onChange={(codeType) => setStyle({ ...style, codeType })}
              options={[
                { value: 'barcode', label: 'Barcode' },
                { value: 'qr', label: 'QR code' },
              ]}
            />
          </SettingGroup>
        ) : null}
        {kind === 'code' ? null : <ToggleRow title="Bold text" value={style.bold} onChange={(bold) => setStyle({ ...style, bold })} />}
        {!layout.round ? (
          <View style={styles.stepRow}>
            <ThemedText type="small" style={styles.flex}>
              Rounded corners (mm)
            </ThemedText>
            <Stepper value={Math.round(style.radius)} min={0} max={10} onChange={(radius) => setStyle({ ...style, radius })} label="Corner radius" />
          </View>
        ) : null}
        <View style={styles.stepRow}>
          <View style={styles.flex}>
            <ThemedText type="small">Text size (pt)</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {style.fontPt === 0 ? 'Auto: the largest size that fits' : 'Fixed size, 0 = auto'}
            </ThemedText>
          </View>
          <Stepper value={style.fontPt} min={0} max={60} onChange={(fontPt) => setStyle({ ...style, fontPt })} label="Text size" />
        </View>
      </FormSection>

      <FormSection
        id="sheet"
        title="Sheet preview"
        icon="grid-outline"
        hint={`${counts.labels} label${counts.labels === 1 ? '' : 's'} · ${counts.pages} sheet${counts.pages === 1 ? '' : 's'}${
          counts.truncated ? ` (limited to ${MAX_PAGES} sheets)` : ''
        }`}>
        <SheetPreview
          cols={layout.cols}
          rows={layout.rows}
          xs={layout.xs}
          ys={layout.ys}
          w={layout.w}
          h={layout.h}
          round={layout.round}
          used={pageUsed}
          skip={pageSkip}
        />
        {counts.pages > 1 ? (
          <View style={styles.pager}>
            <AnimatedPressable
              accessibilityLabel="Previous sheet"
              disabled={page === 0}
              onPress={() => setSheetPage(page - 1)}
              style={[styles.pagerButton, page === 0 && styles.dim]}>
              <AppIcon name="chevron-back" size={20} color={Colors.light.text} />
            </AnimatedPressable>
            <ThemedText type="smallBold">
              Sheet {page + 1} of {counts.pages}
            </ThemedText>
            <AnimatedPressable
              accessibilityLabel="Next sheet"
              disabled={page >= counts.pages - 1}
              onPress={() => setSheetPage(page + 1)}
              style={[styles.pagerButton, page >= counts.pages - 1 && styles.dim]}>
              <AppIcon name="chevron-forward" size={20} color={Colors.light.text} />
            </AnimatedPressable>
          </View>
        ) : null}
        <ThemedText type="caption" themeColor="textSecondary">
          The A4 printer prints on plain paper. For sticky labels, use a sticker sheet of the same size. The page here is A4,{' '}
          {LABEL_PAGE.width} × 297 mm, and the print head leaves the outer 1 mm blank.
        </ThemedText>
      </FormSection>
      </FormSections>
    </Screen>
  );
}

function SheetPreview({
  cols,
  rows,
  xs,
  ys,
  w,
  h,
  round,
  used,
  skip,
}: {
  cols: number;
  rows: number;
  xs: number[];
  ys: number[];
  w: number;
  h: number;
  round: boolean;
  used: number;
  skip: number;
}) {
  // Slots on this sheet: the first `skip` are blank (used up), the next `used` are printed.
  const cells = [];
  const total = cols * rows;
  for (let slot = 0; slot < total; slot += 1) {
    const col = slot % cols;
    const row = Math.floor(slot / cols);
    const state = slot < skip ? 'skipped' : slot < skip + used ? 'used' : 'empty';
    cells.push(
      <View
        key={slot}
        style={[
          styles.cell,
          state === 'used' && styles.cellUsed,
          state === 'skipped' && styles.cellSkipped,
          {
            left: `${(xs[col] / LABEL_PAGE.width) * 100}%`,
            top: `${(ys[row] / LABEL_PAGE.height) * 100}%`,
            width: `${(w / LABEL_PAGE.width) * 100}%`,
            height: `${(h / LABEL_PAGE.height) * 100}%`,
            borderRadius: round ? 999 : 2,
          },
        ]}
      />
    );
  }
  return (
    <View accessible accessibilityLabel={`Sheet preview: ${cols} across, ${rows} down`} style={styles.sheetShadow}>
      <View style={styles.sheet}>{cells}</View>
    </View>
  );
}

function NumField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <FormField label={label} value={value} onChangeText={onChange} kind="decimal" style={styles.gridItem} />;
}

function TextField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder: string }) {
  return <FormField label={label} value={value} onChangeText={onChange} placeholder={placeholder} autoCapitalize="characters" style={styles.gridItem} />;
}

function emptyFields(): Record<LabelKind, string[]> {
  const out = {} as Record<LabelKind, string[]>;
  for (const kind of KINDS) out[kind] = KIND_SLOTS[kind].map(() => '');
  return out;
}

function trim(value: number) {
  return String(Math.round(value * 10) / 10);
}

function manyNote(source: Source, kind: LabelKind) {
  if (source === 'list') return 'One label per line. Separate the fields with | (a bar), for example: ' + KIND_SLOTS[kind].map((s) => s.label).join(' | ');
  if (source === 'serial') return serialNote(kind);
  return 'The same label, repeated.';
}

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.two,
    },
    field: {
      gap: 6,
    },
    multiline: {
      minHeight: 88,
      paddingTop: 12,
      textAlignVertical: 'top',
    },
    bulk: {
      minHeight: 120,
      paddingTop: 12,
      textAlignVertical: 'top',
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.two,
    },
    gridItem: {
      width: '48%',
      flexGrow: 1,
      gap: 4,
    },
    numInput: {
      minHeight: 48,
    },
    presetRow: {
      ...cardBleed.content,
      gap: Spacing.two,
      paddingVertical: 2,
    },
    preset: {
      minWidth: 128,
      minHeight: 56,
      borderRadius: 16,
      paddingHorizontal: Spacing.three,
      paddingVertical: 8,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.borderStrong,
      justifyContent: 'center',
    },
    presetOn: {
      backgroundColor: Colors.light.primarySolid,
      borderColor: Colors.light.primarySolid,
    },
    onInk: {
      color: Colors.light.onPrimary,
    },
    onInkSoft: {
      color: Colors.light.onPrimary,
      opacity: 0.85,
    },
    muted: {
      color: Colors.light.muted,
    },
    warn: {
      color: Colors.light.danger,
    },
    flex: {
      flex: 1,
    },
    stepRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.two,
    },
    sheetShadow: {
      alignSelf: 'center',
      width: '70%',
      maxWidth: 300,
      aspectRatio: LABEL_PAGE.width / LABEL_PAGE.height,
      boxShadow: '0 14px 30px rgba(0, 92, 42, 0.16)',
      elevation: 4,
    },
    sheet: {
      flex: 1,
      backgroundColor: Colors.light.paper,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: Colors.light.border,
      overflow: 'hidden',
    },
    cell: {
      position: 'absolute',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: Colors.light.borderStrong,
      borderStyle: 'dashed',
    },
    cellUsed: {
      backgroundColor: Colors.light.primary,
      borderStyle: 'solid',
      opacity: 0.85,
    },
    cellSkipped: {
      backgroundColor: Colors.light.border,
    },
    pager: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.three,
    },
    pagerButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.borderStrong,
    },
    dim: {
      opacity: 0.4,
    },
  })
);
