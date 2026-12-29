import { Canvas, Picture, createPicture, type SkImage } from '@shopify/react-native-skia';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Keyboard, ScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { vision } from 'thermal-printer';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { StepSlider, Swatches, ToolButton, TypeBar } from '@/components/canvas/ui';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { attempt } from '@/lib/attempt';
import { canRedo, canUndo, commit, makeHistory, redo, undo, type History } from '@/lib/canvas/history';
import { confirm, showError, withLoading } from '@/lib/dialog';
import { drawPhoto, openPhoto, savePhoto, textSize, type Photo } from '@/lib/photo-draw';
import {
  FULL,
  INKS,
  LOOKS,
  MAX_TILT,
  NO_EDIT,
  RATIOS,
  cropPx,
  cropTo,
  dragCrop,
  editedName,
  flip,
  frameOf,
  isEdited,
  nearPen,
  turnRight,
  type Grip,
  type PhotoEdit,
  type PhotoMark,
  type Rect,
  type Size,
} from '@/lib/photo-edit';
import { getPreview, setEditedPhoto } from '@/lib/preview-session';

type Tab = 'crop' | 'adjust' | 'look' | 'text' | 'draw';
const TABS: { id: Tab; label: string; icon: AppIconName }[] = [
  { id: 'crop', label: 'Crop & turn', icon: 'crop' },
  { id: 'adjust', label: 'Adjust', icon: 'options' },
  { id: 'look', label: 'Look', icon: 'color-wand' },
  { id: 'text', label: 'Text', icon: 'text' },
  { id: 'draw', label: 'Draw', icon: 'brush' },
];
const EDGE = 20;
const GREEN = '#00B451';
const percent = (v: number) => `${Math.round(v * 100)}`;
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

type Doing = { kind: 'idle' } | { kind: 'crop'; from: Rect; grip: Grip } | { kind: 'text'; mark: Extract<PhotoMark, { kind: 'text' }> } | { kind: 'pen'; points: number[] } | { kind: 'rub' };
/** What the finger is doing. One editor is open at a time; React state only holds what is drawn. */
const hand = (() => {
  let doing: Doing = { kind: 'idle' };
  let last: PhotoEdit | null = null;
  return {
    start(next: Doing) {
      doing = next;
      last = null;
    },
    doing: () => doing,
    show(next: PhotoEdit) {
      last = next;
    },
    last: () => last,
    ink(x: number, y: number) {
      if (doing.kind === 'pen') doing = { kind: 'pen', points: [...doing.points, x, y] };
      return doing.kind === 'pen' ? doing.points : [];
    },
    end() {
      const done = last;
      doing = { kind: 'idle' };
      last = null;
      return done;
    },
  };
})();

