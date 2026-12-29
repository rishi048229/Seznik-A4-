import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { AppIconName } from '@/components/app-icon';
import { LetterButton, Segmented, StepSlider, Swatches, Text, TextInput, ToolButton } from '@/components/canvas/ui';
import { BrandFonts, Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import { boxOf, resizeAnnotation, type Annotation, type FontFamily } from '@/lib/convert/pdf-edit';
import { STAMPS, stampWidth } from '@/lib/convert/pdf-marks';

/** The bars under the page: tools, the selected item, typing. */

export const COLORS = ['#111111', '#1a56db', '#d32f2f', '#00a14b', '#f59e0b', '#7c3aed'];
export const HIGHLIGHTS = ['#ffe94d', '#9cf09a', '#9fd8ff', '#ffb3d6'];
const NOTES = ['#fff3a3', '#d5f5e0', '#dbeafe', '#ffffff'];

export type LineDraft = { text: string; sizePt: number; color: string; bold: boolean };

const set = (a: Annotation, change: Record<string, unknown>) => ({ ...a, ...change }) as Annotation;

export function Strip({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.strip}>
      {children}
    </ScrollView>
  );
}

type Panel = 'color' | 'fill' | 'line' | 'font' | 'note' | 'fade' | 'stamp';

/** Everything that can be done with the selected item. */
export function SelectionBar({
  mark,
  pages,
  onChange,
  onRetype,
  onCopy,
  onEveryPage,
  onOrder,
  onNewSign,
  onDelete,
  onDone,
}: {
  mark: Annotation;
  pages: number;
  /** The same `key` in a row is one undo step (a slider being dragged). */
  onChange: (mark: Annotation, key?: string) => void;
  onRetype: () => void;
  onCopy: () => void;
  onEveryPage: () => void;
  onOrder: (to: 'front' | 'back') => void;
  onNewSign: () => void;
  onDelete: () => void;
  onDone: () => void;
}) {
  const [open, setOpen] = useState<Panel | null>(null);
  const change = (values: Record<string, unknown>, key?: string) => onChange(set(mark, values), key && `${key}:${mark.id}`);
  const chip = (id: Panel, icon: AppIconName, label: string) => <ToolButton key={id} icon={icon} label={label} active={open === id} onPress={() => setOpen(open === id ? null : id)} />;
  const scale = (by: number) => {
    const b = boxOf(mark);
    onChange(resizeAnnotation(mark, { x: b.x, y: b.y, w: b.w * by, h: b.h * by }), `size:${mark.id}`);
  };

  const own: ReactNode[] = [];
  let panel: ReactNode = null;
  const colour = (value: string, key: 'color' | 'stroke', colors = COLORS) => <Swatches value={value} colors={colors} onPick={(c) => change({ [key]: c })} />;

  if (mark.type === 'text') {
    own.push(
      <ToolButton key="words" icon="create" label="Words" onPress={onRetype} />,
      <ToolButton key="less" icon="remove" label="Smaller" onPress={() => change({ sizePt: Math.max(5, Math.round(mark.sizePt - 1)) }, 'size')} />,
      <ToolButton key="more" icon="add" label="Bigger" onPress={() => change({ sizePt: Math.min(120, Math.round(mark.sizePt + 1)) }, 'size')} />,
      chip('color', 'color-palette', 'Colour'),
      <LetterButton key="b" letter="B" label="Bold" on={!!mark.bold} onPress={() => change({ bold: !mark.bold })} />,
      <LetterButton key="i" letter="I" label="Italic" on={!!mark.italic} onPress={() => change({ italic: !mark.italic })} />,
      <LetterButton key="u" letter="U" label="Under" on={!!mark.underline} onPress={() => change({ underline: !mark.underline })} />,
      <LetterButton key="s" letter="S" label="Strike" on={!!mark.strike} onPress={() => change({ strike: !mark.strike })} />,
      chip('font', 'text', 'Font'),
      chip('note', 'color-fill', 'Back'),
    );
    if (open === 'color') panel = colour(mark.color, 'color');
    else if (open === 'note') panel = <Swatches value={mark.bg ?? ''} none colors={NOTES} onPick={(c) => change({ bg: c || null })} />;
    else if (open === 'font') {
      panel = (
        <View style={styles.stack}>
          <Segmented<FontFamily> value={mark.font} options={[{ key: 'sans', label: 'Plain' }, { key: 'serif', label: 'Serif' }, { key: 'mono', label: 'Typewriter' }]} onChange={(font) => change({ font })} />
          <Segmented
            value={mark.align ?? 'left'}
            options={[
              { key: 'left', label: 'Left', icon: 'textLeft' },
              { key: 'center', label: 'Centre', icon: 'textCenter' },
              { key: 'right', label: 'Right', icon: 'textRight' },
            ]}
            onChange={(align) => change({ align })}
          />
        </View>
      );
    }
  } else if (mark.type === 'rect' || mark.type === 'ellipse') {
    own.push(chip('color', 'color-palette', 'Outline'), chip('fill', 'color-fill', 'Fill'), chip('line', 'options', 'Thickness'));
    if (open === 'color') panel = colour(mark.stroke, 'stroke');
    else if (open === 'fill') panel = <Swatches value={mark.fill ?? ''} none colors={[...COLORS, '#ffffff', ...HIGHLIGHTS]} onPick={(c) => change({ fill: c || null })} />;
    else if (open === 'line') panel = <StepSlider label="Thickness" value={mark.width} min={0.5} max={10} step={0.5} format={(v) => `${v} pt`} onChange={(width) => change({ width }, 'width')} />;
  } else if (mark.type === 'line' || mark.type === 'arrow' || mark.type === 'ink') {
    own.push(chip('color', 'color-palette', 'Colour'), chip('line', 'options', 'Thickness'));
    if (open === 'color') panel = colour(mark.color, 'color');
    else if (open === 'line') panel = <StepSlider label="Thickness" value={mark.width} min={0.5} max={10} step={0.5} format={(v) => `${v} pt`} onChange={(width) => change({ width }, 'width')} />;
  } else if (mark.type === 'highlight' || mark.type === 'underline' || mark.type === 'strikeout') {
    own.push(chip('color', 'color-palette', 'Colour'));
    if (open === 'color') panel = colour(mark.color, 'color', mark.type === 'highlight' ? HIGHLIGHTS : COLORS);
  } else if (mark.type === 'symbol') {
    own.push(
      <ToolButton key="tick" icon="check" label="Tick" active={mark.kind === 'tick'} onPress={() => change({ kind: 'tick' })} />,
      <ToolButton key="cross" icon="close" label="Cross" active={mark.kind === 'cross'} onPress={() => change({ kind: 'cross' })} />,
      <ToolButton key="dot" icon="radio-button-on" label="Dot" active={mark.kind === 'dot'} onPress={() => change({ kind: 'dot' })} />,
      chip('color', 'color-palette', 'Colour'),
    );
    if (open === 'color') panel = colour(mark.color, 'color');
  } else if (mark.type === 'stamp') {
    own.push(chip('stamp', 'stamp', 'Wording'), chip('color', 'color-palette', 'Colour'));
    if (open === 'color') panel = colour(mark.color, 'color');
    else if (open === 'stamp') {
      panel = (
        <View style={styles.wrap}>
          {STAMPS.map((s) => (
            <Pressable
              key={s.text}
              accessibilityRole="button"
              accessibilityState={{ selected: mark.text === s.text }}
              onPress={() => change({ text: s.text, color: s.color, w: (stampWidth(s.text) * mark.h) / 34 })}
              style={[styles.stamp, { borderColor: s.color }, mark.text === s.text && styles.stampOn]}>
              <Text style={[styles.stampText, { color: s.color }]}>{s.text}</Text>
            </Pressable>
          ))}
        </View>
      );
    }
  } else if (mark.type === 'image' && mark.sign) own.push(<ToolButton key="sign" icon="signature" label="Sign again" onPress={onNewSign} />);

  if (mark.type === 'image' || mark.type === 'stamp' || mark.type === 'symbol') {
    own.push(<ToolButton key="less" icon="remove" label="Smaller" onPress={() => scale(1 / 1.1)} />, <ToolButton key="more" icon="add" label="Bigger" onPress={() => scale(1.1)} />);
  }
  if (mark.type === 'text' || mark.type === 'image' || mark.type === 'stamp') {
    own.push(chip('fade', 'contrast', 'Fade'));
    if (open === 'fade') panel = <StepSlider label="Strength" value={mark.opacity ?? 1} min={0.1} max={1} step={0.05} format={(v) => `${Math.round(v * 100)}%`} onChange={(opacity) => change({ opacity }, 'fade')} />;
  }

  return (
    <View>
      {panel ? <View style={styles.panel}>{panel}</View> : null}
      <Strip>
        <ToolButton icon="checkmark-circle" label="Done" onPress={onDone} />
        <ToolButton icon="trash" label="Delete" danger onPress={onDelete} />
        <View style={styles.rule} />
        {own}
        <ToolButton icon="copy" label="Copy" onPress={onCopy} />
        {pages > 1 ? <ToolButton icon="documents" label="All pages" onPress={onEveryPage} /> : null}
        <ToolButton icon="arrow-up-circle" label="To front" onPress={() => onOrder('front')} />
        <ToolButton icon="arrow-down-circle" label="To back" onPress={() => onOrder('back')} />
      </Strip>
    </View>
  );
}

