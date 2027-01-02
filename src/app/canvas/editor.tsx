import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, AppState, Pressable, StyleSheet, View } from 'react-native';
import { AppIcon } from '@/components/app-icon';
import { Alert, showError, toast } from '@/lib/dialog';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Inspector, type PanelKey } from '@/components/canvas/inspector';
import { PageStrip } from '@/components/canvas/page-strip';
import { Scene, type CommitInfo, type SceneApi } from '@/components/canvas/scene';
import { CodeSheet, FurnitureSheet, MyDetailsSheet, NameSheet, PrintSheet, QrSheet, SizeSheet, type PrintChoice } from '@/components/canvas/sheets';
import { measureTextHeightMm, useCanvasFonts } from '@/components/canvas/text-layout';
import { Tray, type Brush, type DragState, type Maker, type TrayTab } from '@/components/canvas/tray';
import { ToolButton, Text, TypeBar } from '@/components/canvas/ui';
import { PageOutline } from '@/components/page-outline';
import { ThemedText } from '@/components/themed-text';
import { getTattooById } from '@/constants/tattoos/catalog';
import { BrandFonts, Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import { cellAt, cellTextSize, textForCell, textInCell } from '@/lib/canvas/cells';
import { codeProblems, fixDocCodes, normalizeCode } from '@/lib/canvas/code';
import { setBulkDoc } from '@/lib/canvas/bulk-session';
import { printDesign } from '@/lib/canvas/export';
import { estimateTextHeight, makeCode, makeDraw, makeText, placeNew } from '@/lib/canvas/factory';
import { defaultPrintOptions, safeInset } from '@/lib/canvas/html';
import { EMPTY_DETAILS, fillMyDetails, type MyDetails } from '@/lib/canvas/my-details';
import { canRedo, canUndo, commit, makeHistory, redo, undo, type History } from '@/lib/canvas/history';
import {
  addElement,
  addPage,
  alignToPage,
  deletePage,
  duplicateElement,
  duplicatePage,
  findEl,
  insertElement,
  movePage,
  patchElement,
  removeElement,
  reorder,
  resizeDoc,
  setPage,
  tooSmallAfterResize,
  type AlignTo,
  type Order,
} from '@/lib/canvas/ops';
import { presetById } from '@/lib/canvas/pages';
import { keepMedia, loadDoc, loadMyDetails, onRemoteDoc, saveConflictCopy, saveDoc, saveMyDetails } from '@/lib/canvas/store';
import { canUsePremium } from '@/lib/canvas/plan';
import { blankDoc, TEMPLATES, templateById } from '@/lib/canvas/templates';
import { tileElement } from '@/lib/canvas/tile';
import type { Doc, El, ImageEl, Page, TextEl } from '@/lib/canvas/types';
import { uid } from '@/lib/canvas/types';
import { DamagedDesignError, sanitizeDoc } from '@/lib/canvas/validate';
import { pickPhotos } from '@/lib/printables/image-data';
import { useSync } from '@/lib/sync/manager';
import { tattooFileUri } from '@/lib/tattoos/print-html';

type Params = { id?: string; template?: string; preset?: string; w?: string; h?: string };

async function startDoc(params: Params): Promise<Doc> {
  if (params.id) {
    const raw = await loadDoc(params.id);
    // A design synced from the website or an older version may be damaged: repair it, or fail with a message.
    const saved = raw ? sanitizeDoc(raw) : null;
    if (saved) {
      // Flash designs live in the app bundle: look their file up again, it can move between builds.
      for (const page of saved.pages) {
        for (const el of page.elements) {
          if (el.type === 'image' && el.tattooId) {
            const design = getTattooById(el.tattooId);
            if (design) el.uri = await tattooFileUri(design).catch(() => el.uri);
          }
        }
      }
      return saved;
    }
    throw new DamagedDesignError('This design is not on this phone any more. It may have been deleted on another device.');
  }
  const template = TEMPLATES.find((t) => t.id === params.template);
  if (template) return template.build();
  const preset = presetById(params.preset ?? 'a4');
  if (preset) return blankDoc(preset.id);
  const w = Number(params.w) || 210;
  const h = Number(params.h) || 297;
  return blankDoc('custom', { w, h });
}

/** How long a premium link waits for the account to load before treating the person as Free. */
const ACCOUNT_WAIT_MS = 5000;

export default function CanvasEditorScreen() {
  const params = useLocalSearchParams<Params>();
  const sync = useSync();
  const [initial, setInitial] = useState<Doc | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [waited, setWaited] = useState(false);
  const tpl = params.id ? undefined : templateById(params.template);
  // On a cold start from a link the account is still loading: wait for it, so Plus users are not sent to the upgrade page.
  const needsAccount = !!tpl?.premium && !sync.ready && !waited;

  useEffect(() => {
    if (!needsAccount) return;
    const timer = setTimeout(() => setWaited(true), ACCOUNT_WAIT_MS);
    return () => clearTimeout(timer);
  }, [needsAccount]);

  useEffect(() => {
    if (needsAccount) return;
    // A premium template opened by link on a Free account goes to its preview and the upgrade offer.
    if (tpl?.premium && !canUsePremium(sync.user?.plan)) {
      router.replace(`/canvas?preview=${tpl.id}` as never);
      return;
    }
    let alive = true;
    startDoc(params)
      .then((doc) => {
        if (alive) setInitial(doc);
      })
      .catch((reason: unknown) => {
        if (alive) setError(reason instanceof DamagedDesignError ? reason.message : 'This design could not be opened. It may be damaged.');
      });
    return () => {
      alive = false;
    };
    // The route's parameters are fixed for this screen's life; `attempt` is Try again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsAccount, attempt]);

  if (error) {
    return (
      <SafeAreaView style={styles.loading}>
        <AppIcon name="alert-circle-outline" size={40} color={Colors.light.danger} />
        <ThemedText type="subheading" style={styles.errorTitle}>
          Could not open this design
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.errorText}>
          {error}
        </ThemedText>
        <View style={styles.errorRow}>
          <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/canvas' as never))} style={styles.errorBtn}>
            <Text style={styles.errorBtnText}>Back to Canvas</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setError('');
              setAttempt((n) => n + 1);
            }}
            style={[styles.errorBtn, styles.errorBtnMain]}>
            <Text style={[styles.errorBtnText, styles.errorBtnMainText]}>Try again</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }
  if (!initial) {
    return (
      <SafeAreaView style={[styles.loading, styles.outline]}>
        <PageOutline path="/canvas" sheet />
        {needsAccount ? (
          <ThemedText type="small" themeColor="textSecondary">
            Checking your plan…
          </ThemedText>
        ) : null}
        <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/canvas' as never))} style={styles.errorBtn}>
          <Text style={styles.errorBtnText}>Cancel</Text>
        </Pressable>
      </SafeAreaView>
    );
  }
  return <Editor initial={initial} />;
}

const LAYOUT_KEYS = ['text', 'font', 'size', 'bold', 'italic', 'lineHeight', 'letterSpacing', 'w'] as const;

function hasContent(doc: Doc) {
  return doc.pages.some((page) => page.elements.length > 0) || doc.name !== 'Untitled design';
}

/** Saves, but first keeps a newer version from another device as a copy instead of overwriting it. */
async function saveKeepingTheirs(doc: Doc, base: { current: number }, onClash: (name: string) => void) {
  const stored = await loadDoc(doc.id).catch(() => null);
  if (stored && stored.updatedAt > base.current + 1) {
    await saveConflictCopy(sanitizeDoc(stored));
    onClash(stored.name);
  }
  const out = await saveDoc(doc);
  base.current = out.updatedAt;
  return out;
}

function Editor({ initial }: { initial: Doc }) {
  const insets = useSafeAreaInsets();
  /** The text being typed into. */
  const [textFor, setTextFor] = useState('');
  // The window does not resize for the keyboard (edge to edge), so the typing bar is lifted by its height.
  const [keyboard, setKeyboard] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboard(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboard(0);
      setTextFor('');
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const provider = useCanvasFonts();
  const sceneRef = useRef<SceneApi>(null);

  const [state, setState] = useState<History<Doc>>(() => makeHistory(fixDocCodes(initial)));
  const doc = state.present;
  const [pageIndex, setPageIndex] = useState(0);
  const pi = Math.min(pageIndex, doc.pages.length - 1);
  const page = doc.pages[pi];
  const [selectedId, setSelectedId] = useState('');
  const selected = page.elements.find((el) => el.id === selectedId);
  const [tab, setTab] = useState<TrayTab>('text');
  const [tool, setTool] = useState<'select' | 'draw'>('select');
  const [brush, setBrush] = useState<Brush>({ color: '#000000', width: 0.8 });
  const [previewBW, setPreviewBW] = useState(false);
  const [hand, setHand] = useState(false);
  const [viewLocked, setViewLocked] = useState(false);
  const [safeGuide, setSafeGuide] = useState(true);
  const [trayFolded, setTrayFolded] = useState(false);
  const [busy, setBusy] = useState(false);

  const [codeFor, setCodeFor] = useState('');
  const [panelAsk, setPanelAsk] = useState<{ n: number; id: string; key: PanelKey }>({ n: 0, id: '', key: '' });
  const [nameOpen, setNameOpen] = useState(false);
  const [sizeOpen, setSizeOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [furnitureOpen, setFurnitureOpen] = useState(false);
  const [details, setDetails] = useState<MyDetails | null>(null);
  const [choice, setChoice] = useState<PrintChoice>(() => ({ ...defaultPrintOptions(initial), scope: 'all', edge: false, copies: 2 }));

  const [ghost, setGhost] = useState('');
  const drag = useSharedValue<DragState>({ x: 0, y: 0, on: false });
  const ghostStyle = useAnimatedStyle(() => {
    const d = drag.get();
    return { opacity: d.on ? 1 : 0, transform: [{ translateX: d.x - 40 }, { translateY: d.y - 110 }] };
  });

  // ---- saving, and changes from other devices ----------------------------------------------
  const latest = useRef(doc);
  /** updatedAt of the version this editor started from (or last saved): newer ones came from elsewhere. */
  const base = useRef(initial.updatedAt);
  /** Unsaved edits are waiting for the autosave. */
  const dirty = useRef(false);
  /** The next change is a newer copy loaded from another device: it is already saved. */
  const skipSave = useRef(false);
  const first = useRef(true);
  const onClash = useCallback((name: string) => {
    Alert.alert('Changed on another device too', `“${name}” was also edited on your other device. Their version is kept as a separate design in Canvas, so nothing is lost.`);
  }, []);

  useEffect(() => {
    latest.current = doc;
  }, [doc]);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    dirty.current = true;
    if (!hasContent(doc)) return;
    const id = setTimeout(() => {
      void saveKeepingTheirs(doc, base, onClash)
        .then(() => {
          if (latest.current === doc) dirty.current = false;
        })
        .catch(() => toast({ message: 'Could not save the design. Free some space on the phone.', tone: 'danger' }));
    }, 900);
    return () => clearTimeout(id);
  }, [doc, onClash]);

  useEffect(() => {
    const flush = () => {
      if (dirty.current && hasContent(latest.current)) {
        dirty.current = false;
        void saveKeepingTheirs(latest.current, base, onClash).catch(() => undefined);
      }
    };
    // Android may close the app while it is in the background: save the last edit as it leaves the screen.
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background' || next === 'inactive') flush();
    });
    return () => {
      sub.remove();
      flush();
    };
  }, [onClash]);

  // A newer copy synced in from the website: load it when nothing here is unsaved, otherwise keep both.
  useEffect(
    () =>
      onRemoteDoc((remote) => {
        if (remote.id !== latest.current.id || remote.updatedAt <= base.current) return;
        let fresh: Doc;
        try {
          fresh = fixDocCodes(sanitizeDoc(remote));
        } catch {
          return;
        }
        base.current = remote.updatedAt;
        if (!dirty.current) {
          skipSave.current = true;
          setState(makeHistory(fresh));
          setSelectedId('');
          toast({ message: 'Updated with the changes from your other device', tone: 'success' });
        } else {
          void saveConflictCopy(fresh).then(() => onClash(fresh.name));
        }
      }),
    [onClash]
  );

  // ---- edits ------------------------------------------------------------------------------
  const apply = useCallback((fn: (d: Doc) => Doc, key = '') => setState((prev) => commit(prev, fn(prev.present), key)), []);

  const measure = useCallback(
    (el: TextEl) => {
      const h = measureTextHeightMm(el, provider);
      return h > 0 ? h : estimateTextHeight(el);
    },
    [provider]
  );

  const patchById = useCallback(
    (id: string, patch: Partial<El>, key = '') =>
      apply((d) => {
        const el = findEl(d, pi, id);
        if (!el) return d;
        let next = patch;
        if (el.type === 'text' && LAYOUT_KEYS.some((k) => k in patch)) {
          const merged = { ...el, ...patch } as TextEl;
          next = { ...patch, h: Math.max(2, measure(merged)) };
        }
        if (el.type === 'code') {
          // A QR code stays square and no code goes below what the printer can draw.
          const merged = { ...el, ...patch } as typeof el;
          next = { ...patch, ...normalizeCode(merged) };
        }
        return patchElement(d, pi, id, next);
      }, key),
    [apply, pi, measure]
  );

  const patchSelected = useCallback((patch: Partial<El>, key = '') => patchById(selectedId, patch, key), [patchById, selectedId]);

  const insert = useCallback(
    (el: El, at?: { x: number; y: number }) => {
      let sized = el;
      if (el.type === 'text') sized = { ...el, h: Math.max(2, measure(el)) };
      // Frames go to the back where they were made; dropped things go under the finger; the rest finds a free spot.
      const dropped = at && sized.w < doc.w * 0.8 ? { el: { ...sized, x: at.x - sized.w / 2, y: at.y - sized.h / 2 }, index: -1 } : null;
      const { el: placed, index } = dropped ?? placeNew(sized, doc.w, doc.h, page.elements, sceneRef.current?.visibleCentre() ?? undefined);
      apply((d) => insertElement(d, pi, placed, index));
      setTool('select');
      setSelectedId(placed.id);
      if (placed.type === 'text') setTextFor(placed.id);
    },
    [apply, doc.w, doc.h, measure, page.elements, pi]
  );

  const onAdd = useCallback(
    async (make: Maker) => {
      try {
        const el = await make(doc.w, doc.h);
        if (el) insert(el.type === 'image' ? { ...el, uri: keepMedia(el.uri) } : el);
      } catch (error) {
        showError('Could not add it', error, 'Try again, or free some space on the phone.');
      }
    },
    [doc.w, doc.h, insert]
  );

  const onDrop = useCallback(
    async (make: Maker, absX: number, absY: number) => {
      try {
        const at = await sceneRef.current?.locate(absX, absY);
        if (!at) return;
        const el = await make(doc.w, doc.h);
        if (el) insert(el.type === 'image' ? { ...el, uri: keepMedia(el.uri) } : el, at);
      } catch (error) {
        showError('Could not add it', error, 'Try again, or free some space on the phone.');
      }
    },
    [doc.w, doc.h, insert]
  );

  const addQr = useCallback(
    (value: string, caption: string) => {
      setQrOpen(false);
      if (codeFor) {
        patchById(codeFor, { value } as Partial<El>);
        setCodeFor('');
        return;
      }
      const side = Math.min(44, doc.w * 0.5, doc.h * 0.5);
      const code = makeCode({ kind: 'qr', value, w: side, h: side });
      const { el: placed } = placeNew({ ...code, ...normalizeCode(code) }, doc.w, doc.h, page.elements, sceneRef.current?.visibleCentre() ?? undefined);
      if (!caption) {
        apply((d) => addElement(d, pi, placed));
      } else {
        const size = Math.max(7, Math.min(12, placed.w / 4));
        const text = makeText({ text: caption, x: placed.x - 10, y: placed.y + placed.h + 1.5, w: placed.w + 20, size, align: 'center' });
        const label = { ...text, h: Math.max(2, measure(text)) };
        apply((d) => addElement(addElement(d, pi, placed), pi, label));
      }
      setTool('select');
      setSelectedId(placed.id);
    },
    [apply, codeFor, doc.w, doc.h, measure, page.elements, patchById, pi]
  );

  const onCommit = useCallback(
    (info: CommitInfo) => {
      const { id, box, from, how } = info;
      if (!id) return;
      apply((d) => {
        const el = findEl(d, pi, id);
        if (!el) return d;
        if (how === 'move' || how === 'rotate') return patchElement(d, pi, id, { x: box.x, y: box.y, rot: box.rot });
        const sx = from.w > 0 ? box.w / from.w : 1;
        const sy = from.h > 0 ? box.h / from.h : 1;
        const base: Partial<El> = { x: box.x, y: box.y, w: box.w, h: box.h, rot: box.rot };
        if (el.type === 'text') {
          const even = Math.abs(sx - sy) < 0.002;
          if (even) return patchElement(d, pi, id, { ...base, size: Math.max(4, el.size * sx) });
          const merged = { ...el, w: box.w } as TextEl;
          return patchElement(d, pi, id, { ...base, h: Math.max(2, measure(merged)) });
        }
        if (el.type === 'draw') {
          const strokes = el.strokes.map((s) => s.map((v, i) => v * (i % 2 === 0 ? sx : sy)));
          return patchElement(d, pi, id, { ...base, strokes, width: el.width * ((sx + sy) / 2) });
        }
        if (el.type === 'code') {
          const side = Math.max(box.w, box.h);
          const sized = el.kind === 'qr' ? { ...base, w: side, h: side } : base;
          return patchElement(d, pi, id, { ...sized, ...normalizeCode({ ...el, ...sized } as typeof el) });
        }
        return patchElement(d, pi, id, base);
      });
    },
    [apply, pi, measure]
  );

  const onStroke = useCallback(
    (points: number[]) => {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < points.length; i += 2) {
        minX = Math.min(minX, points[i]);
        maxX = Math.max(maxX, points[i]);
        minY = Math.min(minY, points[i + 1]);
        maxY = Math.max(maxY, points[i + 1]);
      }
      const pad = brush.width;
      const local = points.map((v, i) => (i % 2 === 0 ? v - minX + pad : v - minY + pad));
      const el = makeDraw({ x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2, strokes: [local], color: brush.color, width: brush.width });
      apply((d) => addElement(d, pi, el));
    },
    [apply, brush.color, brush.width, pi]
  );

  const onEditText = useCallback(
    (id: string) => {
      const el = page.elements.find((e) => e.id === id);
      if (el?.locked) return;
      if (el?.type === 'text') setTextFor(id);
      else if (el?.type === 'code') setCodeFor(id);
      else if (el) setPanelAsk((ask) => ({ n: ask.n + 1, id, key: el.type === 'image' ? 'photo' : el.type === 'shape' ? (el.kind === 'line' ? 'stroke' : 'fill') : 'color' }));
    },
    [page.elements]
  );

  /** Double tap on empty paper: type into the table cell or blank line there, or fit the page. */
  const onDoubleEmpty = useCallback(
    (x: number, y: number) => {
      const cell = tool === 'select' ? cellAt(page, x, y) : null;
      if (!cell) {
        sceneRef.current?.fit();
        return;
      }
      const existing = textInCell(page, cell);
      if (existing) {
        setSelectedId(existing.id);
        setTextFor(existing.id);
        return;
      }
      const el = textForCell(cell, cellTextSize(page, cell));
      apply((d) => addElement(d, pi, el));
      setSelectedId(el.id);
      setTextFor(el.id);
    },
    [apply, page, pi, tool]
  );

  const select = useCallback((id: string) => {
    setSelectedId(id);
    setTextFor((open) => (open === id ? open : ''));
  }, []);

  function chooseTab(next: TrayTab) {
    setTab(next);
    setTool(next === 'draw' ? 'draw' : 'select');
    if (next === 'draw') setSelectedId('');
  }

  function remove(id: string) {
    apply((d) => removeElement(d, pi, id));
    setSelectedId((current) => (current === id ? '' : current));
  }

  function toggleLock(id: string) {
    const el = findEl(doc, pi, id);
    if (el) patchById(id, { locked: !el.locked });
  }

  function duplicate() {
    const nid = uid();
    apply((d) => duplicateElement(d, pi, selectedId, nid).doc);
    setSelectedId(nid);
  }

  async function replaceImage() {
    try {
      const [photo] = await pickPhotos();
      if (!photo || selected?.type !== 'image') return;
      const aspect = photo.width > 0 && photo.height > 0 ? photo.width / photo.height : 1;
      const next: Partial<ImageEl> = { uri: keepMedia(photo.uri), tattooId: undefined, aspect };
      patchSelected(next);
    } catch (error) {
      showError('Could not replace the photo', error, 'Try another photo.');
    }
  }

  function print() {
    const problems = codeProblems(doc);
    if (problems.length > 0) {
      setPrintOpen(false);
      const first = problems[0];
      setPageIndex(first.page - 1);
      setSelectedId(first.id);
      Alert.alert('A code will not print', `Page ${first.page}: ${first.message}`);
      return;
    }
    setPrintOpen(false);
    setBusy(true);
    printDesign(doc, { mode: choice.mode, cutMarks: choice.cutMarks, copies: choice.copies, margin: choice.edge ? 4 : 8, pages: choice.scope === 'page' ? [pi] : undefined })
      .catch((error: unknown) => Alert.alert('Could not prepare the print', error instanceof Error ? error.message : 'Try again.'))
      .then(() => setBusy(false));
  }

  function openDetails() {
    void loadMyDetails().then(setDetails);
  }

  /** One design and a list of names: a page for each (app/canvas/bulk.tsx). */
  function openList() {
    setPrintOpen(false);
    setBulkDoc(doc);
    router.push('/canvas/bulk' as never);
  }

  function fillDetails(next: MyDetails) {
    void saveMyDetails(next);
    setDetails(null);
    const result = fillMyDetails(doc, next);
    if (result.filled === 0) {
      toast({ message: 'No blanks for your details in this design (Name: ____, Designation: ____ …)' });
      return;
    }
    apply(() => result.doc);
    toast({ message: `Filled ${result.filled} blank${result.filled > 1 ? 's' : ''} with your details`, tone: 'success' });
  }

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace('/canvas' as never);
  }

  const editing = page.elements.find((e) => e.id === textFor);
  const writing = editing?.type === 'text' ? editing : null;
  const coding = page.elements.find((e) => e.id === codeFor);
  const preset = presetById(doc.presetId);
  const badges: string[] = [];
  if (previewBW) badges.push('Printer view');
  if (hand && tool !== 'draw') badges.push('Hand: drag to move the page');
  if (tool === 'draw') badges.push('Drawing: draw on the page');

  return (
    <View style={[styles.root, keyboard > 0 && textFor !== '' ? { paddingBottom: keyboard } : null]}>
      <SafeAreaView edges={['top']} style={styles.top}>
        <View style={styles.topRow}>
          <ToolButton icon="chevron-back" accessibilityLabel="Back" onPress={leave} />
          <Pressable accessibilityRole="button" accessibilityLabel="Rename design" onPress={() => setNameOpen(true)} style={styles.nameBox}>
            <Text numberOfLines={1} style={styles.name}>
              {doc.name}
            </Text>
            <Text numberOfLines={1} style={styles.sub}>
              {preset ? preset.label : 'Custom'} · {Math.round(doc.w)}×{Math.round(doc.h)} mm
            </Text>
          </Pressable>
          <ToolButton icon="arrow-undo" accessibilityLabel="Undo" disabled={!canUndo(state)} onPress={() => setState(undo)} />
          <ToolButton icon="arrow-redo" accessibilityLabel="Redo" disabled={!canRedo(state)} onPress={() => setState(redo)} />
          <Pressable accessibilityRole="button" accessibilityLabel="Print" disabled={busy} hitSlop={{ top: 4, bottom: 4 }} onPress={() => setPrintOpen(true)} style={styles.printBtn}>
            {busy ? <ActivityIndicator color={Colors.light.onPrimary} /> : <AppIcon name="print" size={18} color={Colors.light.onPrimary} />}
            <Text style={styles.printText}>Print</Text>
          </Pressable>
        </View>
      </SafeAreaView>

      <View style={styles.canvas}>
        <Scene
          ref={sceneRef}
          doc={doc}
          pageIndex={pi}
          selectedId={selected ? selected.id : ''}
          tool={tool === 'draw' ? 'draw' : hand ? 'hand' : 'select'}
          viewLocked={viewLocked}
          brushColor={brush.color}
          brushWidth={brush.width}
          previewBW={previewBW}
          provider={provider}
          safeInset={safeGuide ? safeInset(doc) : 0}
          onSelect={select}
          onCommit={onCommit}
          onEditText={onEditText}
          onDoubleEmpty={onDoubleEmpty}
          onStroke={onStroke}
        />
        <View style={styles.fab}>
          <ToolButton icon="contrast" accessibilityLabel="Black and white print preview" active={previewBW} onPress={() => setPreviewBW((v) => !v)} />
          <ToolButton icon="hand-left" accessibilityLabel="Hand tool: move the page with one finger" active={hand} onPress={() => setHand((v) => !v)} />
          <ToolButton icon={viewLocked ? 'lock-closed' : 'lock-open'} accessibilityLabel={viewLocked ? 'Unlock the view' : 'Lock the view so the page cannot move'} active={viewLocked} onPress={() => setViewLocked((v) => !v)} />
          <ToolButton icon="scan" accessibilityLabel="Fit the page in view" onPress={() => sceneRef.current?.fit()} />
        </View>
        {badges.length > 0 ? (
          <View style={styles.badges} pointerEvents="none">
            {badges.map((text) => (
              <View key={text} style={styles.badge}>
                <ThemedText type="caption" style={styles.badgeText}>
                  {text}
                </ThemedText>
              </View>
            ))}
          </View>
        ) : null}
        {doc.pages.length > 1 ? (
          <View style={styles.pageBadge} pointerEvents="none">
            <ThemedText type="caption" style={styles.badgeText}>
              Page {pi + 1} of {doc.pages.length}
            </ThemedText>
          </View>
        ) : null}
      </View>

      {/* One page needs no strip: "Add page" is in the Page tab. It appears once there are two. */}
      {doc.pages.length > 1 && !writing ? (
        <PageStrip
          doc={doc}
          index={pi}
          onSelect={(i) => {
            setPageIndex(i);
            setSelectedId('');
          }}
          onAdd={() => {
            apply((d) => addPage(d, pi));
            setPageIndex(pi + 1);
            setSelectedId('');
          }}
          onDuplicate={() => {
            apply((d) => duplicatePage(d, pi));
            setPageIndex(pi + 1);
            setSelectedId('');
          }}
          onDelete={() =>
            Alert.alert('Delete this page?', 'The page and everything on it will be removed.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () => {
                  apply((d) => deletePage(d, pi));
                  setPageIndex(Math.max(0, pi - 1));
                  setSelectedId('');
                },
              },
            ])
          }
          onMove={(delta) => {
            apply((d) => movePage(d, pi, pi + delta));
            setPageIndex(pi + delta);
          }}
        />
      ) : null}

      <View style={{ paddingBottom: Math.max(insets.bottom, 0), backgroundColor: Colors.light.surface }}>
        {writing ? (
          <TypeBar
            key={writing.id}
            value={writing.text === ' ' ? '' : writing.text}
            fresh
            onText={(text) => patchById(writing.id, { text: text || ' ' } as Partial<El>, `type:${writing.id}`)}
            onDone={() => {
              setTextFor('');
              Keyboard.dismiss();
            }}
          />
        ) : selected && tool === 'select' ? (
          <Inspector
            el={selected}
            ask={panelAsk}
            actions={{
              patch: patchSelected,
              onEditText: () => setTextFor(selected.id),
              onEditCode: () => setCodeFor(selected.id),
              onReplaceImage: () => void replaceImage(),
              onOrder: (order: Order) => apply((d) => reorder(d, pi, selected.id, order)),
              onAlign: (to: AlignTo) => apply((d) => alignToPage(d, pi, selected.id, to)),
              onDuplicate: duplicate,
              onDelete: () => remove(selected.id),
              onToggleLock: () => toggleLock(selected.id),
              onDone: () => setSelectedId(''),
              onTile: (count: number, gap: number) => {
                const result = tileElement(doc, pi, selected.id, count, gap);
                if (result.placed === 0) {
                  Alert.alert('Too big to tile', 'Make it smaller, or the gap narrower, so more than one fits on the page.');
                  return;
                }
                apply(() => result.doc);
                setSelectedId('');
                toast({ message: count > result.fits ? `Only ${result.fits} fit on the page: placed ${result.placed}` : `${result.placed} on the page`, tone: 'success' });
              },
            }}
          />
        ) : (
          <Tray
            doc={doc}
            page={page}
            pageIndex={pi}
            selectedId={selectedId}
            tab={tab}
            onTab={chooseTab}
            brush={brush}
            onBrush={setBrush}
            onAdd={(make) => void onAdd(make)}
            onDrop={(make, x, y) => void onDrop(make, x, y)}
            drag={drag}
            onGhost={setGhost}
            onPage={(patch: Partial<Page>) => apply((d) => setPage(d, pi, patch), 'page')}
            onSize={() => setSizeOpen(true)}
            onSelect={select}
            onToggleLock={toggleLock}
            onDelete={remove}
            onQrWizard={() => setQrOpen(true)}
            onFurniture={() => setFurnitureOpen(true)}
            onMyDetails={openDetails}
            onFillList={openList}
            onAddPage={() => {
              apply((d) => addPage(d, pi));
              setPageIndex(pi + 1);
              setSelectedId('');
            }}
            safeGuide={safeGuide}
            onSafeGuide={setSafeGuide}
            collapsed={trayFolded}
            onCollapse={setTrayFolded}
          />
        )}
      </View>

      <CodeSheet
        visible={!!coding && coding.type === 'code' && !qrOpen}
        code={coding?.type === 'code' ? coding : null}
        onClose={() => setCodeFor('')}
        onWizard={() => setQrOpen(true)}
        onDone={(value) => {
          if (coding) patchById(coding.id, { value } as Partial<El>);
          setCodeFor('');
        }}
      />
      <QrSheet
        visible={qrOpen}
        initial={coding?.type === 'code' ? coding.value : ''}
        onClose={() => {
          setQrOpen(false);
          setCodeFor('');
        }}
        onDone={addQr}
      />
      <FurnitureSheet visible={furnitureOpen} doc={doc} onChange={(patch) => apply((d) => ({ ...d, furniture: { ...d.furniture, ...patch } }), 'furniture')} onClose={() => setFurnitureOpen(false)} />
      <MyDetailsSheet
        visible={details !== null}
        initial={details ?? EMPTY_DETAILS}
        onClose={() => setDetails(null)}
        onSave={(next) => {
          void saveMyDetails(next);
          setDetails(null);
        }}
        onFill={fillDetails}
      />
      <NameSheet
        visible={nameOpen}
        value={doc.name}
        onClose={() => setNameOpen(false)}
        onDone={(name) => {
          apply((d) => ({ ...d, name: name.trim() || 'Untitled design' }));
          setNameOpen(false);
        }}
      />
      <SizeSheet
        visible={sizeOpen}
        doc={doc}
        onClose={() => setSizeOpen(false)}
        onDone={(w, h, presetId, keepSizes) => {
          const next = resizeDoc(doc, w, h, presetId, keepSizes);
          apply(() => next);
          setSizeOpen(false);
          const small = tooSmallAfterResize(next);
          if (small.length > 0) toast({ message: `Some text is now too small to read in print (${small[0].what}). Make it bigger, or undo.` });
        }}
      />
      <PrintSheet
        visible={printOpen}
        doc={doc}
        choice={choice}
        onChange={setChoice}
        onPrint={print}
        onFillList={openList}
        onClose={() => setPrintOpen(false)}
        onShow={(pageNo, id) => {
          setPrintOpen(false);
          setPageIndex(pageNo - 1);
          setSelectedId(id);
        }}
      />

      <Animated.View pointerEvents="none" style={[styles.ghost, ghostStyle]}>
        <Text style={styles.ghostText} numberOfLines={1}>
          {ghost}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: Colors.light.background },
    loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three, padding: Spacing.four, backgroundColor: Colors.light.background },
    outline: { justifyContent: 'flex-start' },
    errorTitle: { textAlign: 'center' },
    errorText: { textAlign: 'center' },
    errorRow: { flexDirection: 'row', gap: Spacing.two },
    errorBtn: { minHeight: 44, paddingHorizontal: 18, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.light.border, backgroundColor: Colors.light.surface },
    errorBtnMain: { backgroundColor: Colors.light.primarySolid, borderColor: Colors.light.primarySolid },
    errorBtnText: { fontFamily: BrandFonts.semibold, fontSize: 14, color: Colors.light.text },
    errorBtnMainText: { color: Colors.light.onPrimary },
    top: { backgroundColor: Colors.light.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.light.border },
    topRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.one, minHeight: 56, gap: 0 },
    nameBox: { flex: 1, paddingHorizontal: 6, minHeight: 44, justifyContent: 'center' },
    name: { fontFamily: BrandFonts.semibold, fontSize: 15, color: Colors.light.text },
    sub: { fontFamily: BrandFonts.regular, fontSize: 11, color: Colors.light.textSecondary },
    printBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, marginLeft: 4, marginRight: 6, borderRadius: Radius.pill, backgroundColor: Colors.light.primarySolid },
    printText: { fontFamily: BrandFonts.semibold, fontSize: 14, color: Colors.light.onPrimary },
    canvas: { flex: 1, backgroundColor: Colors.light.background, overflow: 'hidden' },
    fab: { position: 'absolute', right: 10, bottom: 10, borderRadius: Radius.lg, paddingVertical: 2, backgroundColor: Colors.light.surface, elevation: 3, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
    badges: { position: 'absolute', left: 10, top: 10, gap: 6, alignItems: 'flex-start' },
    badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill, backgroundColor: 'rgba(20,27,24,0.8)' },
    pageBadge: { position: 'absolute', left: 10, bottom: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill, backgroundColor: 'rgba(20,27,24,0.8)' },
    badgeText: { color: '#FFFFFF' },
    ghost: { position: 'absolute', left: 0, top: 0, minWidth: 80, maxWidth: 140, paddingHorizontal: 10, paddingVertical: 8, borderRadius: Radius.md, backgroundColor: Colors.light.primarySolid, alignItems: 'center' },
    ghostText: { fontFamily: BrandFonts.semibold, fontSize: 12, color: Colors.light.onPrimary },
  })
);

