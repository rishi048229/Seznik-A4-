import { Canvas, Picture, createPicture } from '@shopify/react-native-skia';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, PixelRatio, ScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { vision, type CleanedPage } from 'thermal-printer';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { StepSlider } from '@/components/canvas/ui';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { StoryIcon } from '@/components/story-icon';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { attempt } from '@/lib/attempt';
import { canRedo, canUndo, commit, makeHistory, redo, undo, type History } from '@/lib/canvas/history';
import { htmlToPdfFile } from '@/lib/convert/phone-files';
import { Alert, confirm, showError, withLoading } from '@/lib/dialog';
import { wrapPrintHtml } from '@/lib/documents/html';
import { safeFileName, saveFileToPhone } from '@/lib/extract/save';
import { BRUSH, INK_HINT, NO_EDIT, PAGES_CSS, clearPages, inksOn, isEdited, pagesBody, toggleInk, waitingPages, type Brush, type HandEdit, type Stroke } from '@/lib/handwriting/edit';
import { drawSheet, findWriting, openSheet, saveSheet, type Sheet } from '@/lib/handwriting/phone-page';
import { openPreview } from '@/lib/open-preview';
import { pickPhotos, toDataUri } from '@/lib/printables/image-data';

type Page = { id: string; uri: string; hist: History<HandEdit>; /** Once its handwriting has been found. */ found: CleanedPage | null };
/** Zoom (1 = the whole page) and where the page's corner is. */
type View2 = { s: number; x: number; y: number };

const MAX_PAGES = 30;
const MAX_ZOOM = 6;
const EDGE = 12;
const WHOLE: View2 = { s: 1, x: 0, y: 0 };
const BEFORE: HandEdit = { strength: 0, off: [], strokes: [] };
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const toPage = (uri: string): Page => ({ id: newId(), uri, hist: makeHistory(NO_EDIT), found: null });

/** What the finger is doing. One page is open at a time; React state only holds what is drawn. */
const hand = (() => {
  let stroke: Stroke | null = null;
  let from = { x: 0, y: 0 };
  let zoom = { s: 1, px: 0, py: 0 };
  return {
    start(next: Stroke | null, left: number, top: number) {
      stroke = next;
      from = { x: left, y: top };
    },
    ink(x: number, y: number) {
      if (stroke) stroke = { ...stroke, points: [...stroke.points, x, y] };
      return stroke;
    },
    from: () => from,
    end() {
      const done = stroke;
      stroke = null;
      return done;
    },
    zoomFrom(s: number, px: number, py: number) {
      zoom = { s, px, py };
    },
    zoom: () => zoom,
  };
})();

