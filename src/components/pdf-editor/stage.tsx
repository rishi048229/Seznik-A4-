import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Circle, G, Line, Rect, Svg } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Colors, themedStyles } from '@/constants/theme';
import { boxOf, moveAnnotation, resizeAnnotation, type Annotation, type EditPage } from '@/lib/convert/pdf-edit';
import { dragHandle, handlesOf, keepsShape, markLines, noteBox, paintOrder, type Box, type Handle } from '@/lib/convert/pdf-marks';
import type { PdfTextLine } from '@/lib/convert/pdf-text';

import { MarkShape } from './mark-shape';

/**
 * The page being edited: one finger moves an item (or the page), two fingers zoom, a tap selects. Items are drawn
 * over the page picture in points. The drawing covers only what is on screen, so zooming in never needs a huge picture.
 */

export type Tool = 'select' | 'edit' | 'highlight' | 'underline' | 'strikeout' | 'draw';
export type Preview = { uri: string; width: number; height: number };
export type Size = { w: number; h: number };
/** Zoom (1 = page width) and where the page's top-left corner is on the stage. */
export type View2 = { s: number; x: number; y: number };
export type PageLine = PdfTextLine & { shown: Box };

const EDGE = 12;
const MAX_ZOOM = 5;
const GREEN = '#00B451';

/** Pixels per point, and where the page sits: centred when it is smaller than the stage, never dragged out of sight. */
export function placePage(page: EditPage, size: Size, view: View2) {
  const k = (Math.max(1, size.w - EDGE * 2) / page.width) * view.s;
  const w = page.width * k;
  const h = page.height * k;
  const along = (at: number, content: number, room: number) => (content <= room - EDGE * 2 ? (room - content) / 2 : Math.min(EDGE, Math.max(room - content - EDGE, at)));
  return { k, left: along(view.x, w, size.w), top: along(view.y, h, size.h) };
}

/** Moves the page so the box is on screen (used when the keyboard opens). */
export function bringIntoView(page: EditPage, size: Size, view: View2, box: Box): View2 {
  const { k, left, top } = placePage(page, size, view);
  const y0 = top + box.y * k;
  const y1 = y0 + box.h * k;
  const x0 = left + box.x * k;
  const x1 = x0 + box.w * k;
  const dy = y1 > size.h - 28 ? size.h - 28 - y1 : y0 < 28 ? 28 - y0 : 0;
  const dx = x0 < 16 ? 16 - x0 : x1 > size.w - 16 ? Math.max(16 - x0, size.w - 16 - x1) : 0;
  return { s: view.s, x: left + dx, y: top + dy };
}

/** Screen pixels between an item and its frame, so the handles never cover its letters. */
const GAP = 9;
const grow = (b: Box, by: number): Box => ({ x: b.x - by, y: b.y - by, w: b.w + by * 2, h: b.h + by * 2 });
const outline = (a: Annotation) => (a.type === 'text' && a.bg ? noteBox(a) : boxOf(a));
const away = (b: Box, x: number, y: number) => Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h));

/** The item under the finger, the top one first. */
function itemAt(marks: Annotation[], x: number, y: number, reach: number) {
  return paintOrder(marks)
    .reverse()
    .map((a) => ({ a, d: away(outline(a), x, y) }))
    .filter((m) => m.d <= reach)
    .sort((m, n) => m.d - n.d)[0]?.a;
}

type Doing =
  | { kind: 'idle' }
  | { kind: 'scroll'; left: number; top: number }
  | { kind: 'move'; mark: Annotation }
  | { kind: 'resize'; mark: Annotation; box: Box; handle: Handle; dx: number; dy: number }
  | { kind: 'ink'; points: [number, number][] }
  | { kind: 'mark'; x: number; y: number; to: Box };