/** Colour and thickness of the pen or marker, while it is picked up. */
export function PenBar({ hint, color, colors, width, onColor, onWidth, onDone }: { hint: string; color: string; colors: string[]; width?: number; onColor: (c: string) => void; onWidth?: (w: number) => void; onDone: () => void }) {
  return (
    <View style={styles.pen}>
      <Text style={styles.hint}>{hint}</Text>
      <View style={styles.penRow}>
        <View style={styles.grow}>
          <Swatches value={color} colors={colors} onPick={onColor} />
        </View>
        <ToolButton icon="checkmark" label="Done" active onPress={onDone} />
      </View>
      {width !== undefined && onWidth ? <StepSlider label="Thickness" value={width} min={0.5} max={10} step={0.5} format={(v) => `${v} pt`} onChange={onWidth} /> : null}
    </View>
  );
}

/** Changing a line the PDF already has. */
export function LineBar({ draft, onDraft, onApply, onRemove, onClose }: { draft: LineDraft; onDraft: (d: LineDraft) => void; onApply: () => void; onRemove: () => void; onClose: () => void }) {
  const size = (by: number) => onDraft({ ...draft, sizePt: Math.max(4, Math.min(96, Math.round((draft.sizePt + by) * 2) / 2)) });
  return (
    <View>
      <View style={styles.type}>
        <TextInput autoFocus multiline value={draft.text} onChangeText={(text) => onDraft({ ...draft, text })} placeholder="Empty: the line is removed" placeholderTextColor={Colors.light.muted} style={styles.input} accessibilityLabel="Words of this line" />
        <ToolButton icon="checkmark" label="Change" active onPress={onApply} />
      </View>
      <Strip>
        <ToolButton icon="close" label="Cancel" onPress={onClose} />
        <ToolButton icon="trash" label="Remove" danger onPress={onRemove} />
        <View style={styles.rule} />
        <ToolButton icon="remove" label="Smaller" onPress={() => size(-0.5)} />
        <Text style={styles.points}>{Math.round(draft.sizePt * 10) / 10} pt</Text>
        <ToolButton icon="add" label="Bigger" onPress={() => size(0.5)} />
        <LetterButton letter="B" label="Bold" on={draft.bold} onPress={() => onDraft({ ...draft, bold: !draft.bold })} />
        <View style={styles.rule} />
        <Swatches value={draft.color} colors={COLORS} onPick={(color) => onDraft({ ...draft, color })} />
      </Strip>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    strip: { paddingHorizontal: Spacing.two, paddingVertical: 6, gap: 2, alignItems: 'center' },
    rule: { width: 1, height: 30, marginHorizontal: 6, backgroundColor: Colors.light.border },
    stack: { gap: Spacing.two },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    panel: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
    stamp: { borderWidth: 1.5, borderRadius: 4, paddingHorizontal: 10, minHeight: 38, justifyContent: 'center' },
    stampOn: { backgroundColor: Colors.light.surfaceRaised },
    stampText: { fontFamily: BrandFonts.bold, fontSize: 12 },
    pen: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: Spacing.two },
    penRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
    grow: { flex: 1 },
    hint: { fontFamily: BrandFonts.medium, fontSize: 13, color: Colors.light.textSecondary },
    type: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
    input: { flex: 1, minHeight: 46, maxHeight: 110, borderRadius: Radius.sm, borderWidth: 1.5, borderColor: Colors.light.primary, paddingHorizontal: 12, paddingVertical: 10, fontFamily: BrandFonts.medium, fontSize: 16, color: Colors.light.text, backgroundColor: Colors.light.surface },
    points: { minWidth: 48, textAlign: 'center', fontFamily: BrandFonts.medium, fontSize: 13, color: Colors.light.text },
  }),
);