/** A filled worksheet becomes a clean one to print again. Everything happens on the phone. */
export default function RemoveHandwritingScreen() {
  const insets = useSafeAreaInsets();
  const [pages, setPages] = useState<Page[]>(() => waitingPages().map(toPage));
  const [chosen, setChosen] = useState('');
  const [open, setOpen] = useState<{ id: string; sheet: Sheet } | null>(null);
  const [live, setLive] = useState<Stroke | null>(null);
  const [brush, setBrush] = useState<Brush | null>(null);
  const [width, setWidth] = useState(BRUSH.start);
  const [comparing, setComparing] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View2>(WHOLE);

  const page = pages.find((p) => p.id === chosen) ?? pages[0];
  const sheet = page && open?.id === page.id ? open.sheet : null;
  const edit = page?.hist.present ?? NO_EDIT;
  const changed = pages.some((p) => isEdited(p.hist.present));
  const any = pages.length > 0;

  useEffect(() => clearPages(), []);

  const pageId = page?.id;
  const uri = page?.uri;
  const known = page?.found ?? null;
  useEffect(() => {
    if (!pageId || !uri) return;
    let here = true;
    void attempt(async () => {
      const found = known ?? (await find(uri));
      return { found, sheet: here ? await openSheet(found) : null };
    }).then((r) => {
      if (!here) return;
      if (r.ok) {
        if (r.value.sheet) setOpen({ id: pageId, sheet: r.value.sheet });
        if (!known) setPages((all) => all.map((p) => (p.id === pageId ? { ...p, found: r.value.found } : p)));
        return;
      }
      showError('Could not open the page', r.error, 'Try another photo.');
      setPages((all) => all.filter((p) => p.id !== pageId));
    });
    return () => {
      here = false;
    };
    // `known` is set by this effect itself: the page must not be opened twice for it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId, uri]);

  // A page is over 20 MB of pixels: given back as soon as another one is open.
  useEffect(() => {
    if (!open) return;
    return () => close(open.sheet);
  }, [open]);

  useEffect(() => {
    if (!any) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      void leave(changed);
      return true;
    });
    return () => back.remove();
  }, [any, changed]);

  const setHist = (make: (h: History<HandEdit>) => History<HandEdit>) => setPages((all) => all.map((p) => (p.id === pageId ? { ...p, hist: make(p.hist) } : p)));
  /** One change = one undo step; the same `key` in a row (the slider) stays one step. */
  const change = (make: (e: HandEdit) => HandEdit, key = '') => setHist((h) => commit(h, make(h.present), key));

  function show(id: string) {
    setChosen(id);
    setView(WHOLE);
  }

  function add(uris: string[]) {
    if (!uris.length) return;
    const added = uris.slice(0, MAX_PAGES - pages.length).map(toPage);
    setPages((all) => [...all, ...added]);
    show(added[0].id);
  }

  async function addFrom(from: 'scan' | 'photos') {
    const room = MAX_PAGES - pages.length;
    if (room <= 0) return Alert.alert(`That’s ${MAX_PAGES} pages`, 'Print these first, then start again.');
    const r = await attempt(async () =>
      from === 'scan' ? (vision.isAvailable() ? ((await vision.scanDocuments({ pageLimit: room }))?.pages ?? []) : (await pickPhotos({ camera: true })).map((p) => p.uri)) : (await pickPhotos({ multiple: true, limit: room })).map((p) => p.uri)
    );
    if (r.ok) add(r.value);
    else showError('Could not get the page', r.error, 'Try again.');
  }

  /** Every page finished, as picture files. One page's pixels are open at a time. */
  async function finished(): Promise<string[]> {
    const out: string[] = [];
    for (const p of pages) {
      const found = p.found ?? (await find(p.uri));
      const opened = await openSheet(found);
      out.push(saveSheet(opened, p.hist.present, 'Clean worksheet.jpg'));
      close(opened);
    }
    return out;
  }

  async function html(files: string[]) {
    const sources: string[] = [];
    for (const file of files) sources.push(await toDataUri(file, 'image/jpeg'));
    return wrapPrintHtml(pagesBody(sources), PAGES_CSS);
  }

  async function print() {
    const r = await attempt(() =>
      withLoading('Getting the page ready…', async () => {
        const files = await finished();
        return { files, html: files.length > 1 ? await html(files) : undefined };
      })
    );
    if (!r.ok) return showError('Could not prepare the page', r.error, 'Try again.');
    const preset = { content: 'text', contrast: 3 } as const;
    if (r.value.html) openPreview({ title: 'Clean worksheet', kind: 'document', html: r.value.html, pageCount: r.value.files.length, preset });
    else openPreview({ title: 'Clean worksheet', kind: 'image', uri: r.value.files[0], mimeType: 'image/jpeg', preset });
  }

  async function savePdf() {
    const r = await attempt(async () => {
      const file = await withLoading('Making the PDF…', async () => htmlToPdfFile(await html(await finished()), 'worksheet.pdf'));
      return saveFileToPhone(file, safeFileName(`Clean worksheet ${new Date().toISOString().slice(0, 10)}`, 'pdf'), 'application/pdf');
    });
    if (!r.ok) return showError('Could not save', r.error, 'Try again.');
    if (r.value) Alert.alert('Saved', `The PDF is in ${r.value}.`);
  }

  if (!page) {
    return (
      <Screen title="Remove handwriting" eyebrow="Study" tabBar={false} backdrop="quiet">
        <View style={styles.intro}>
          <StoryIcon name="eraser" size={84} />
          <ThemedText type="heading" style={styles.center}>
            A filled worksheet, clean again
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            The answers go, the printed questions and lines stay, and you print it again. Your photo stays on this phone.
          </ThemedText>
          <PrimaryButton label={vision.isAvailable() ? 'Scan the worksheet' : 'Take a photo'} icon="camera" onPress={() => void addFrom('scan')} style={styles.stretch} />
          <PrimaryButton label="Choose photos" icon="images" variant="secondary" onPress={() => void addFrom('photos')} style={styles.stretch} />
          <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
            {INK_HINT}
          </ThemedText>
        </View>
      </Screen>
    );
  }

  /* ---------------------------------------------------------------- the page and the finger on it */

  /** Pixels per page dot, and where the page sits: in the middle when it is smaller than the stage, never out of sight. */
  function place(v: View2) {
    if (!sheet || !size.w) return { k: 1, left: 0, top: 0 };
    const k = Math.min((size.w - EDGE * 2) / sheet.width, (size.h - EDGE * 2) / sheet.height) * v.s;
    const along = (at: number, content: number, room: number) => (content <= room - EDGE * 2 ? (room - content) / 2 : Math.min(EDGE, Math.max(room - content - EDGE, at)));
    return { k, left: along(v.x, sheet.width * k, size.w), top: along(v.y, sheet.height * k, size.h) };
  }
  const { k, left, top } = place(view);
  const at = (x: number, y: number): [number, number] => [Math.round((x - left) / k), Math.round((y - top) / k)];
  /** Page dots in a millimetre of A4. */
  const mm = sheet ? Math.max(sheet.width, sheet.height) / 297 : 1;
  const strokeAt = (x: number, y: number): Stroke | null => (brush ? { id: newId(), kind: brush, width: width * mm, points: at(x, y) } : null);
  const keep = (stroke: Stroke) => change((e) => ({ ...e, strokes: [...e.strokes, stroke] }));

  const pan = Gesture.Pan()
    .runOnJS(true)
    .enabled(sheet !== null)
    .maxPointers(1)
    .minDistance(brush ? 0 : 5)
    .onBegin((e) => {
      const stroke = strokeAt(e.x, e.y);
      hand.start(stroke, left, top);
      setLive(stroke);
    })
    .onUpdate((e) => {
      if (brush) setLive(hand.ink(...at(e.x, e.y)));
      else setView({ s: view.s, x: hand.from().x + e.translationX, y: hand.from().y + e.translationY });
    })
    .onFinalize((_e, ok) => {
      const stroke = hand.end();
      setLive(null);
      if (ok && stroke) keep(stroke);
    });
  const tap = Gesture.Tap()
    .runOnJS(true)
    .enabled(sheet !== null && brush !== null)
    .onEnd((e, ok) => {
      const stroke = strokeAt(e.x, e.y);
      if (ok && stroke) keep(stroke);
    });
  const pinch = Gesture.Pinch()
    .runOnJS(true)
    .enabled(sheet !== null)
    .onStart((e) => hand.zoomFrom(view.s, (e.focalX - left) / k, (e.focalY - top) / k))
    .onUpdate((e) => {
      const from = hand.zoom();
      const s = Math.max(1, Math.min(MAX_ZOOM, from.s * e.scale));
      const next = place({ s, x: 0, y: 0 }).k;
      setView({ s, x: e.focalX - from.px * next, y: e.focalY - from.py * next });
    });

  const picture =
    sheet && size.w > 0
      ? createPicture((canvas) => {
          canvas.translate(left, top);
          canvas.scale(k, k);
          drawSheet(canvas, sheet, comparing ? BEFORE : edit, 1 / (k * PixelRatio.get()), comparing ? null : live);
        })
      : null;
  const inks = sheet ? inksOn(sheet.found, sheet.width) : [];

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.top}>
        <Round icon="close" label="Close" onPress={() => void leave(changed)} />
        <ThemedText type="subheading" numberOfLines={1} style={styles.grow} accessibilityRole="header">
          Remove handwriting
        </ThemedText>
        <Round icon="arrow-undo" label="Undo" disabled={!canUndo(page.hist)} onPress={() => setHist(undo)} />
        <Round icon="arrow-redo" label="Redo" disabled={!canRedo(page.hist)} onPress={() => setHist(redo)} />
        <AnimatedPressable accessibilityRole="button" disabled={!sheet} onPress={() => void print()} style={[styles.print, !sheet && styles.dim]}>
          <ThemedText type="smallBold" style={styles.onGreen}>
            Print
          </ThemedText>
        </AnimatedPressable>
      </View>

      <GestureDetector gesture={Gesture.Simultaneous(pinch, Gesture.Exclusive(pan, tap))}>
        <View
          collapsable={false}
          style={styles.stage}
          onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
          accessibilityLabel={comparing ? 'The page before' : 'The page without handwriting. Pinch to zoom.'}>
          {picture ? (
            <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
              <Picture picture={picture} />
            </Canvas>
          ) : (
            <View style={styles.wait}>
              <ActivityIndicator color={Colors.light.primaryInk} />
              <ThemedText type="small">Finding the handwriting…</ThemedText>
              {vision.canCleanPage() ? null : (
                <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
                  This can take half a minute. The latest Seznik A4 app is much faster.
                </ThemedText>
              )}
            </View>
          )}
        </View>
      </GestureDetector>

      <View style={styles.panel}>
        <Row>
          {pages.length > 1 ? pages.map((p, i) => <Pill key={p.id} label={`Page ${i + 1}`} on={p.id === page.id} onPress={() => show(p.id)} />) : null}
          <Pill label="Add page" icon="add" onPress={() => void addFrom('scan')} />
          <Pill label="Add photos" icon="images" onPress={() => void addFrom('photos')} />
          <Pill label="Remove page" icon="trash" onPress={() => setPages((all) => all.filter((p) => p.id !== page.id))} />
        </Row>
        <View style={styles.brushes}>
          <Pill label="Rub out" icon="eraser" on={brush === 'rub'} wide onPress={() => setBrush(brush === 'rub' ? null : 'rub')} />
          <Pill label="Bring back" icon="pencil" on={brush === 'bring'} wide onPress={() => setBrush(brush === 'bring' ? null : 'bring')} />
        </View>
        {brush ? <StepSlider label="Brush size" value={width} min={BRUSH.min} max={BRUSH.max} onChange={setWidth} format={(v) => `${v} mm`} /> : null}
        <StepSlider label="Strength" value={edit.strength} min={0} max={100} onChange={(strength) => change((e) => ({ ...e, strength }), 'strength')} />
        {inks.length ? (
          <Row>
            <ThemedText type="caption" themeColor="textSecondary">
              Remove
            </ThemedText>
            {inks.map((ink) => {
              const on = !edit.off.includes(ink.kind);
              return (
                <AnimatedPressable key={ink.kind} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={`Remove ${ink.label.toLowerCase()}`} onPress={() => change((e) => toggleInk(e, ink.kind))} style={[styles.pill, on && styles.inkOn]}>
                  <AppIcon name={on ? 'checkmark' : 'close'} size={16} color={Colors.light.text} />
                  <View style={[styles.ink, { backgroundColor: ink.color }]} />
                  <ThemedText type="smallBold">{ink.label}</ThemedText>
                </AnimatedPressable>
              );
            })}
          </Row>
        ) : null}
        <ThemedText type="caption" themeColor="textSecondary">
          {INK_HINT}
        </ThemedText>
        <View style={styles.foot}>
          <AnimatedPressable accessibilityLabel="Hold to see the page before" onPressIn={() => setComparing(true)} onPressOut={() => setComparing(false)} onPress={() => undefined} style={styles.link}>
            <AppIcon name="eye" size={18} color={Colors.light.text} />
            <ThemedText type="smallBold">Hold to see before</ThemedText>
          </AnimatedPressable>
          <AnimatedPressable accessibilityRole="button" disabled={!sheet} onPress={() => void savePdf()} style={[styles.link, !sheet && styles.dim]}>
            <AppIcon name="download" size={18} color={Colors.light.text} />
            <ThemedText type="smallBold">Save PDF</ThemedText>
          </AnimatedPressable>
          <AnimatedPressable accessibilityRole="button" disabled={!isEdited(edit)} onPress={() => change(() => NO_EDIT)} style={[styles.link, !isEdited(edit) && styles.dim]}>
            <ThemedText type="smallBold">Reset</ThemedText>
          </AnimatedPressable>
        </View>
      </View>
    </View>
  );
}