/** What the finger is doing now. One editor is open at a time; React state only holds what is drawn. */
const hand = (() => {
  let doing: Doing = { kind: 'idle' };
  let last: Annotation | null = null;
  let zoom = { s: 1, px: 0, py: 0 };
  let tapAt = 0;
  return {
    start(next: Doing) {
      doing = next;
      last = null;
    },
    doing: () => doing,
    show(mark: Annotation) {
      last = mark;
    },
    /** One more point of the stroke. */
    ink(x: number, y: number) {
      if (doing.kind !== 'ink') return [];
      doing = { kind: 'ink', points: [...doing.points, [Math.round(x * 10) / 10, Math.round(y * 10) / 10]] };
      return doing.points;
    },
    /** The dragged area up to here. */
    area(x: number, y: number): Box {
      if (doing.kind !== 'mark') return { x, y, w: 0, h: 0 };
      const to = { x: Math.min(doing.x, x), y: Math.min(doing.y, y), w: Math.abs(x - doing.x), h: Math.abs(y - doing.y) };
      doing = { ...doing, to };
      return to;
    },
    end() {
      const done = { doing, last };
      doing = { kind: 'idle' };
      last = null;
      return done;
    },
    zoomFrom(s: number, px: number, py: number) {
      zoom = { s, px, py };
    },
    zoom: () => zoom,
    /** True for the second of two quick taps. */
    tappedTwice() {
      const now = Date.now();
      const twice = now - tapAt < 320;
      tapAt = twice ? 0 : now;
      return twice;
    },
  };
})();

type Props = {
  page: EditPage;
  preview: Preview | 'error' | undefined;
  marks: Annotation[];
  lines: PageLine[] | undefined;
  openLine: string | null;
  selectedId: string | null;
  tool: Tool;
  color: string;
  penWidth: number;
  size: Size;
  view: View2;
  onSize: (size: Size) => void;
  onView: (view: View2) => void;
  onSelect: (id: string | null) => void;
  onRetype: (id: string) => void;
  onLine: (line: PageLine) => void;
  onTextAt: (x: number, y: number) => void;
  onChange: (mark: Annotation) => void;
  onCreate: (marks: Omit<Extract<Annotation, { type: 'highlight' | 'underline' | 'strikeout' }>, 'id'>[] | Omit<Extract<Annotation, { type: 'ink' }>, 'id'>[]) => void;
};