/** Edit a photo before it prints: crop, turn, light, looks, words and pen. The untouched picture is always kept. */
export default function PhotoEditScreen() {
  const insets = useSafeAreaInsets();
  const [payload] = useState(getPreview);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [cut, setCut] = useState<SkImage | null>(null);
  const [hist, setHist] = useState<History<PhotoEdit>>(() => makeHistory(payload?.edited?.edit ?? NO_EDIT));
  /** The edit while a finger is moving; kept as one step when it lifts. */
  const [live, setLive] = useState<PhotoEdit | null>(null);
  const [tab, setTab] = useState<Tab>('crop');
  const [ratio, setRatio] = useState(0);
  const [size, setSize] = useState<Size>({ w: 0, h: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [ink, setInk] = useState(INKS[0]);
  const [pen, setPen] = useState(8);
  const [rubbing, setRubbing] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [keyboard, setKeyboard] = useState(0);

  const from = payload?.edited?.from ?? payload?.uri;
  const fromType = payload?.edited ? payload.edited.mimeType : payload?.mimeType;
  const edit = live ?? hist.present;
  const source: Size = photo ?? { w: 1, h: 1 };
  const frame = frameOf(source, edit.turn);
  const changed = canUndo(hist);
  const selected = edit.marks.find((m) => m.id === selectedId && m.kind === 'text') as Extract<PhotoMark, { kind: 'text' }> | undefined;

  useEffect(() => {
    if (!from) return;
    let here = true;
    void attempt(async () => {
      const opened = await openPhoto(from, fromType);
      const image = payload?.edited?.edit.cut ? await cutOut(from) : null;
      return { opened, image };
    }).then((r) => {
      if (!here) return;
      if (r.ok) {
        setCut(r.value.image);
        setPhoto(r.value.opened);
        return;
      }
      showError('Could not open the photo', r.error, 'Try another photo.');
      router.back();
    });
    return () => {
      here = false;
    };
  }, [from, fromType, payload]);

  useEffect(() => {
    // The window does not resize for the keyboard (edge to edge): the page is lifted by its height.
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboard(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      void leave(changed);
      return true;
    });
    return () => back.remove();
  }, [changed]);

  /** One change = one undo step; the same `key` in a row (a slider, typing) stays one step. */
  const change = (make: (e: PhotoEdit) => PhotoEdit, key = '') => setHist((h) => commit(h, make(h.present), key));
  const set = (values: Partial<PhotoEdit>, key = '') => change((e) => ({ ...e, ...values }), key);
  const setMark = (id: string, values: Partial<Extract<PhotoMark, { kind: 'text' }>>, key = '') =>
    change((e) => ({ ...e, marks: e.marks.map((m) => (m.id === id && m.kind === 'text' ? { ...m, ...values } : m)) }), key);

  /** Ends typing; words left empty are taken away. */
  function settle() {
    if (selected && !selected.text.trim()) change((e) => ({ ...e, marks: e.marks.filter((m) => m.id !== selected.id) }), `type:${selected.id}`);
    setTyping(false);
    Keyboard.dismiss();
  }

  function pickTab(next: Tab) {
    settle();
    setSelectedId(null);
    setRubbing(false);
    setTab(next);
  }

  function step(to: History<PhotoEdit>) {
    setTyping(false);
    setSelectedId(null);
    setHist(to);
  }

  function addText() {
    settle();
    const c = cropPx(edit, source);
    const id = newId();
    const mark: PhotoMark = { kind: 'text', id, text: '', size: Math.round(Math.min(c.w, c.h) / 11), color: ink, bold: true, x: c.x + c.w * 0.12, y: c.y + c.h * 0.42 };
    change((e) => ({ ...e, marks: [...e.marks, mark] }), `type:${id}`);
    setSelectedId(id);
    setTyping(true);
  }

  async function toggleCut() {
    if (!photo || !from) return;
    if (edit.cut) return set({ cut: false });
    if (!cut) {
      const r = await attempt(() => withLoading('Removing the background…', () => cutOut(from)));
      if (!r.ok) return showError('Could not remove the background', r.error, 'Try a photo with one clear person or object.');
      setCut(r.value);
    }
    set({ cut: true });
  }

  async function done() {
    if (!photo || !from) return;
    settle();
    const final = { ...edit, marks: edit.marks.filter((m) => m.kind === 'pen' || m.text.trim()) };
    if (!isEdited(final)) {
      setEditedPhoto(from, from, null);
      router.back();
      return;
    }
    const r = await attempt(() => withLoading('Saving the photo…', async () => savePhoto(final.cut && cut ? cut : photo.image, photo, final, editedName(payload?.title ?? 'Photo'))));
    if (!r.ok) return showError('Could not save the photo', r.error, 'Try again.');
    setEditedPhoto(r.value, from, final);
    router.back();
  }

  /* ---------------------------------------------------------------- the picture and the finger on it */

  // Cropping shows the whole picture; everything else shows what will print.
  const seen: Rect = tab === 'crop' ? { x: 0, y: 0, w: frame.w, h: frame.h } : cropPx(edit, source);
  const k = Math.min((size.w - EDGE * 2) / seen.w, (size.h - EDGE * 2) / seen.h);
  const left = (size.w - seen.w * k) / 2;
  const top = (size.h - seen.h * k) / 2;
  const toFrame = (x: number, y: number): [number, number] => [(x - left) / k + seen.x, (y - top) / k + seen.y];
  const box: Rect = { x: left + edit.crop.x * seen.w * k, y: top + edit.crop.y * seen.h * k, w: edit.crop.w * seen.w * k, h: edit.crop.h * seen.h * k };

  function textAt(x: number, y: number) {
    const reach = 14 / k;
    return [...edit.marks].reverse().find((m): m is Extract<PhotoMark, { kind: 'text' }> => {
      if (m.kind !== 'text') return false;
      const s = textSize(m);
      return x > m.x - reach && y > m.y - reach && x < m.x + s.w + reach && y < m.y + s.h + reach;
    });
  }

  function show(next: PhotoEdit) {
    hand.show(next);
    setLive(next);
  }

  function rub(x: number, y: number) {
    const now = hand.last() ?? edit;
    const marks = now.marks.filter((m) => m.kind !== 'pen' || nearPen(m, x, y) > 14 / k);
    if (marks.length !== now.marks.length) show({ ...now, marks });
  }

  function begin(sx: number, sy: number) {
    const [x, y] = toFrame(sx, sy);
    if (tab === 'crop') {
      const grip = gripAt(box, sx, sy);
      hand.start(grip ? { kind: 'crop', from: edit.crop, grip } : { kind: 'idle' });
    } else if (tab === 'draw') {
      hand.start(rubbing ? { kind: 'rub' } : { kind: 'pen', points: [x, y] });
      if (rubbing) rub(x, y);
    } else if (tab === 'text') {
      const mark = textAt(x, y);
      hand.start(mark ? { kind: 'text', mark } : { kind: 'idle' });
    } else hand.start({ kind: 'idle' });
  }

  function drag(sx: number, sy: number, tx: number, ty: number) {
    const doing = hand.doing();
    const [x, y] = toFrame(sx, sy);
    if (doing.kind === 'crop') show({ ...edit, crop: dragCrop(doing.from, doing.grip, tx / (seen.w * k), ty / (seen.h * k), frame, ratio) });
    else if (doing.kind === 'pen') show({ ...hist.present, marks: [...hist.present.marks, { kind: 'pen', id: 'live', points: hand.ink(x, y), width: pen / k, color: ink }] });
    else if (doing.kind === 'rub') rub(x, y);
    else if (doing.kind === 'text') show({ ...hist.present, marks: hist.present.marks.map((m) => (m.id === doing.mark.id ? { ...doing.mark, x: doing.mark.x + tx / k, y: doing.mark.y + ty / k } : m)) });
  }

  function finish(ok: boolean) {
    const doing = hand.doing();
    const last = hand.end();
    setLive(null);
    if (!ok || !last) return;
    if (doing.kind === 'text') setSelectedId(doing.mark.id);
    const id = newId();
    change(() => ({ ...last, marks: last.marks.map((m) => (m.id === 'live' ? { ...m, id } : m)) }));
  }

  function tapped(sx: number, sy: number) {
    const [x, y] = toFrame(sx, sy);
    const mark = textAt(x, y);
    if (mark && mark.id === selectedId) return setTyping(true);
    settle();
    setSelectedId(mark?.id ?? null);
  }

  const pan = Gesture.Pan()
    .runOnJS(true)
    .maxPointers(1)
    .minDistance(tab === 'draw' ? 0 : 3)
    .enabled(photo !== null && (tab === 'crop' || tab === 'draw' || tab === 'text'))
    .onBegin((e) => begin(e.x, e.y))
    .onUpdate((e) => drag(e.x, e.y, e.translationX, e.translationY))
    .onFinalize((_e, ok) => finish(ok));
  const tap = Gesture.Tap()
    .runOnJS(true)
    .enabled(photo !== null && tab === 'text')
    .onEnd((e, ok) => {
      if (ok) tapped(e.x, e.y);
    });

  const drawn: PhotoEdit = comparing ? { ...NO_EDIT, turn: edit.turn, flipX: edit.flipX, flipY: edit.flipY, tilt: edit.tilt, crop: edit.crop } : edit;
  const image = drawn.cut && cut ? cut : photo?.image;
  const picture =
    image && size.w > 0
      ? createPicture((canvas) => {
          canvas.translate(left, top);
          canvas.scale(k, k);
          canvas.clipRect({ x: 0, y: 0, width: seen.w, height: seen.h }, 1, true);
          canvas.translate(-seen.x, -seen.y);
          drawPhoto(canvas, image, source, drawn);
        })
      : null;
  const words = selected && !comparing ? textSize(selected) : null;

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: keyboard + insets.bottom }]}>
      <View style={styles.top}>
        <Round icon="close" label="Close without saving" onPress={() => void leave(changed)} />
        <ThemedText type="subheading" numberOfLines={1} style={styles.grow} accessibilityRole="header">
          Edit photo
        </ThemedText>
        <Round icon="arrow-undo" label="Undo" disabled={!canUndo(hist)} onPress={() => step(undo(hist))} />
        <Round icon="arrow-redo" label="Redo" disabled={!canRedo(hist)} onPress={() => step(redo(hist))} />
        <AnimatedPressable accessibilityRole="button" disabled={!photo} onPress={() => void done()} style={[styles.done, !photo && styles.dim]}>
          <ThemedText type="smallBold" style={styles.doneText}>
            Done
          </ThemedText>
        </AnimatedPressable>
      </View>

      <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
        <View collapsable={false} style={styles.stage} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} accessibilityLabel="The photo">
          {picture ? (
            <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
              <Picture picture={picture} />
            </Canvas>
          ) : (
            <View style={styles.wait}>
              <ActivityIndicator color={Colors.light.primaryInk} />
            </View>
          )}
          {photo && tab === 'crop' ? <CropFrame box={box} area={{ x: left, y: top, w: seen.w * k, h: seen.h * k }} /> : null}
          {selected && words ? (
            <View
              pointerEvents="none"
              style={[styles.picked, { left: left + (selected.x - seen.x) * k - 6, top: top + (selected.y - seen.y) * k - 4, width: words.w * k + 12, height: words.h * k + 8 }]}
            />
          ) : null}
        </View>
      </GestureDetector>

      {typing && selected ? (
        <TypeBar value={selected.text} onText={(text) => setMark(selected.id, { text }, `type:${selected.id}`)} onDone={settle} />
      ) : (
        <>
          <View style={styles.panel}>
            {tab === 'crop' ? (
              <>
                <Row>
                  <ToolButton icon="refresh" label="Turn" onPress={() => change((e) => turnRight(e, source))} />
                  <ToolButton icon="flipH" label="Mirror" onPress={() => change((e) => flip(e, source, 'x'))} />
                  <ToolButton icon="swap-vertical" label="Flip" onPress={() => change((e) => flip(e, source, 'y'))} />
                  {RATIOS.map((r) => (
                    <Pill
                      key={r.label}
                      label={r.label}
                      on={ratio === r.ratio}
                      onPress={() => {
                        setRatio(r.ratio);
                        if (r.ratio !== 0) set({ crop: cropTo(r.ratio, frame) });
                      }}
                    />
                  ))}
                </Row>
                <StepSlider label="Straighten" value={edit.tilt} min={-MAX_TILT} max={MAX_TILT} step={0.5} onChange={(tilt) => set({ tilt }, 'tilt')} format={(v) => `${v}°`} />
              </>
            ) : tab === 'adjust' ? (
              <>
                <StepSlider label="Brightness" value={edit.brightness} min={-1} max={1} step={0.02} onChange={(brightness) => set({ brightness }, 'brightness')} format={percent} />
                <StepSlider label="Contrast" value={edit.contrast} min={-1} max={1} step={0.02} onChange={(contrast) => set({ contrast }, 'contrast')} format={percent} />
                <StepSlider label="Whiter paper" value={edit.whiten} min={0} max={1} step={0.02} onChange={(whiten) => set({ whiten }, 'whiten')} format={percent} />
                <StepSlider label="Sharpness" value={edit.sharpen} min={0} max={1} step={0.02} onChange={(sharpen) => set({ sharpen }, 'sharpen')} format={percent} />
              </>
            ) : tab === 'look' ? (
              <>
                <Row>
                  {LOOKS.map((l) => (
                    <Pill key={l.value} label={l.label} on={edit.look === l.value} onPress={() => set({ look: l.value })} />
                  ))}
                </Row>
                {vision.isAvailable() ? <Pill label={edit.cut ? 'Background removed' : 'Remove background'} icon="cut" on={!!edit.cut} onPress={() => void toggleCut()} /> : null}
                <ThemedText type="caption" themeColor="textSecondary">
                  {edit.look === 'document' ? 'Grey paper turns white and the writing dark. Good for photos of pages.' : edit.look === 'bw' ? 'Only black and white. Move Brightness in Adjust to change how much is black.' : 'The printer prints in black. Colours become greys on paper.'}
                </ThemedText>
              </>
            ) : tab === 'text' ? (
              <>
                <Row>
                  <Pill label="Add text" icon="add" onPress={addText} />
                  {selected ? (
                    <>
                      <Pill label="Change words" icon="create" onPress={() => setTyping(true)} />
                      <Pill label="Bold" on={selected.bold} onPress={() => setMark(selected.id, { bold: !selected.bold })} />
                      <Pill
                        label="Delete"
                        icon="trash"
                        onPress={() => {
                          change((e) => ({ ...e, marks: e.marks.filter((m) => m.id !== selected.id) }));
                          setSelectedId(null);
                        }}
                      />
                    </>
                  ) : null}
                </Row>
                {selected ? (
                  <>
                    <StepSlider label="Size" value={selected.size} min={Math.round(frame.w / 80)} max={Math.round(frame.w / 4)} onChange={(size) => setMark(selected.id, { size }, `size:${selected.id}`)} format={(v) => `${Math.round((v / frame.w) * 400)}`} />
                    <Swatches
                      value={selected.color}
                      colors={INKS}
                      onPick={(color) => {
                        setInk(color);
                        setMark(selected.id, { color });
                      }}
                    />
                  </>
                ) : (
                  <ThemedText type="caption" themeColor="textSecondary">
                    Tap words on the photo to change them. Drag to move them.
                  </ThemedText>
                )}
              </>
            ) : (
              <>
                <Row>
                  <Pill label="Pen" icon="pencil" on={!rubbing} onPress={() => setRubbing(false)} />
                  <Pill label="Rub out" icon="eraser" on={rubbing} onPress={() => setRubbing(true)} />
                  {edit.marks.some((m) => m.kind === 'pen') ? <Pill label="Clear drawing" icon="trash" onPress={() => change((e) => ({ ...e, marks: e.marks.filter((m) => m.kind !== 'pen') }))} /> : null}
                </Row>
                {rubbing ? (
                  <ThemedText type="caption" themeColor="textSecondary">
                    Drag over a pen line to take it away. To cover something in the photo, draw over it in white.
                  </ThemedText>
                ) : (
                  <>
                    <StepSlider label="Pen size" value={pen} min={2} max={48} onChange={setPen} />
                    <Swatches value={ink} colors={INKS} onPick={setInk} />
                  </>
                )}
              </>
            )}
            <View style={styles.foot}>
              <AnimatedPressable accessibilityLabel="Hold to see the photo before your changes" onPressIn={() => setComparing(true)} onPressOut={() => setComparing(false)} onPress={() => undefined} style={styles.link}>
                <AppIcon name="eye" size={18} color={Colors.light.text} />
                <ThemedText type="smallBold">Hold to compare</ThemedText>
              </AnimatedPressable>
              <AnimatedPressable
                disabled={!isEdited(edit)}
                onPress={() => {
                  setRatio(0);
                  setSelectedId(null);
                  set({ ...NO_EDIT, cut: undefined, crop: FULL });
                }}
                style={[styles.link, !isEdited(edit) && styles.dim]}>
                <ThemedText type="smallBold">Reset all</ThemedText>
              </AnimatedPressable>
            </View>
          </View>
          <View style={styles.tabs} accessibilityRole="tablist">
            {TABS.map((t) => (
              <AnimatedPressable key={t.id} accessibilityRole="tab" accessibilityState={{ selected: tab === t.id }} onPress={() => pickTab(t.id)} style={styles.tab}>
                <AppIcon name={t.icon} size={22} color={tab === t.id ? Colors.light.primaryInk : Colors.light.text} />
                <ThemedText type="caption" numberOfLines={1} style={tab === t.id ? styles.tabOn : undefined}>
                  {t.label}
                </ThemedText>
              </AnimatedPressable>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

/** The original file: the remover turns camera photos upright by itself. Its picture is drawn at the photo's size. */
async function cutOut(uri: string): Promise<SkImage> {
  const saved = await vision.removeBackground(uri, { background: '#FFFFFF' });
  return (await openPhoto(saved.uri)).image;
}

async function leave(changed: boolean) {
  if (changed) {
    const yes = await confirm({ title: 'Leave without saving?', message: 'Your changes to this photo are lost.', confirmLabel: 'Leave', cancelLabel: 'Keep editing', tone: 'danger' });
    if (!yes) return;
  }
  router.back();
}

/** The crop grip under the finger. Corners win over sides, and anywhere inside moves the frame. */
function gripAt(b: Rect, x: number, y: number): Grip | null {
  const near = Math.min(30, Math.max(16, Math.min(b.w, b.h) / 3));
  const inX = x > b.x - near && x < b.x + b.w + near;
  const inY = y > b.y - near && y < b.y + b.h + near;
  if (!inX || !inY) return null;
  const v = Math.abs(y - b.y) < near ? 'n' : Math.abs(y - b.y - b.h) < near ? 's' : '';
  const h = Math.abs(x - b.x) < near ? 'w' : Math.abs(x - b.x - b.w) < near ? 'e' : '';
  return ((v + h) as Grip) || 'move';
}

function CropFrame({ box, area }: { box: Rect; area: Rect }) {
  const right = box.x + box.w;
  const bottom = box.y + box.h;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.shade, { left: area.x, top: area.y, width: area.w, height: Math.max(0, box.y - area.y) }]} />
      <View style={[styles.shade, { left: area.x, top: bottom, width: area.w, height: Math.max(0, area.y + area.h - bottom) }]} />
      <View style={[styles.shade, { left: area.x, top: box.y, width: Math.max(0, box.x - area.x), height: box.h }]} />
      <View style={[styles.shade, { left: right, top: box.y, width: Math.max(0, area.x + area.w - right), height: box.h }]} />
      <View style={[styles.crop, { left: box.x, top: box.y, width: box.w, height: box.h }]}>
        <View style={[styles.third, { left: '33.3%', top: 0, bottom: 0, width: 1 }]} />
        <View style={[styles.third, { left: '66.6%', top: 0, bottom: 0, width: 1 }]} />
        <View style={[styles.third, { top: '33.3%', left: 0, right: 0, height: 1 }]} />
        <View style={[styles.third, { top: '66.6%', left: 0, right: 0, height: 1 }]} />
      </View>
      {[
        [box.x, box.y],
        [right, box.y],
        [box.x, bottom],
        [right, bottom],
      ].map(([x, y], i) => (
        <View key={i} style={[styles.grip, { left: x - 10, top: y - 10 }]} />
      ))}
    </View>
  );
}

function Round({ icon, label, disabled, onPress }: { icon: AppIconName; label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[styles.round, disabled && styles.dim]}>
      <AppIcon name={icon} size={22} color={Colors.light.text} />
    </AnimatedPressable>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.rowOuter} contentContainerStyle={styles.row}>
      {children}
    </ScrollView>
  );
}

