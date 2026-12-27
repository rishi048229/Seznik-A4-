import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView as RNScrollView, StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import { QR_LEVELS, QUIET_OPTIONS, codeIssue, switchKind, symbologyOf } from '@/lib/canvas/code';
import { PALETTE } from '@/lib/canvas/factory';
import { FONTS } from '@/lib/canvas/fonts';
import type { AlignTo, Order } from '@/lib/canvas/ops';
import type { El, FontKey, ImageMode } from '@/lib/canvas/types';
import { SYMBOLOGIES, sampleValue, type Symbology } from '@/lib/printables/barcodes';

import { SvgColourPanel, SvgCropPanel, SvgLookPanel, SvgSizePanel, SvgTilePanel } from './svg-panel';
import { Segmented, StepSlider, Swatches, Text, ToolButton, type IconName } from './ui';

export type InspectorActions = {
  patch: (patch: Partial<El>, key?: string) => void;
  onEditText: () => void;
  onEditCode: () => void;
  onReplaceImage: () => void;
  onOrder: (order: Order) => void;
  onAlign: (to: AlignTo) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onToggleLock: () => void;
  onDone: () => void;
  /** Lays copies of the element out on its page (count 0 = as many as fit). */
  onTile?: (count: number, gap: number) => void;
};

export type PanelKey = 'font' | 'size' | 'color' | 'align' | 'opacity' | 'arrange' | 'fill' | 'stroke' | 'photo' | 'width' | 'code' | 'codeStyle' | 'svgSize' | 'svgColor' | 'svgLook' | 'svgCrop' | 'svgTile' | '';

function rnFont(key: FontKey) {
  if (key === 'switzer') return BrandFonts.bold;
  if (key === 'roboto') return 'sans-serif';
  if (key === 'condensed') return 'sans-serif-condensed';
  return key === 'serif' ? 'serif' : key === 'mono' ? 'monospace' : 'casual';
}

