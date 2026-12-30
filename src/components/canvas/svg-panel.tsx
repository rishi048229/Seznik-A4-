/**
 * Inspector panels for an imported SVG: exact size in mm / cm / in, position, turn and flip,
 * colours (all or one at a time), the print look (black only, invert, outline, line width),
 * crop and "tile copies on the page".
 */
import { useState } from 'react';
import { Pressable, ScrollView as RNScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import { PALETTE } from '@/lib/canvas/factory';
import { LENGTH_UNITS, SVG_LOOK_RESET, fromUnit, svgColors, svgCrop, svgLockAspect, svgLookChanged, svgResize, toUnit, type LengthUnit } from '@/lib/canvas/svg';
import type { El, SvgEl } from '@/lib/canvas/types';

import { Segmented, StepSlider, Stepper, Swatches, ToolButton, Text, TextInput } from './ui';

type Patch = (patch: Partial<El>, key?: string) => void;

/** A number box that commits when editing ends, so typing "12.5" does not jump around. */
function NumberField({ label, value, onCommit, suffix, anywhere = false }: { anywhere?: boolean; label: string; value: number; onCommit: (v: number) => void; suffix: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null) {
      const v = Number(draft.replace(',', '.'));
      if (draft.trim() && Number.isFinite(v) && (anywhere || v > 0)) onCommit(v);
    }
    setDraft(null);
  };
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={draft ?? String(value)}
        onChangeText={setDraft}
        onEndEditing={commit}
        onSubmitEditing={commit}
        keyboardType={anywhere ? 'numbers-and-punctuation' : 'decimal-pad'}
        selectTextOnFocus
        accessibilityLabel={`${label} in ${suffix}`}
        style={styles.fieldInput}
      />
      <Text style={styles.fieldSuffix}>{suffix}</Text>
    </View>
  );
}

let lastUnit: LengthUnit = 'mm';

export function SvgSizePanel({ el, patch }: { el: SvgEl; patch: Patch }) {
  const [unit, setUnitState] = useState<LengthUnit>(lastUnit);
  const setUnit = (u: LengthUnit) => {
    lastUnit = u;
    setUnitState(u);
  };
  const set = (side: 'w' | 'h', v: number) => patch(svgResize(el, side, fromUnit(v, unit)));
  const turn = (by: number) => patch({ rot: (((Math.round(el.rot) + by) % 360) + 360) % 360 });
  return (
    <View style={styles.stack}>
      <Segmented value={unit} options={LENGTH_UNITS.map((u) => ({ key: u.key, label: u.label }))} onChange={setUnit} />
      <View style={styles.inline}>
        <NumberField label="W" value={toUnit(el.w, unit)} suffix={unit} onCommit={(v) => set('w', v)} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={el.lockAspect === false ? 'Keep proportions: off' : 'Keep proportions: on'}
          onPress={() => patch(svgLockAspect(el, el.lockAspect === false))}
          hitSlop={{ top: 4, bottom: 4 }} style={[styles.lock, el.lockAspect !== false && styles.lockOn]}>
          <Text style={[styles.lockText, el.lockAspect !== false && styles.lockTextOn]}>{el.lockAspect === false ? 'Free' : 'Locked'}</Text>
        </Pressable>
        <NumberField label="H" value={toUnit(el.h, unit)} suffix={unit} onCommit={(v) => set('h', v)} />
      </View>
      <View style={styles.inline}>
        <NumberField anywhere label="X" value={toUnit(el.x, unit)} suffix={unit} onCommit={(v) => patch({ x: fromUnit(v, unit) })} />
        <NumberField anywhere label="Y" value={toUnit(el.y, unit)} suffix={unit} onCommit={(v) => patch({ y: fromUnit(v, unit) })} />
      </View>
      <View style={styles.inline}>
        <ToolButton icon="arrow-undo" label="Turn left" onPress={() => turn(-90)} />
        <ToolButton icon="arrow-redo" label="Turn right" onPress={() => turn(90)} />
        <ToolButton icon="swap-horizontal" label="Flip ↔" active={el.flipX} onPress={() => patch({ flipX: !el.flipX })} />
        <ToolButton icon="swap-vertical" label="Flip ↕" active={el.flipY} onPress={() => patch({ flipY: !el.flipY })} />
      </View>
      <StepSlider label="Angle" value={el.rot} min={0} max={359} step={1} onChange={(rot) => patch({ rot }, 'svgrot')} format={(v) => `${Math.round(v)}°`} />
    </View>
  );
}

const INKS = PALETTE.slice(0, 12);

export function SvgColourPanel({ el, patch }: { el: SvgEl; patch: Patch }) {
  const colors = svgColors(el.markup);
  const [pick, setPick] = useState<string | null>(null);
  const current = pick && colors.includes(pick) ? pick : null;
  const setOne = (from: string, to: string) => {
    const recolor = { ...el.recolor };
    if (!to || to.toLowerCase() === from) delete recolor[from];
    else recolor[from] = to;
    patch({ recolor });
  };
  return (
    <View style={styles.stack}>
      {colors.length > 1 ? (
        <>
          <ThemedText type="caption" themeColor="textSecondary">
            Colours in this drawing: tap one to change just that colour
          </ThemedText>
          <RNScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.colorRow}>
            {colors.map((c) => (
              <Pressable key={c} accessibilityLabel={`Change ${c}`} onPress={() => setPick(current === c ? null : c)} style={[styles.colorChip, current === c && styles.colorChipOn]}>
                <View style={[styles.dot, { backgroundColor: c }]} />
                <View style={[styles.dot, { backgroundColor: el.recolor[c] ?? c }]} />
              </Pressable>
            ))}
          </RNScrollView>
          {current ? <Swatches value={el.recolor[current] ?? ''} onPick={(to) => setOne(current, to)} none colors={INKS} /> : null}
        </>
      ) : null}
      <ThemedText type="caption" themeColor="textSecondary">
        All fills (⊘ keeps the file&apos;s colours)
      </ThemedText>
      <Swatches value={el.fillAll} onPick={(fillAll) => patch({ fillAll })} none colors={INKS} />
      <ThemedText type="caption" themeColor="textSecondary">
        All lines
      </ThemedText>
      <Swatches value={el.strokeAll} onPick={(strokeAll) => patch({ strokeAll })} none colors={INKS} />
    </View>
  );
}