function Pill({ label, icon, on, onPress }: { label: string; icon?: AppIconName; on?: boolean; onPress: () => void }) {
  const color = on ? Colors.light.onPrimary : Colors.light.text;
  return (
    <AnimatedPressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress} style={[styles.pill, on && styles.pillOn]}>
      {icon ? <AppIcon name={icon} size={18} color={color} /> : null}
      <ThemedText type="smallBold" style={{ color }}>
        {label}
      </ThemedText>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: Colors.light.surface },
    top: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing.two, minHeight: 60 },
    round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    grow: { flex: 1, minWidth: 0 },
    dim: { opacity: 0.35 },
    done: { minHeight: 44, paddingHorizontal: 22, borderRadius: 22, justifyContent: 'center', backgroundColor: Colors.light.primarySolid },
    doneText: { color: Colors.light.onPrimary },
    stage: { flex: 1, minHeight: 160, overflow: 'hidden', backgroundColor: Colors.light.background },
    wait: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    picked: { position: 'absolute', borderWidth: 2, borderColor: GREEN, borderRadius: 6 },
    shade: { position: 'absolute', backgroundColor: 'rgba(10, 20, 15, 0.55)' },
    crop: { position: 'absolute', borderWidth: 2, borderColor: GREEN },
    third: { position: 'absolute', backgroundColor: 'rgba(255, 255, 255, 0.55)' },
    grip: { position: 'absolute', width: 20, height: 20, borderRadius: 10, backgroundColor: GREEN, borderWidth: 3, borderColor: '#FFFFFF' },
    panel: { gap: 10, paddingHorizontal: Spacing.three, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border },
    rowOuter: { flexGrow: 0, marginHorizontal: -Spacing.three },
    row: { alignItems: 'center', gap: 8, paddingHorizontal: Spacing.three },
    pill: { minHeight: 44, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: Colors.light.borderStrong, backgroundColor: Colors.light.surface },
    pillOn: { backgroundColor: Colors.light.primarySolid, borderColor: Colors.light.primarySolid },
    foot: { flexDirection: 'row', justifyContent: 'space-between' },
    link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
    tabs: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border },
    tab: { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 3 },
    tabOn: { color: Colors.light.primaryInk },
  }),
);
