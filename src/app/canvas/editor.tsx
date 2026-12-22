import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Alert, toast } from '@/lib/dialog';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Inspector, type PanelKey } from '@/components/canvas/inspector';
import { PageStrip } from '@/components/canvas/page-strip';
import { Scene, type CommitInfo, type SceneApi } from '@/components/canvas/scene';
import { CodeSheet, NameSheet, PrintSheet, SizeSheet, TextSheet, type PrintChoice } from '@/components/canvas/sheets';
import { measureTextHeightMm, useCanvasFonts } from '@/components/canvas/text-layout';
import { Tray, type Brush, type DragState, type Maker, type TrayTab } from '@/components/canvas/tray';
import { ToolButton } from '@/components/canvas/ui';
import { ThemedText } from '@/components/themed-text';
import { getTattooById } from '@/constants/tattoos/catalog';
import { BrandFonts, Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import { codeProblems, fixDocCodes, normalizeCode } from '@/lib/canvas/code';
import { printDesign } from '@/lib/canvas/export';
import { centred, estimateTextHeight, makeDraw } from '@/lib/canvas/factory';
import { canRedo, canUndo, commit, makeHistory, redo, undo, type History } from '@/lib/canvas/history';
import {
  addElement,
  addPage,
  alignToPage,
  deletePage,
  duplicateElement,
  duplicatePage,
  findEl,
  movePage,
  patchElement,
  removeElement,
  reorder,
  resizeDoc,
  setPage,
  type AlignTo,
  type Order,
} from '@/lib/canvas/ops';
import { presetById } from '@/lib/canvas/pages';
import { loadDoc, saveDoc, keepMedia } from '@/lib/canvas/store';
import { canUsePremium } from '@/lib/canvas/plan';
import { blankDoc, TEMPLATES, templateById } from '@/lib/canvas/templates';
import { tileElement } from '@/lib/canvas/tile';
import type { Doc, El, ImageEl, Page, TextEl } from '@/lib/canvas/types';
import { uid } from '@/lib/canvas/types';
import { pickPhotos } from '@/lib/printables/image-data';
import { useSync } from '@/lib/sync/manager';
import { tattooFileUri } from '@/lib/tattoos/print-html';

type Params = { id?: string; template?: string; preset?: string; w?: string; h?: string };

async function startDoc(params: Params): Promise<Doc> {
  if (params.id) {
    const saved = await loadDoc(params.id);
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
  }
  const template = TEMPLATES.find((t) => t.id === params.template);
  if (template) return template.build();
  const preset = presetById(params.preset ?? 'a4');
  if (preset) return blankDoc(preset.id);
  const w = Number(params.w) || 210;
  const h = Number(params.h) || 297;
  return blankDoc('custom', { w, h });
}

export default function CanvasEditorScreen() {
  const params = useLocalSearchParams<Params>();
  const plan = useSync().user?.plan;
  const [initial, setInitial] = useState<Doc | null>(null);
  useEffect(() => {
    // A premium template opened by link on a Free account goes to its preview and the upgrade offer.
    const tpl = params.id ? undefined : templateById(params.template);
    if (tpl?.premium && !canUsePremium(plan)) {
      router.replace(`/canvas?preview=${tpl.id}` as never);
      return;
    }
    let alive = true;
    void startDoc(params).then((doc) => alive && setInitial(doc));
    return () => {
      alive = false;
    };
    // The route's parameters are fixed for this screen's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!initial) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={Colors.light.primary} />
      </View>
    );
  }
  return <Editor initial={initial} />;
}

const LAYOUT_KEYS = ['text', 'font', 'size', 'bold', 'italic', 'lineHeight', 'letterSpacing', 'w'] as const;

function hasContent(doc: Doc) {
  return doc.pages.some((page) => page.elements.length > 0) || doc.name !== 'Untitled design';
}

function Editor({ initial }: { initial: Doc }) {
  const insets = useSafeAreaInsets();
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
  const [busy, setBusy] = useState(false);

  const [textFor, setTextFor] = useState('');
  const [codeFor, setCodeFor] = useState('');
  const [panelAsk, setPanelAsk] = useState<{ n: number; id: string; key: PanelKey }>({ n: 0, id: '', key: '' });
  const [nameOpen, setNameOpen] = useState(false);
  const [sizeOpen, setSizeOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [choice, setChoice] = useState<PrintChoice>({ mode: 'center', cutMarks: true, scope: 'all', edge: false });

  const [ghost, setGhost] = useState('');
  const drag = useSharedValue<DragState>({ x: 0, y: 0, on: false });
  const ghostStyle = useAnimatedStyle(() => {
    const d = drag.get();
    return { opacity: d.on ? 1 : 0, transform: [{ translateX: d.x - 40 }, { translateY: d.y - 110 }] };
  });

  // ---- saving -----------------------------------------------------------------------------
  const latest = useRef(doc);
  useEffect(() => {
    latest.current = doc;
  }, [doc]);
  useEffect(() => {
    if (!hasContent(doc)) return;
    const id = setTimeout(() => void saveDoc(doc), 900);
    return () => clearTimeout(id);
  }, [doc]);
  useEffect(
    () => () => {
      if (hasContent(latest.current)) void saveDoc(latest.current);
    },
    []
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
      let placed = el;
      if (el.type === 'text') placed = { ...el, h: Math.max(2, measure(el)) };
      if (at) placed = { ...placed, x: at.x - placed.w / 2, y: at.y - placed.h / 2 };
      else placed = centred(placed, doc.w, doc.h, page.elements.length);
      apply((d) => addElement(d, pi, placed));
      setTool('select');
      setSelectedId(placed.id);
      if (placed.type === 'text') setTextFor(placed.id);
    },
    [apply, doc.w, doc.h, measure, page.elements.length, pi]
  );

  const onAdd = useCallback(
    async (make: Maker) => {
      const el = await make(doc.w, doc.h);
      if (el) insert(el.type === 'image' ? { ...el, uri: keepMedia(el.uri) } : el);
    },
    [doc.w, doc.h, insert]
  );

  const onDrop = useCallback(
    async (make: Maker, absX: number, absY: number) => {
      const at = await sceneRef.current?.locate(absX, absY);
      if (!at) return;
      const el = await make(doc.w, doc.h);
      if (el) insert(el.type === 'image' ? { ...el, uri: keepMedia(el.uri) } : el, at);
    },
    [doc.w, doc.h, insert]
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
      if (el?.type === 'text') setTextFor(id);
      else if (el?.type === 'code') setCodeFor(id);
      else if (el) setPanelAsk((ask) => ({ n: ask.n + 1, id, key: el.type === 'image' ? 'photo' : el.type === 'shape' ? (el.kind === 'line' ? 'stroke' : 'fill') : 'color' }));
    },
    [page.elements]
  );

  const select = useCallback((id: string) => setSelectedId(id), []);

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
    const [photo] = await pickPhotos();
    if (!photo || selected?.type !== 'image') return;
    const aspect = photo.width > 0 && photo.height > 0 ? photo.width / photo.height : 1;
    const next: Partial<ImageEl> = { uri: keepMedia(photo.uri), tattooId: undefined, aspect };
    patchSelected(next);
  }

  async function print() {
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
    try {
      await printDesign(doc, { mode: choice.mode, cutMarks: choice.cutMarks, margin: choice.edge ? 4 : 8, pages: choice.scope === 'page' ? [pi] : undefined });
    } catch (error) {
      Alert.alert('Could not prepare the print', error instanceof Error ? error.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace('/canvas' as never);
  }

  const editing = page.elements.find((e) => e.id === textFor);
  const coding = page.elements.find((e) => e.id === codeFor);
  const preset = presetById(doc.presetId);

  return (
    <View style={styles.root}>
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
          <ToolButton icon="contrast" accessibilityLabel="Black and white print preview" active={previewBW} onPress={() => setPreviewBW((v) => !v)} />
          <Pressable accessibilityRole="button" accessibilityLabel="Print" disabled={busy} onPress={() => setPrintOpen(true)} style={styles.printBtn}>
            {busy ? <ActivityIndicator color={Colors.light.onPrimary} /> : <Ionicons name="print" size={18} color={Colors.light.onPrimary} />}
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
          onSelect={select}
          onCommit={onCommit}
          onEditText={onEditText}
          onStroke={onStroke}
        />
        <View style={styles.fab}>
          <ToolButton icon="hand-left" accessibilityLabel="Hand tool: move the page with one finger" active={hand} onPress={() => setHand((v) => !v)} />
          <ToolButton icon={viewLocked ? 'lock-closed' : 'lock-open'} accessibilityLabel={viewLocked ? 'Unlock the view' : 'Lock the view so the page cannot move'} active={viewLocked} onPress={() => setViewLocked((v) => !v)} />
          <ToolButton icon="scan" accessibilityLabel="Fit the page in view" onPress={() => sceneRef.current?.fit()} />
        </View>
        {previewBW ? (
          <View style={styles.badge} pointerEvents="none">
            <ThemedText type="caption" style={styles.badgeText}>
              Printer view
            </ThemedText>
          </View>
        ) : null}
        {doc.pages.length > 1 ? (
          <View style={styles.pageBadge} pointerEvents="none">
            <ThemedText type="caption" style={styles.badgeText}>
              Page {pi + 1} of {doc.pages.length}
            </ThemedText>
          </View>
        ) : null}
        {hand && tool !== 'draw' ? (
          <View style={styles.badge} pointerEvents="none">
            <ThemedText type="caption" style={styles.badgeText}>
              Hand: drag to move the page
            </ThemedText>
          </View>
        ) : null}
        {tool === 'draw' ? (
          <View style={styles.badge} pointerEvents="none">
            <ThemedText type="caption" style={styles.badgeText}>
              Drawing: draw on the page
            </ThemedText>
          </View>
        ) : null}
      </View>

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

      <View style={{ paddingBottom: Math.max(insets.bottom, 0), backgroundColor: Colors.light.surface }}>
        {selected && tool === 'select' ? (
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
          />
        )}
      </View>

      <TextSheet
        visible={!!editing && editing.type === 'text'}
        value={editing?.type === 'text' ? editing.text : ''}
        onClose={() => setTextFor('')}
        onDone={(text) => {
          if (editing) patchById(editing.id, { text: text.length > 0 ? text : ' ' } as Partial<El>);
          setTextFor('');
        }}
      />
      <CodeSheet
        visible={!!coding && coding.type === 'code'}
        code={coding?.type === 'code' ? coding : null}
        onClose={() => setCodeFor('')}
        onDone={(value) => {
          if (coding) patchById(coding.id, { value } as Partial<El>);
          setCodeFor('');
        }}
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
        onDone={(w, h, presetId) => {
          apply((d) => resizeDoc(d, w, h, presetId));
          setSizeOpen(false);
        }}
      />
      <PrintSheet visible={printOpen} doc={doc} choice={choice} onChange={setChoice} onPrint={() => void print()} onClose={() => setPrintOpen(false)} />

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
    loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.background },
    top: { backgroundColor: Colors.light.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.light.border },
    topRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.one, minHeight: 56, gap: 0 },
    nameBox: { flex: 1, paddingHorizontal: 6, minHeight: 44, justifyContent: 'center' },
    name: { fontFamily: BrandFonts.semibold, fontSize: 15, color: Colors.light.text },
    sub: { fontFamily: BrandFonts.regular, fontSize: 11, color: Colors.light.textSecondary },
    printBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, marginLeft: 4, marginRight: 6, borderRadius: Radius.pill, backgroundColor: Colors.light.primaryInk },
    printText: { fontFamily: BrandFonts.semibold, fontSize: 14, color: Colors.light.onPrimary },
    canvas: { flex: 1, backgroundColor: Colors.light.background, overflow: 'hidden' },
    fab: { position: 'absolute', right: 10, bottom: 10, borderRadius: Radius.lg, paddingVertical: 2, backgroundColor: Colors.light.surface, elevation: 3, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
    badge: { position: 'absolute', left: 10, top: 10, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill, backgroundColor: 'rgba(20,27,24,0.8)' },
    pageBadge: { position: 'absolute', left: 10, bottom: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill, backgroundColor: 'rgba(20,27,24,0.8)' },
    badgeText: { color: '#FFFFFF' },
    ghost: { position: 'absolute', left: 0, top: 0, minWidth: 80, maxWidth: 140, paddingHorizontal: 10, paddingVertical: 8, borderRadius: Radius.md, backgroundColor: Colors.light.primaryInk, alignItems: 'center' },
    ghostText: { fontFamily: BrandFonts.semibold, fontSize: 12, color: Colors.light.onPrimary },
  })
);

