import { Image } from 'expo-image';
import { memo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView as RNScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector, ScrollView } from 'react-native-gesture-handler';
import { type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path as SvgPath } from 'react-native-svg';

import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { getTattooCatalog } from '@/constants/tattoos/catalog';
import { BrandFonts, Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import { BG_PALETTE, makeCode, makeImage, makeLine, makeShape, makeText, PALETTE } from '@/lib/canvas/factory';
import { ICONS } from '@/lib/canvas/icons';
import type { Doc, El, Page, PatternKind } from '@/lib/canvas/types';
import { Alert } from '@/lib/dialog';
import { pickSvg } from '@/lib/canvas/svg-file';
import { pickPhotos } from '@/lib/printables/image-data';
import { tattooFileUri } from '@/lib/tattoos/print-html';

import { Segmented, StepSlider, Stepper, Swatches, ToolButton, type IconName, Text } from './ui';

export type Maker = (pageW: number, pageH: number) => El | Promise<El | null> | null;
export type Brush = { color: string; width: number };
export type DragState = { x: number; y: number; on: boolean };

export type TrayTab = 'text' | 'shapes' | 'stickers' | 'photos' | 'flash' | 'codes' | 'draw' | 'page' | 'layers';

const TABS: { key: TrayTab; label: string; icon: IconName }[] = [
  { key: 'text', label: 'Text', icon: 'text' },
  { key: 'shapes', label: 'Shapes', icon: 'shapes' },
  { key: 'stickers', label: 'Stickers', icon: 'happy' },
  { key: 'photos', label: 'Photos', icon: 'image' },
  { key: 'flash', label: 'Tattoos', icon: 'sparkles' },
  { key: 'codes', label: 'Codes', icon: 'qr-code' },
  { key: 'draw', label: 'Draw', icon: 'brush' },
  { key: 'page', label: 'Page', icon: 'document' },
  { key: 'layers', label: 'Layers', icon: 'layers' },
];

type Props = {
  doc: Doc;
  page: Page;
  pageIndex: number;
  selectedId: string;
  tab: TrayTab;
  onTab: (tab: TrayTab) => void;
  brush: Brush;
  onBrush: (brush: Brush) => void;
  onAdd: (make: Maker) => void;
  onDrop: (make: Maker, absX: number, absY: number) => void;
  drag: SharedValue<DragState>;
  onGhost: (label: string) => void;
  onPage: (patch: Partial<Page>) => void;
  onSize: () => void;
  onSelect: (id: string) => void;
  onToggleLock: (id: string) => void;
  onDelete: (id: string) => void;
  /** Opens the QR wizard (UPI, WhatsApp, contact, Wi-Fi…). */
  onQrWizard: () => void;
  /** Header, footer and page numbers. */
  onFurniture: () => void;
  onMyDetails: () => void;
  onFillList: () => void;
  onAddPage: () => void;
  safeGuide: boolean;
  onSafeGuide: (on: boolean) => void;
  /** The body is folded away to give the page more room; the tabs stay. */
  collapsed: boolean;
  onCollapse: (collapsed: boolean) => void;
};

export function Tray(props: Props) {
  const { tab, onTab, collapsed, onCollapse } = props;
  return (
    <View style={styles.tray}>
      <View style={styles.tabBar}>
      <RNScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} style={styles.tabScroll}>
        {TABS.map((item) => {
          const on = item.key === tab;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => {
                onTab(item.key);
                if (collapsed) onCollapse(false);
              }}
              style={[styles.tab, on && !collapsed && styles.tabOn]}>
              <AppIcon name={item.icon} size={17} color={on && !collapsed ? Colors.light.onPrimary : Colors.light.text} />
              <Text style={[styles.tabText, on && !collapsed && styles.tabTextOn]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </RNScrollView>
        <Pressable accessibilityRole="button" accessibilityLabel={collapsed ? 'Show the panel' : 'Hide the panel for more room'} onPress={() => onCollapse(!collapsed)} style={styles.fold} hitSlop={4}>
          <AppIcon name={collapsed ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.light.text} />
        </Pressable>
      </View>
      {collapsed ? null : <View style={styles.body}>{content(props)}</View>}
    </View>
  );
}

function content(p: Props): ReactNode {
  switch (p.tab) {
    case 'text':
      return <TextTiles {...p} />;
    case 'shapes':
      return <ShapeTiles {...p} />;
    case 'stickers':
      return <StickerTiles {...p} />;
    case 'photos':
      return <PhotoTiles {...p} />;
    case 'flash':
      return <FlashTiles {...p} />;
    case 'codes':
      return <CodeTiles {...p} />;
    case 'draw':
      return <DrawPanel {...p} />;
    case 'page':
      return <PagePanel {...p} />;
    default:
      return <LayersPanel {...p} />;
  }
}

// ---- tiles --------------------------------------------------------------------------------

type TileProps = { label: string; make: Maker; onAdd: Props['onAdd']; onDrop: Props['onDrop']; drag: Props['drag']; onGhost: Props['onGhost']; children: ReactNode };

/** Tap to add in the middle; press and drag to drop where you want it. */
const Tile = memo(function Tile({ label, make, onAdd, onDrop, drag, onGhost, children }: TileProps) {
  // Plain JS callbacks: the gestures call them through scheduleOnRN (a function is not passed as data).
  const add = () => onAdd(make);
  const drop = (x: number, y: number) => onDrop(make, x, y);
  const pan = Gesture.Pan()
    .activateAfterLongPress(220)
    .onStart((e) => {
      'worklet';
      drag.set({ x: e.absoluteX, y: e.absoluteY, on: true });
      scheduleOnRN(onGhost, label);
    })
    .onUpdate((e) => {
      'worklet';
      drag.set({ x: e.absoluteX, y: e.absoluteY, on: true });
    })
    .onEnd((e, success) => {
      'worklet';
      if (success) scheduleOnRN(drop, e.absoluteX, e.absoluteY);
    })
    .onFinalize(() => {
      'worklet';
      drag.set({ x: 0, y: 0, on: false });
    });
  const tap = Gesture.Tap().onEnd((_e, success) => {
    'worklet';
    if (success) scheduleOnRN(add);
  });
  return (
    <GestureDetector gesture={Gesture.Race(pan, tap)}>
      <View accessibilityRole="button" accessibilityLabel={`Add ${label}`} style={styles.tile} collapsable={false}>
        <View style={styles.tileArt}>{children}</View>
        <Text numberOfLines={1} style={styles.tileLabel}>
          {label}
        </Text>
      </View>
    </GestureDetector>
  );
});

function Row({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {children}
    </ScrollView>
  );
}

function IconArt({ d, evenOdd, color = Colors.light.text }: { d: string; evenOdd?: boolean; color?: string }) {
  return (
    <Svg width={36} height={36} viewBox="0 0 100 100">
      <SvgPath d={d} fill={color} fillRule={evenOdd ? 'evenodd' : 'nonzero'} />
    </Svg>
  );
}

function T(p: Props, label: string, make: Maker, art: ReactNode) {
  return (
    <Tile key={label} label={label} make={make} onAdd={p.onAdd} onDrop={p.onDrop} drag={p.drag} onGhost={p.onGhost}>
      {art}
    </Tile>
  );
}

function typeArt(text: string, style: object) {
  return (
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={[styles.typeArt, style]}>
      {text}
    </Text>
  );
}

const TEXT_STYLES: { label: string; text: string; w: number; opts: Partial<Parameters<typeof makeText>[0]>; art: object }[] = [
  { label: 'Heading', text: 'Heading', w: 120, opts: { size: 40, bold: true }, art: { fontFamily: BrandFonts.black, fontSize: 20 } },
  { label: 'Subheading', text: 'Subheading', w: 110, opts: { size: 24, bold: true }, art: { fontFamily: BrandFonts.bold, fontSize: 16 } },
  { label: 'Body text', text: 'Add your text here', w: 100, opts: { size: 14 }, art: { fontFamily: BrandFonts.regular, fontSize: 13 } },
  { label: 'Caption', text: 'Small note', w: 60, opts: { size: 9, color: '#666666' }, art: { fontFamily: BrandFonts.regular, fontSize: 10 } },
  { label: 'Price', text: '₹499', w: 80, opts: { size: 54, bold: true, align: 'center' }, art: { fontFamily: BrandFonts.black, fontSize: 20 } },
  { label: 'Handwritten', text: 'Hello!', w: 90, opts: { size: 30, font: 'casual' }, art: { fontFamily: 'casual', fontSize: 18 } },
  { label: 'Serif title', text: 'Elegant', w: 110, opts: { size: 32, font: 'serif', italic: true }, art: { fontFamily: 'serif', fontSize: 17, fontStyle: 'italic' } },
  { label: 'हिंदी', text: 'नमस्ते', w: 100, opts: { size: 34, bold: true }, art: { fontSize: 18, fontWeight: '700' } },
  { label: 'Centred', text: 'Notice', w: 90, opts: { size: 20, bold: true, align: 'center' }, art: { fontFamily: BrandFonts.bold, fontSize: 15 } },
];

function TextTiles(p: Props) {
  return (
    <Row>
      {TEXT_STYLES.map((s) =>
        T(
          p,
          s.label,
          () => makeText({ text: s.text, w: s.w, h: 14, ...s.opts }),
          typeArt(s.text.slice(0, 8), { color: Colors.light.text, ...s.art })
        )
      )}
    </Row>
  );
}

function ShapeTiles(p: Props) {
  const frame = (inset: number, extra: Partial<Parameters<typeof makeShape>[0]>): Maker => (pw, ph) =>
    makeShape({ kind: 'rect', x: inset, y: inset, w: pw - inset * 2, h: ph - inset * 2, fill: '', stroke: '#000000', strokeW: 1.2, ...extra });
  return (
    <Row>
      {T(p, 'Rectangle', () => makeShape({ kind: 'rect', w: 50, h: 36 }), <View style={[styles.glyphBox, { backgroundColor: Colors.light.text }]} />)}
      {T(p, 'Rounded', () => makeShape({ kind: 'round', w: 50, h: 36, radius: 6 }), <View style={[styles.glyphBox, { backgroundColor: Colors.light.text, borderRadius: 9 }]} />)}
      {T(p, 'Circle', () => makeShape({ kind: 'ellipse', w: 40, h: 40 }), <View style={[styles.glyphBox, { backgroundColor: Colors.light.text, borderRadius: 18, width: 34 }]} />)}
      {T(p, 'Line', () => makeLine({ w: 70, h: 4 }), <View style={[styles.glyphLine, { backgroundColor: Colors.light.text }]} />)}
      {T(p, 'Dashed line', () => makeLine({ w: 70, h: 4, dash: true }), <View style={[styles.glyphLine, { borderTopWidth: 3, borderStyle: 'dashed', borderColor: Colors.light.text, backgroundColor: 'transparent', height: 0 }]} />)}
      {T(p, 'Border', frame(5, {}), <View style={[styles.glyphBox, { borderWidth: 2, borderColor: Colors.light.text }]} />)}
      {T(p, 'Thick border', frame(5, { strokeW: 3 }), <View style={[styles.glyphBox, { borderWidth: 4, borderColor: Colors.light.text }]} />)}
      {T(p, 'Soft border', frame(6, { kind: 'round', radius: 8 }), <View style={[styles.glyphBox, { borderWidth: 2, borderColor: Colors.light.text, borderRadius: 9 }]} />)}
      {T(p, 'Dashed border', frame(6, { dash: true, strokeW: 0.8 }), <View style={[styles.glyphBox, { borderWidth: 2, borderStyle: 'dashed', borderColor: Colors.light.text }]} />)}
      {ICONS.filter((i) => i.group === 'shape').map((icon) =>
        T(p, icon.label, () => makeShape({ kind: icon.key, w: 44, h: 44 }), <IconArt d={icon.d} evenOdd={icon.evenOdd} />)
      )}
    </Row>
  );
}

function StickerTiles(p: Props) {
  return (
    <Row>
      {ICONS.filter((i) => i.group === 'sticker').map((icon) =>
        T(p, icon.label, () => makeShape({ kind: icon.key, w: 36, h: 36 }), <IconArt d={icon.d} evenOdd={icon.evenOdd} />)
      )}
    </Row>
  );
}

/** Upload an .svg: sanitised, sized from the file (or 80 mm wide), centred on the page. */
const svgFromFile: Maker = async (pageW, pageH) => {
  try {
    const picked = await pickSvg(pageW, pageH);
    return picked?.el ?? null;
  } catch (error) {
    Alert.alert('Could not use this SVG', error instanceof Error ? error.message : 'The file could not be read.');
    return null;
  }
};

function PhotoTiles(p: Props) {
  const fromPicker = (camera: boolean): Maker => async () => {
    const [photo] = await pickPhotos({ camera });
    if (!photo) return null;
    const aspect = photo.width > 0 && photo.height > 0 ? photo.width / photo.height : 1;
    return makeImage({ uri: photo.uri, aspect, w: 80, h: 80 / aspect, fit: 'cover' });
  };
  return (
    <Row>
      {T(p, 'Gallery', fromPicker(false), <AppIcon name="images" size={30} color={Colors.light.text} />)}
      {T(p, 'Camera', fromPicker(true), <AppIcon name="camera" size={30} color={Colors.light.text} />)}
      {T(p, 'SVG file', svgFromFile, <Text style={styles.svgBadge}>SVG</Text>)}
      <View style={styles.note}>
        <ThemedText type="caption" themeColor="textSecondary">
          Tap a photo to adjust it: grey or black &amp; white suits the printer best. SVG logos and line art stay sharp at any size.
        </ThemedText>
      </View>
    </Row>
  );
}

function FlashTiles(p: Props) {
  const [designs] = useState(() => getTattooCatalog());
  return (
    <Row>
      {designs.map((design) => (
        <Tile
          key={design.id}
          label={design.name}
          onAdd={p.onAdd}
          onDrop={p.onDrop}
          drag={p.drag}
          onGhost={p.onGhost}
          make={async () => {
            const uri = await tattooFileUri(design);
            return makeImage({ uri, tattooId: design.id, w: 60, h: 60, fit: 'contain', aspect: 1 });
          }}>
          <Image source={typeof design.image === 'string' ? { uri: design.image } : design.image} contentFit="contain" style={styles.flashArt} />
        </Tile>
      ))}
    </Row>
  );
}

function CodeTiles(p: Props) {
  return (
    <Row>
      <Pressable accessibilityRole="button" accessibilityLabel="QR wizard: UPI, WhatsApp, contact, Wi-Fi" onPress={p.onQrWizard} style={styles.tile}>
        <View style={[styles.tileArt, styles.wizardArt]}>
          <AppIcon name="sparkles" size={26} color={Colors.light.onPrimary} />
          <Text style={styles.wizardText}>UPI · Wi-Fi{'\n'}WhatsApp</Text>
        </View>
        <Text numberOfLines={1} style={styles.tileLabel}>
          QR wizard
        </Text>
      </Pressable>
      {T(p, 'QR code', () => makeCode({ kind: 'qr' }), <AppIcon name="qr-code" size={30} color={Colors.light.text} />)}
      {T(p, 'Barcode', () => makeCode({ kind: 'barcode' }), <AppIcon name="barcode" size={32} color={Colors.light.text} />)}
      {T(
        p,
        'Today',
        () => makeText({ text: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }), w: 80, size: 14 }),
        <AppIcon name="calendar" size={28} color={Colors.light.text} />
      )}
      <View style={styles.note}>
        <ThemedText type="caption" themeColor="textSecondary">
          Tap a code to change what it says.
        </ThemedText>
      </View>
    </Row>
  );
}

// ---- panels -------------------------------------------------------------------------------

function DrawPanel({ brush, onBrush }: Props) {
  return (
    <ScrollView contentContainerStyle={styles.panel}>
      <ThemedText type="caption" themeColor="textSecondary">
        Draw on the page with your finger. Each stroke is its own element: select it to move or delete.
      </ThemedText>
      <Swatches value={brush.color} onPick={(color) => onBrush({ ...brush, color })} colors={PALETTE.slice(0, 12)} />
      <StepSlider label="Pen width" value={brush.width} min={0.3} max={6} step={0.1} onChange={(width) => onBrush({ ...brush, width })} format={(v) => `${v.toFixed(1)} mm`} />
    </ScrollView>
  );
}

const PATTERNS: { key: PatternKind; label: string }[] = [
  { key: 'none', label: 'Plain' },
  { key: 'dots', label: 'Dots' },
  { key: 'grid', label: 'Grid' },
  { key: 'lines', label: 'Ruled' },
  { key: 'checks', label: 'Checks' },
];

function PagePanel({ page, onPage, onSize, doc, onFurniture, onMyDetails, onFillList, onAddPage, safeGuide, onSafeGuide }: Props) {
  return (
    <ScrollView contentContainerStyle={styles.panel}>
      <View style={styles.rowBetween}>
        <ThemedText type="smallBold">
          {Math.round(doc.w)} × {Math.round(doc.h)} mm
        </ThemedText>
        <ToolButton icon="resize" label="Page size" onPress={onSize} />
      </View>
      <View style={styles.inlineTools}>
        <ToolButton icon="docSheet" label="Fill from a list" accessibilityLabel="Fill from a list: an Excel list makes a page for every name" onPress={onFillList} />
        <ToolButton icon="person-circle" label="My details" onPress={onMyDetails} />
        <ToolButton icon="reader" label="Header & no." onPress={onFurniture} />
        <ToolButton icon="add-circle" label="Add page" onPress={onAddPage} />
        <ToolButton icon="scan-outline" label="Safe line" active={safeGuide} onPress={() => onSafeGuide(!safeGuide)} />
      </View>
      <ThemedText type="caption" themeColor="textSecondary">
        Keep text and codes inside the dashed blue line: the printer cannot reach the very edge of the paper.
      </ThemedText>
      <ThemedText type="caption" themeColor="textSecondary">
        Background
      </ThemedText>
      <Swatches value={page.bg} onPick={(bg) => onPage({ bg })} colors={[...BG_PALETTE, ...PALETTE.slice(6)]} />
      <ThemedText type="caption" themeColor="textSecondary">
        Pattern
      </ThemedText>
      <RNScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Segmented value={page.pattern} options={PATTERNS} onChange={(pattern) => onPage({ pattern })} />
      </RNScrollView>
      {page.pattern !== 'none' ? (
        <>
          <StepSlider label="Spacing" value={page.patternGap} min={2} max={20} step={0.5} onChange={(patternGap) => onPage({ patternGap })} format={(v) => `${v} mm`} />
          <Swatches value={page.patternColor} onPick={(patternColor) => onPage({ patternColor })} colors={['#C3CAC6', '#999999', '#666666', '#000000', '#F5B800', '#1F6FEB']} />
        </>
      ) : null}
    </ScrollView>
  );
}

function summary(el: El) {
  if (el.type === 'text') return el.text.replace(/\s+/g, ' ').slice(0, 28) || 'Text';
  if (el.type === 'shape') return el.kind === 'rect' ? 'Rectangle' : el.kind === 'round' ? 'Rounded box' : el.kind === 'ellipse' ? 'Circle' : el.kind === 'line' ? 'Line' : (ICONS.find((i) => i.key === el.kind)?.label ?? 'Shape');
  if (el.type === 'image') return el.tattooId ? 'Tattoo design' : 'Photo';
  if (el.type === 'code') return el.kind === 'qr' ? 'QR code' : 'Barcode';
  if (el.type === 'svg') return el.name ? `SVG · ${el.name.slice(0, 22)}` : 'SVG';
  return 'Drawing';
}

const TYPE_ICON: Record<El['type'], IconName> = { text: 'text', shape: 'shapes', image: 'image', code: 'qr-code', draw: 'brush', svg: 'color-wand' };

function LayersPanel({ page, selectedId, onSelect, onToggleLock, onDelete }: Props) {
  const items = [...page.elements].reverse();
  if (items.length === 0) {
    return (
      <View style={styles.panel}>
        <ThemedText type="small" themeColor="textSecondary">
          Nothing on this page yet. Add text, shapes, photos or stickers from the other tabs.
        </ThemedText>
      </View>
    );
  }
  return (
    <ScrollView contentContainerStyle={styles.layerList}>
      {items.map((el) => (
        <View key={el.id} style={[styles.layer, el.id === selectedId && styles.layerOn]}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Select ${summary(el)}`} onPress={() => onSelect(el.id)} style={styles.layerMain}>
            <AppIcon name={TYPE_ICON[el.type]} size={18} color={Colors.light.text} />
            <Text numberOfLines={1} style={styles.layerText}>
              {summary(el)}
            </Text>
          </Pressable>
          <Pressable accessibilityLabel={el.locked ? 'Unlock' : 'Lock'} onPress={() => onToggleLock(el.id)} style={styles.layerBtn}>
            <AppIcon name={el.locked ? 'lock-closed' : 'lock-open-outline'} size={18} color={el.locked ? Colors.light.primaryInk : Colors.light.muted} />
          </Pressable>
          <Pressable accessibilityLabel="Delete" onPress={() => onDelete(el.id)} style={styles.layerBtn}>
            <AppIcon name="trash-outline" size={18} color={Colors.light.danger} />
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

export { Stepper };

const styles = themedStyles(() =>
  StyleSheet.create({
    tray: { backgroundColor: Colors.light.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border },
    tabBar: { flexDirection: 'row', alignItems: 'center' },
    tabScroll: { flex: 1 },
    fold: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    wizardArt: { backgroundColor: Colors.light.primarySolid, gap: 4 },
    wizardText: { fontFamily: BrandFonts.semibold, fontSize: 9, lineHeight: 11, textAlign: 'center', color: Colors.light.onPrimary },
    inlineTools: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
    tabs: { paddingHorizontal: Spacing.two, paddingVertical: 6, gap: 6 },
    tab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 40, borderRadius: Radius.pill, backgroundColor: Colors.light.surfaceRaised },
    tabOn: { backgroundColor: Colors.light.primarySolid },
    tabText: { fontFamily: BrandFonts.medium, fontSize: 13, color: Colors.light.text },
    tabTextOn: { color: Colors.light.onPrimary },
    body: { height: 132 },
    row: { paddingHorizontal: Spacing.two, paddingVertical: 6, gap: 8, alignItems: 'center' },
    tile: { width: 74, alignItems: 'center', gap: 4 },
    tileArt: { width: 74, height: 82, borderRadius: Radius.sm, backgroundColor: Colors.light.surfaceRaised, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    tileLabel: { fontFamily: BrandFonts.medium, fontSize: 11, color: Colors.light.textSecondary, maxWidth: 74 },
    typeArt: { textAlign: 'center' },
    glyphBox: { width: 42, height: 30 },
    glyphLine: { width: 46, height: 3, borderRadius: 2 },
    flashArt: { width: 66, height: 66 },
    note: { width: 190, paddingHorizontal: 8 },
    svgBadge: { fontFamily: BrandFonts.bold, fontSize: 15, letterSpacing: 1, color: Colors.light.text, borderWidth: 2, borderColor: Colors.light.text, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2 },
    panel: { padding: Spacing.three, gap: Spacing.two },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    layerList: { paddingHorizontal: Spacing.two, paddingVertical: 6, gap: 6 },
    layer: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.light.surfaceRaised, borderRadius: Radius.sm, borderWidth: 2, borderColor: 'transparent' },
    layerOn: { borderColor: Colors.light.primary },
    layerMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, minHeight: 44 },
    layerText: { flex: 1, fontFamily: BrandFonts.medium, fontSize: 13, color: Colors.light.text },
    layerBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  })
);