export function Inspector({ el, actions, ask }: { el: El; actions: InspectorActions; ask?: { n: number; id: string; key: PanelKey } }) {
  const [panel, setPanel] = useState<PanelKey>('');
  const [seenAsk, setSeenAsk] = useState(-1);
  if (ask && ask.n !== seenAsk && ask.id === el.id) {
    // A double tap on the element opens its main panel.
    setSeenAsk(ask.n);
    setPanel(ask.key);
  }
  const open = (key: PanelKey) => setPanel((current) => (current === key ? '' : key));
  const chip = (key: PanelKey, icon: IconName, label: string) => <ToolButton key={key} icon={icon} label={label} active={panel === key} onPress={() => open(key)} />;
  const { patch } = actions;

  const own: ReactNode[] = [];
  let body: ReactNode = null;

  if (el.type === 'text') {
    own.push(<ToolButton key="edit" icon="create" label="Edit" onPress={actions.onEditText} />, chip('font', 'text', 'Font'), chip('size', 'resize', 'Size'), chip('color', 'color-palette', 'Colour'), chip('align', 'reorder-three', 'Align'));
    if (panel === 'font') {
      body = (
        <View style={styles.stack}>
          <RNScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fontRow}>
            {FONTS.map((font) => (
              <Pressable key={font.key} accessibilityLabel={`${font.label} font`} onPress={() => patch({ font: font.key })} style={[styles.fontTile, el.font === font.key && styles.fontOn]}>
                <Text style={[styles.fontSample, { fontFamily: rnFont(font.key) }]}>Aa अ</Text>
                <Text style={styles.fontName}>{font.label}</Text>
              </Pressable>
            ))}
          </RNScrollView>
          <View style={styles.inline}>
            <ToolButton icon="text" label="Bold" active={el.bold} onPress={() => patch({ bold: !el.bold })} />
            <ToolButton icon="text-outline" label="Italic" active={el.italic} onPress={() => patch({ italic: !el.italic })} />
            <ToolButton icon="contrast" label="Shadow" active={el.shadow} onPress={() => patch({ shadow: !el.shadow })} />
          </View>
        </View>
      );
    } else if (panel === 'size') {
      body = (
        <View>
          <StepSlider label="Size" value={el.size} min={5} max={160} step={1} onChange={(size) => patch({ size }, 'size')} format={(v) => `${Math.round(v)} pt`} />
          <StepSlider label="Line gap" value={el.lineHeight} min={0.8} max={2.4} step={0.05} onChange={(lineHeight) => patch({ lineHeight }, 'lh')} format={(v) => v.toFixed(2)} />
          <StepSlider label="Letters" value={el.letterSpacing} min={-0.05} max={0.5} step={0.01} onChange={(letterSpacing) => patch({ letterSpacing }, 'ls')} format={(v) => v.toFixed(2)} />
        </View>
      );
    } else if (panel === 'color') {
      body = <Swatches value={el.color} onPick={(color) => patch({ color })} />;
    } else if (panel === 'align') {
      body = (
        <Segmented
          value={el.align}
          options={[
            { key: 'left', label: 'Left', icon: 'reorder-three' },
            { key: 'center', label: 'Centre', icon: 'menu' },
            { key: 'right', label: 'Right', icon: 'reorder-two' },
          ]}
          onChange={(align) => patch({ align })}
        />
      );
    }
  } else if (el.type === 'shape') {
    const line = el.kind === 'line';
    if (!line) own.push(chip('fill', 'color-fill', 'Fill'));
    own.push(chip('stroke', 'brush', line ? 'Line' : 'Outline'));
    if (panel === 'fill') body = <Swatches value={el.fill} onPick={(fill) => patch({ fill })} none />;
    else if (panel === 'stroke') {
      body = (
        <View>
          <Swatches value={el.stroke} onPick={(stroke) => patch({ stroke })} none={!line} />
          <StepSlider label="Thickness" value={el.strokeW} min={0.2} max={8} step={0.1} onChange={(strokeW) => patch({ strokeW }, 'sw')} format={(v) => `${v.toFixed(1)} mm`} />
          {el.kind === 'round' ? <StepSlider label="Corners" value={el.radius} min={0} max={30} step={0.5} onChange={(radius) => patch({ radius }, 'r')} format={(v) => `${v} mm`} /> : null}
          <View style={styles.inline}>
            <ToolButton icon="ellipsis-horizontal" label="Dashed" active={el.dash} onPress={() => patch({ dash: !el.dash })} />
          </View>
        </View>
      );
    }
  } else if (el.type === 'image') {
    own.push(<ToolButton key="replace" icon="swap-horizontal" label="Replace" onPress={actions.onReplaceImage} />, chip('photo', 'options', 'Adjust'));
    if (panel === 'photo') {
      body = (
        <View>
          <RNScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Segmented<ImageMode>
              value={el.mode}
              options={[
                { key: 'color', label: 'Colour' },
                { key: 'gray', label: 'Grey' },
                { key: 'bw', label: 'Black & white' },
              ]}
              onChange={(mode) => patch({ mode })}
            />
          </RNScrollView>
          {el.mode === 'bw' ? <StepSlider label="Cut-off" value={el.threshold} min={0.1} max={0.9} step={0.01} onChange={(threshold) => patch({ threshold }, 'th')} format={(v) => `${Math.round(v * 100)}%`} /> : null}
          <StepSlider label="Brightness" value={el.brightness} min={-0.5} max={0.5} step={0.01} onChange={(brightness) => patch({ brightness }, 'br')} format={(v) => `${Math.round(v * 100)}`} />
          <StepSlider label="Contrast" value={el.contrast} min={0.5} max={2.2} step={0.02} onChange={(contrast) => patch({ contrast }, 'ct')} format={(v) => v.toFixed(2)} />
          <View style={styles.inline}>
            <ToolButton icon="crop" label={el.fit === 'cover' ? 'Fill box' : 'Fit inside'} onPress={() => patch({ fit: el.fit === 'cover' ? 'contain' : 'cover' })} />
          </View>
        </View>
      );
    }
  } else if (el.type === 'code') {
    own.push(
      <ToolButton key="value" icon="create" label="Edit" onPress={actions.onEditCode} />,
      chip('code', el.kind === 'qr' ? 'qr-code' : 'barcode', 'Type'),
      chip('codeStyle', 'color-palette', 'Style')
    );
    if (panel === 'code') {
      body = (
        <View style={styles.stack}>
          <Segmented
            value={el.kind}
            options={[
              { key: 'qr', label: 'QR code', icon: 'qr-code' },
              { key: 'barcode', label: 'Barcode', icon: 'barcode' },
            ]}
            onChange={(kind) => patch(switchKind(el, kind))}
          />
          {el.kind === 'barcode' ? (
            <RNScrollView horizontal showsHorizontalScrollIndicator={false}>
              <Segmented<Symbology>
                value={symbologyOf(el)}
                options={SYMBOLOGIES.map((s) => ({ key: s.key, label: s.label }))}
                onChange={(symbology) => patch({ symbology, value: sampleValue(symbology) })}
              />
            </RNScrollView>
          ) : (
            <RNScrollView horizontal showsHorizontalScrollIndicator={false}>
              <Segmented
                value={el.ec ?? 'M'}
                options={QR_LEVELS.map((l) => ({ key: l.key, label: l.label }))}
                onChange={(ec) => patch({ ec })}
              />
            </RNScrollView>
          )}
        </View>
      );
    } else if (panel === 'codeStyle') {
      body = (
        <View style={styles.stack}>
          <Swatches value={el.color} onPick={(color) => patch({ color })} colors={PALETTE.slice(0, 12)} />
          <Segmented
            value={String(el.quiet ?? 1)}
            options={QUIET_OPTIONS.map((q) => ({ key: String(q.key), label: q.key === 0 ? 'No margin' : `${q.label} margin` }))}
            onChange={(key) => patch({ quiet: Number(key) as 0 | 1 | 2 })}
          />
          {el.kind === 'barcode' ? (
            <View style={styles.inline}>
              <ToolButton icon="text" label={el.showText === false ? 'Numbers off' : 'Numbers on'} active={el.showText !== false} onPress={() => patch({ showText: el.showText === false })} />
            </View>
          ) : null}
        </View>
      );
    } else {
      const issue = codeIssue(el);
      if (issue) {
        body = (
          <View style={styles.hint}>
            <ThemedText type="caption" style={{ color: Colors.light.danger }}>
              {issue}
            </ThemedText>
          </View>
        );
      }
    }
  } else if (el.type === 'svg') {
    own.push(chip('svgSize', 'resize', 'Size'), chip('svgColor', 'color-palette', 'Colour'), chip('svgLook', 'print', 'Print look'), chip('svgCrop', 'crop', 'Crop'));
    if (actions.onTile) own.push(chip('svgTile', 'grid', 'Tile'));
    if (panel === 'svgSize') body = <SvgSizePanel el={el} patch={patch} />;
    else if (panel === 'svgColor') body = <SvgColourPanel el={el} patch={patch} />;
    else if (panel === 'svgLook') body = <SvgLookPanel el={el} patch={patch} />;
    else if (panel === 'svgCrop') body = <SvgCropPanel el={el} patch={patch} />;
    else if (panel === 'svgTile' && actions.onTile) body = <SvgTilePanel onTile={actions.onTile} />;
  } else if (el.type === 'draw') {
    own.push(chip('color', 'color-palette', 'Colour'), chip('width', 'brush', 'Width'));
    if (panel === 'color') body = <Swatches value={el.color} onPick={(color) => patch({ color })} colors={PALETTE.slice(0, 12)} />;
    else if (panel === 'width') body = <StepSlider label="Width" value={el.width} min={0.3} max={6} step={0.1} onChange={(width) => patch({ width }, 'dw')} format={(v) => `${v.toFixed(1)} mm`} />;
  }

  // Locked: nothing can change it from here except unlocking (the hint says so).
  const lock = !!el.locked;
  if (lock) {
    own.length = 0;
    body = null;
  } else if (panel === 'opacity') {
    body = <StepSlider label="Opacity" value={el.opacity} min={0.1} max={1} step={0.05} onChange={(opacity) => patch({ opacity }, 'op')} format={(v) => `${Math.round(v * 100)}%`} />;
  } else if (panel === 'arrange') {
    body = (
      <View style={styles.stack}>
        <View style={styles.inline}>
          <ToolButton icon="arrow-up-circle" label="Front" onPress={() => actions.onOrder('front')} />
          <ToolButton icon="chevron-up-circle" label="Forward" onPress={() => actions.onOrder('forward')} />
          <ToolButton icon="chevron-down-circle" label="Backward" onPress={() => actions.onOrder('backward')} />
          <ToolButton icon="arrow-down-circle" label="Back" onPress={() => actions.onOrder('back')} />
        </View>
        <View style={styles.inline}>
          <ToolButton icon="arrow-back" label="Left" onPress={() => actions.onAlign('left')} />
          <ToolButton icon="remove" label="Centre" onPress={() => actions.onAlign('center')} />
          <ToolButton icon="arrow-forward" label="Right" onPress={() => actions.onAlign('right')} />
          <ToolButton icon="arrow-up" label="Top" onPress={() => actions.onAlign('top')} />
          <ToolButton icon="ellipsis-horizontal" label="Middle" onPress={() => actions.onAlign('middle')} />
          <ToolButton icon="arrow-down" label="Bottom" onPress={() => actions.onAlign('bottom')} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <RNScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {own}
        {lock ? null : chip('opacity', 'water', 'Fade')}
        {lock ? null : chip('arrange', 'layers', 'Arrange')}
        <ToolButton icon="copy" label="Copy" onPress={actions.onDuplicate} />
        <ToolButton icon={el.locked ? 'lock-closed' : 'lock-open'} label={el.locked ? 'Unlock' : 'Lock'} active={!!el.locked} onPress={actions.onToggleLock} />
        <ToolButton icon="trash" label="Delete" danger disabled={lock} onPress={actions.onDelete} />
        <ToolButton icon="checkmark-circle" label="Done" onPress={actions.onDone} />
      </RNScrollView>
      {/* With no panel open only a one-line hint shows, so the page gets the room back. */}
      {body ? (
        <View style={[styles.body, el.type === 'svg' ? styles.bodyTall : null]}>
          <ScrollView contentContainerStyle={styles.panel}>{body}</ScrollView>
        </View>
      ) : (
        <View style={styles.hint}>
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
            {el.locked ? 'Locked: unlock it to move or change it.' : 'Drag to move · corners resize, the top knob turns · two fingers move and zoom the page.'}
          </ThemedText>
        </View>
      )}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { backgroundColor: Colors.light.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border },
    chips: { paddingHorizontal: Spacing.two, paddingVertical: 4, gap: 2, alignItems: 'center' },
    body: { height: 132 },
    bodyTall: { height: 200 },
    panel: { padding: Spacing.three, gap: Spacing.two },
    stack: { gap: Spacing.two },
    inline: { flexDirection: 'row', gap: 6, alignItems: 'center', flexWrap: 'wrap' },
    hint: { justifyContent: 'center', paddingHorizontal: Spacing.four, paddingVertical: Spacing.two },
    fontRow: { gap: 8, paddingVertical: 2 },
    fontTile: { width: 86, paddingVertical: 8, borderRadius: Radius.sm, backgroundColor: Colors.light.surfaceRaised, alignItems: 'center', gap: 2, borderWidth: 2, borderColor: 'transparent' },
    fontOn: { borderColor: Colors.light.primary },
    fontSample: { fontSize: 20, color: Colors.light.text },
    fontName: { fontFamily: BrandFonts.medium, fontSize: 11, color: Colors.light.textSecondary },
  })
);