export function SvgLookPanel({ el, patch }: { el: SvgEl; patch: Patch }) {
  return (
    <View style={styles.stack}>
      <View style={styles.inline}>
        <ToolButton icon="print" label="Black only" active={el.mono} onPress={() => patch({ mono: !el.mono })} />
        <ToolButton icon="contrast" label="Invert" active={el.invert} onPress={() => patch({ invert: !el.invert })} />
        <ToolButton icon="scan-outline" label="Outline" active={el.outline} onPress={() => patch({ outline: !el.outline })} />
        <ToolButton icon="refresh" label="Reset" disabled={!svgLookChanged(el)} onPress={() => patch(SVG_LOOK_RESET)} />
      </View>
      <StepSlider label="Lines" value={el.strokeMm} min={0} max={3} step={0.05} onChange={(strokeMm) => patch({ strokeMm }, 'svgsw')} format={(v) => (v === 0 ? 'File' : `${v.toFixed(2)}`)} />
      <ThemedText type="caption" themeColor="textSecondary">
        Black only prints sharpest on the thermal printer: light colours turn white, the rest solid black.
      </ThemedText>
    </View>
  );
}

export function SvgCropPanel({ el, patch }: { el: SvgEl; patch: Patch }) {
  const c = el.crop ?? { l: 0, t: 0, r: 0, b: 0 };
  const side = (key: keyof SvgEl['crop'], label: string) => (
    <StepSlider key={key} label={label} value={c[key]} min={0} max={0.45} step={0.01} onChange={(v) => patch(svgCrop(el, { ...c, [key]: v }), `svgcrop${key}`)} format={(v) => `${Math.round(v * 100)}%`} />
  );
  return (
    <View>
      {side('l', 'Left')}
      {side('r', 'Right')}
      {side('t', 'Top')}
      {side('b', 'Bottom')}
      <View style={styles.inline}>
        <ToolButton icon="expand" label="Full drawing" disabled={!c.l && !c.t && !c.r && !c.b} onPress={() => patch(svgCrop(el, { l: 0, t: 0, r: 0, b: 0 }))} />
      </View>
    </View>
  );
}

let lastCount = 8;
let lastGap = 4;

export function SvgTilePanel({ onTile }: { onTile: (count: number, gap: number) => void }) {
  const [count, setCountState] = useState(lastCount);
  const [gap, setGapState] = useState(lastGap);
  const setCount = (v: number) => {
    lastCount = v;
    setCountState(v);
  };
  const setGap = (v: number) => {
    lastGap = v;
    setGapState(v);
  };
  return (
    <View style={styles.stack}>
      <View style={styles.inline}>
        <ThemedText type="caption" themeColor="textSecondary">
          Copies
        </ThemedText>
        <Stepper label="copies" value={count} min={2} max={120} onChange={setCount} />
        <ToolButton icon="grid" label={`Tile ${count}`} onPress={() => onTile(count, gap)} />
        <ToolButton icon="apps" label="Fill page" onPress={() => onTile(0, gap)} />
      </View>
      <StepSlider label="Gap" value={gap} min={0} max={20} step={0.5} onChange={setGap} format={(v) => `${v} mm`} />
      <ThemedText type="caption" themeColor="textSecondary">
        Lays copies out in a grid on this page, at this size: handy for stickers and labels.
      </ThemedText>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    stack: { gap: Spacing.two },
    inline: { flexDirection: 'row', gap: 6, alignItems: 'center', flexWrap: 'wrap' },
    field: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.light.surfaceRaised, borderRadius: Radius.sm, paddingHorizontal: 10, minHeight: 44 },
    fieldLabel: { fontFamily: BrandFonts.semibold, fontSize: 13, color: Colors.light.textSecondary },
    fieldInput: { minWidth: 58, paddingVertical: 6, fontFamily: BrandFonts.semibold, fontSize: 15, color: Colors.light.text },
    fieldSuffix: { fontFamily: BrandFonts.medium, fontSize: 12, color: Colors.light.muted },
    lock: { paddingHorizontal: 12, minHeight: 36, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.light.borderStrong, justifyContent: 'center' },
    lockOn: { backgroundColor: Colors.light.primarySolid, borderColor: Colors.light.primarySolid },
    lockText: { fontFamily: BrandFonts.medium, fontSize: 12, color: Colors.light.text },
    lockTextOn: { color: Colors.light.onPrimary },
    colorRow: { gap: 8, paddingVertical: 2 },
    colorChip: { flexDirection: 'row', gap: 2, padding: 4, borderRadius: Radius.pill, borderWidth: 2, borderColor: 'transparent', backgroundColor: Colors.light.surfaceRaised },
    colorChipOn: { borderColor: Colors.light.primary },
    dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: Colors.light.borderStrong },
  })
);