/** In JavaScript this holds everything up for seconds: what is on screen is drawn first. */
async function find(uri: string) {
  if (!vision.canCleanPage()) await new Promise((done) => setTimeout(done, 120));
  return findWriting(uri);
}

function close(sheet: Sheet) {
  sheet.page.dispose();
  sheet.map.dispose();
}

async function leave(changed: boolean) {
  if (changed) {
    const yes = await confirm({ title: 'Leave this page?', message: 'Your changes to the worksheet are lost.', confirmLabel: 'Leave', cancelLabel: 'Stay', tone: 'danger' });
    if (!yes) return;
  }
  router.back();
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
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rowOuter} contentContainerStyle={styles.row}>
      {children}
    </ScrollView>
  );
}

function Pill({ label, icon, on, wide, onPress }: { label: string; icon?: AppIconName; on?: boolean; wide?: boolean; onPress: () => void }) {
  const color = on ? Colors.light.onPrimary : Colors.light.text;
  return (
    <AnimatedPressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress} style={[styles.pill, wide && styles.wide, on && styles.pillOn]}>
      {icon ? <AppIcon name={icon} size={18} color={color} /> : null}
      <ThemedText type="smallBold" style={{ color }}>
        {label}
      </ThemedText>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    intro: { alignItems: 'center', gap: Spacing.three, paddingTop: Spacing.four },
    center: { textAlign: 'center' },
    stretch: { alignSelf: 'stretch' },
    root: { flex: 1, backgroundColor: Colors.light.surface },
    top: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing.two, minHeight: 60 },
    round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    grow: { flex: 1, minWidth: 0 },
    dim: { opacity: 0.35 },
    print: { minHeight: 44, paddingHorizontal: 22, borderRadius: 22, justifyContent: 'center', backgroundColor: Colors.light.primarySolid },
    onGreen: { color: Colors.light.onPrimary },
    stage: { flex: 1, minHeight: 160, overflow: 'hidden', backgroundColor: Colors.light.background },
    wait: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: Spacing.four },
    panel: { gap: 8, paddingHorizontal: Spacing.three, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border },
    rowOuter: { flexGrow: 0, marginHorizontal: -Spacing.three },
    row: { alignItems: 'center', gap: 8, paddingHorizontal: Spacing.three },
    brushes: { flexDirection: 'row', gap: 8 },
    pill: { minHeight: 44, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: Colors.light.borderStrong, backgroundColor: Colors.light.surface },
    wide: { flex: 1, minHeight: 48, borderRadius: 24, justifyContent: 'center' },
    pillOn: { backgroundColor: Colors.light.primarySolid, borderColor: Colors.light.primarySolid },
    inkOn: { borderColor: Colors.light.primarySolid },
    ink: { width: 12, height: 12, borderRadius: 6 },
    foot: { flexDirection: 'row', justifyContent: 'space-between' },
    link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  }),
);