export function PdfStage(p: Props) {
  const { page, marks, lines, tool, size, view, color, penWidth } = p;
  /** The item while it is dragged, or the stroke being drawn. */
  const [live, setLive] = useState<Annotation | null>(null);
  const [guides, setGuides] = useState({ x: false, y: false });

  const { k, left, top } = placePage(page, size, view);
  const drawing = tool === 'draw' || tool === 'highlight' || tool === 'underline' || tool === 'strikeout';
  const selected = marks.find((m) => m.id === p.selectedId) ?? null;
  const toPt = (x: number, y: number): [number, number] => [(x - left) / k, (y - top) / k];

  function show(mark: Annotation) {
    hand.show(mark);
    setLive(mark);
  }

  function begin(sx: number, sy: number) {
    const [x, y] = toPt(sx, sy);
    if (tool === 'draw') {
      hand.start({ kind: 'ink', points: [[x, y]] });
      return;
    }
    if (drawing) {
      hand.start({ kind: 'mark', x, y, to: { x, y, w: 0, h: 0 } });
      return;
    }
    if (selected) {
      const box = boxOf(selected);
      const real = handlesOf(selected, box);
      const grip = handlesOf(selected, grow(outline(selected), GAP / k))
        .map((h, i) => ({ h: real[i], d: Math.hypot(h.x - x, h.y - y) * k }))
        .sort((a, b) => a.d - b.d)[0];
      // A small item is mostly handles: a finger well inside it moves it.
      const inside = away(outline(selected), x, y) === 0;
      if (grip && grip.d < (inside ? 10 : 26)) {
        hand.start({ kind: 'resize', mark: selected, box, handle: grip.h.id, dx: grip.h.x - x, dy: grip.h.y - y });
        return;
      }
      if (away(outline(selected), x, y) * k < 14) {
        hand.start({ kind: 'move', mark: selected });
        return;
      }
    }
    const hit = itemAt(marks, x, y, 6 / k);
    hand.start(hit ? { kind: 'move', mark: hit } : { kind: 'scroll', left, top });
  }

  function drag(sx: number, sy: number, tx: number, ty: number) {
    const doing = hand.doing();
    const [x, y] = toPt(sx, sy);
    if (doing.kind === 'scroll') p.onView({ s: view.s, x: doing.left + tx, y: doing.top + ty });
    else if (doing.kind === 'move') {
      let dx = tx / k;
      let dy = ty / k;
      const b = boxOf(doing.mark);
      const offX = page.width / 2 - (b.x + dx + b.w / 2);
      const offY = page.height / 2 - (b.y + dy + b.h / 2);
      const midX = Math.abs(offX) * k < 6;
      const midY = Math.abs(offY) * k < 6;
      if (midX) dx += offX;
      if (midY) dy += offY;
      // Some of it always stays on the page.
      dx = Math.max(12 - b.x - b.w, Math.min(page.width - 12 - b.x, dx));
      dy = Math.max(12 - b.y - b.h, Math.min(page.height - 12 - b.y, dy));
      setGuides({ x: midX, y: midY });
      show(moveAnnotation(doing.mark, dx, dy));
    } else if (doing.kind === 'resize') {
      const a = doing.mark;
      const hx = x + doing.dx;
      const hy = y + doing.dy;
      if (a.type === 'line' || a.type === 'arrow') show(doing.handle === 'p1' ? { ...a, x1: hx, y1: hy } : { ...a, x2: hx, y2: hy });
      else show(resizeAnnotation(a, dragHandle(doing.box, doing.handle, hx, hy, keepsShape(a), page)));
    } else if (doing.kind === 'ink') {
      show({ id: 'live', type: 'ink', strokes: [hand.ink(x, y)], color, width: penWidth });
    } else if (doing.kind === 'mark') {
      const area = hand.area(x, y);
      show({ id: 'live', type: 'highlight', color, ...area, h: Math.max(3, area.h) });
    }
  }

  function finish(ok: boolean) {
    const { doing, last } = hand.end();
    setLive(null);
    setGuides({ x: false, y: false });
    if (!ok) return;
    if ((doing.kind === 'move' || doing.kind === 'resize') && last) {
      p.onChange(last);
      p.onSelect(last.id);
    } else if (doing.kind === 'ink') {
      const [x, y] = doing.points[0];
      p.onCreate([{ type: 'ink', strokes: [doing.points.length > 1 ? doing.points : [[x, y], [x + 0.5, y + 0.5]]], color, width: penWidth }]);
    } else if (doing.kind === 'mark' && doing.to.w > 3 && (tool === 'highlight' || tool === 'underline' || tool === 'strikeout')) {
      p.onCreate(markLines(doing.to, (lines ?? []).map((l) => ({ text: l.text, ...l.shown }))).map((b) => ({ type: tool, color, ...b })));
    }
  }

  function tapped(sx: number, sy: number) {
    const [x, y] = toPt(sx, sy);
    const twice = hand.tappedTwice();
    const hit = itemAt(marks, x, y, 10 / k);
    if (hit) {
      if (hit.id === p.selectedId && hit.type === 'text') p.onRetype(hit.id);
      else p.onSelect(hit.id);
      return;
    }
    const near = (lines ?? []).map((line) => ({ line, d: away(line.shown, x, y) * k })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < (tool === 'edit' ? 14 : 4)) {
      p.onLine(near.line);
      return;
    }
    p.onSelect(null);
    if (twice && x > 0 && y > 0 && x < page.width && y < page.height) p.onTextAt(x, y);
  }

  const pan = Gesture.Pan()
    .runOnJS(true)
    .maxPointers(1)
    .minDistance(drawing ? 0 : 5)
    .onBegin((e) => begin(e.x, e.y))
    .onUpdate((e) => drag(e.x, e.y, e.translationX, e.translationY))
    .onFinalize((_e, ok) => finish(ok));
  const tap = Gesture.Tap()
    .runOnJS(true)
    .enabled(!drawing)
    .maxDistance(10)
    .onEnd((e, ok) => {
      if (ok) tapped(e.x, e.y);
    });
  const pinch = Gesture.Pinch()
    .runOnJS(true)
    .onStart((e) => {
      const [px, py] = toPt(e.focalX, e.focalY);
      hand.zoomFrom(view.s, px, py);
    })
    .onUpdate((e) => {
      const from = hand.zoom();
      const s = Math.max(1, Math.min(MAX_ZOOM, from.s * e.scale));
      const next = placePage(page, size, { s, x: 0, y: 0 }).k;
      p.onView({ s, x: e.focalX - from.px * next, y: e.focalY - from.py * next });
    });

  // The page picture is the page before it was turned here, centred on the paper width (see the screen's note).
  const turned = page.rotate % 180 !== 0;
  const flatW = (turned ? page.height : page.width) * k;
  const flatH = (turned ? page.width : page.height) * k;
  const picture = p.preview && p.preview !== 'error' ? p.preview : null;
  const pictureW = picture ? (picture.width * flatH) / picture.height : 0;

  const shown = live && live.id !== 'live' ? marks.map((m) => (m.id === live.id ? live : m)) : marks;
  const active = live && live.id !== 'live' ? live : selected;
  const px = 1 / k;
  const box = active ? grow(outline(active), GAP * px) : null;

  return (
    <GestureDetector gesture={Gesture.Simultaneous(pinch, Gesture.Exclusive(pan, tap))}>
      <View
        collapsable={false}
        style={styles.stage}
        onLayout={(e) => p.onSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        accessibilityLabel="Page. Tap an item or a line to change it. Drag to move. Pinch to zoom.">
        {size.w > 0 ? (
          <>
            <View pointerEvents="none" style={[styles.paper, { left, top, width: page.width * k, height: page.height * k }]}>
              {picture ? (
                <View style={{ position: 'absolute', overflow: 'hidden', width: flatW, height: flatH, left: (page.width * k - flatW) / 2, top: (page.height * k - flatH) / 2, transform: [{ rotate: `${page.rotate}deg` }] }}>
                  <Image source={{ uri: picture.uri }} contentFit="fill" style={{ position: 'absolute', top: 0, left: (flatW - pictureW) / 2, width: pictureW, height: flatH }} />
                </View>
              ) : page.index !== null ? (
                <View style={styles.wait}>
                  <ThemedText type="caption" style={styles.waitText}>
                    {p.preview === 'error' ? 'This page could not be drawn, but you can still add to it.' : 'Drawing the page…'}
                  </ThemedText>
                </View>
              ) : null}
            </View>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Svg width={size.w} height={size.h} viewBox={`${-left / k} ${-top / k} ${size.w / k} ${size.h / k}`}>
                {tool === 'edit' || p.openLine
                  ? lines?.map((l) => {
                      const on = l.id === p.openLine;
                      return (tool === 'edit' && !p.selectedId && !p.openLine) || on ? <Rect key={l.id} x={l.shown.x - 1.5} y={l.shown.y - 1} width={l.shown.w + 3} height={l.shown.h + 2} fill={GREEN} fillOpacity={on ? 0.18 : 0.05} stroke={GREEN} strokeOpacity={on ? 1 : 0.5} strokeWidth={(on ? 2 : 1) * px} /> : null;
                    })
                  : null}
                {paintOrder(shown).map((a) => (
                  <MarkShape key={a.id} mark={a} />
                ))}
                {live?.id === 'live' ? <MarkShape mark={live} /> : null}
                {guides.x ? <Line x1={page.width / 2} x2={page.width / 2} y1={0} y2={page.height} stroke={GREEN} strokeWidth={px} /> : null}
                {guides.y ? <Line x1={0} x2={page.width} y1={page.height / 2} y2={page.height / 2} stroke={GREEN} strokeWidth={px} /> : null}
                {active && box ? (
                  <G>
                    {active.type === 'line' || active.type === 'arrow' ? null : <Rect x={box.x} y={box.y} width={box.w} height={box.h} fill="none" stroke={GREEN} strokeWidth={1.6 * px} />}
                    {handlesOf(active, box).map((h) => (
                      <Circle key={h.id} cx={h.x} cy={h.y} r={6.5 * px} fill="#ffffff" stroke={GREEN} strokeWidth={2 * px} />
                    ))}
                  </G>
                ) : null}
              </Svg>
            </View>
          </>
        ) : null}
      </View>
    </GestureDetector>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    stage: { flex: 1, overflow: 'hidden', backgroundColor: Colors.light.background },
    paper: { position: 'absolute', backgroundColor: '#ffffff', overflow: 'hidden' },
    wait: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 24 },
    waitText: { color: '#555555', textAlign: 'center' },
  }),
);
