import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import { useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Image as SvgImage, Path, Rect, Svg, Text as SvgText } from 'react-native-svg';
import { isThermalPrinterAvailable, thermalPrinter } from 'thermal-printer';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { FormActionBar, FormField, FormSection } from '@/components/form';
import { GlassCard } from '@/components/glass-card';
import { SignInCard, UsageStrip, useChargeOnce, useToolsUsage } from '@/components/pdf-tools/usage';
import { WebsiteButton } from '@/components/pdf-tools/website-link';
import { PrimaryButton } from '@/components/primary-button';
import { Segmented, ToggleRow } from '@/components/print-controls';
import { Screen, useScreenScroll } from '@/components/screen';
import { SignaturePad } from '@/components/signature-pad';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { attempt } from '@/lib/attempt';
import {
  flattenEdits,
  initialPages,
  inkPath,
  LINE_HEIGHT,
  readFormFields,
  type Annotation,
  type EditPage,
  type FormFieldInfo,
  type FormValue,
} from '@/lib/convert/pdf-edit';
import { readBytes, safeName, sharePdf, signatureDataUri, skiaTextRaster, writeFile } from '@/lib/convert/phone-files';
import { pdfInfo } from '@/lib/convert/pdf-tools';
import { choose, confirm, friendlyError, prompt, toast, withLoading } from '@/lib/dialog';
import { openPreview } from '@/lib/open-preview';
import { loadPrintSettings, nativePrintOptions } from '@/lib/printer/settings';
import { useSync } from '@/lib/sync/manager';

/**
 * Edit & sign a PDF on the phone: add text, a signature, a pen drawing or a white-out box on each page,
 * and fill the PDF's own form fields. Saving makes a new flattened PDF (shared code with the website
 * editor: src/lib/convert/pdf-edit.ts), which then prints on the Seznik printer or shares.
 *
 * Pages are drawn by the printer module's native renderer (Android PdfRenderer), the same picture the
 * print preview shows, so no WebView or pdf.js is needed on the phone. The preview is the page at
 * its true size on the paper width, centred, so: px per point = image height / page height, and the
 * page starts (image width − page width × that) / 2 from the left.
 *
 * Saving counts one "PDF save" on the first print or share of that saved file.
 */

type Tool = 'text' | 'sign' | 'draw' | 'whiteout';
type Preview = { uri: string; width: number; height: number };
type Opened = { uri: string; name: string; bytes: Uint8Array; pages: EditPage[]; fields: FormFieldInfo[] };
type Saved = { uri: string; name: string; pages: number; size: number; thumb?: string };

const TOOLS: { id: Tool; label: string; icon: AppIconName; hint: string }[] = [
  { id: 'text', label: 'Text', icon: 'text', hint: 'Tap the page where the text should start.' },
  { id: 'sign', label: 'Sign', icon: 'create', hint: 'Tap the page where your signature goes.' },
  { id: 'draw', label: 'Pen', icon: 'brush', hint: 'Draw on the page with your finger.' },
  { id: 'whiteout', label: 'White-out', icon: 'square-outline', hint: 'Drag over what should be covered on paper. The words stay inside the file; to remove them for good, use Redact in the website’s PDF tools.' },
];
const INKS = [
  { value: '#111111', label: 'Black' },
  { value: '#1d4ed8', label: 'Blue' },
  { value: '#b91c1c', label: 'Red' },
] as const;
const SIZES = { s: 10, m: 14, l: 20 } as const;

let seq = 0;
const newId = () => `m${Date.now().toString(36)}${(seq++).toString(36)}`;
const kb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

async function previewOptions() {
  return { ...nativePrintOptions(await loadPrintSettings('document')), landscape: false, mirrored: false };
}

export default function PdfEditScreen() {
  const sync = useSync();
  const usage = useToolsUsage();
  const pay = useChargeOnce(usage.charge, 'pdf_save');
  const [doc, setDoc] = useState<Opened | null>(null);
  const [page, setPage] = useState(0);
  const [previews, setPreviews] = useState<Record<number, Preview | 'error'>>({});
  const [marks, setMarks] = useState<Record<string, Annotation[]>>({});
  const [form, setForm] = useState<Record<string, FormValue>>({});
  // /pdf-tools/edit?tool=sign (the Sign PDF tool) starts with the signature tool picked.
  const { tool: asked } = useLocalSearchParams<{ tool?: string }>();
  const [tool, setTool] = useState<Tool>(asked === 'sign' ? 'sign' : 'text');
  const [ink, setInk] = useState<string>(INKS[0].value);
  const [size, setSize] = useState<keyof typeof SIZES>('m');
  const [signature, setSignature] = useState<string[]>([]);
  const [signing, setSigning] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const unsaved = !!doc && !saved && (Object.values(marks).some((m) => m.length > 0) || Object.keys(form).length > 0);

  // The phone's Back key and the header arrow ask first too, not only the Close button.
  usePreventRemove(unsaved, ({ repeat }) => {
    void confirmClose().then((ok) => {
      if (ok) repeat();
    });
  });

  if (!isThermalPrinterAvailable()) {
    return (
      <Screen title="Edit & sign PDF" eyebrow="PDF & Convert" tabBar={false}>
        <EmptyState title="Needs the Seznik app" message="Editing PDFs uses the Seznik app's page renderer. Open this in the installed app, or use the website." icon="laptop" />
        <WebsiteButton path="/pdf/edit" />
      </Screen>
    );
  }

  async function loadPreview(uri: string, index: number) {
    const r = await attempt(async () => thermalPrinter.renderPreview(uri, index, await previewOptions()));
    setPreviews((cur) => ({ ...cur, [index]: r.ok ? { uri: r.value.uri, width: r.value.width, height: r.value.height } : 'error' }));
  }

  async function open() {
    const picked = await attempt(() => DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true }));
    if (!picked.ok) {
      toast({ message: friendlyError(picked.error, 'Could not open the file picker.').message, tone: 'danger' });
      return;
    }
    const r = picked.value;
    if (r.canceled || !r.assets.length) return;
    const asset = r.assets[0];
    const read = await attempt(() =>
      withLoading('Opening the PDF…', async () => {
        const bytes = await readBytes(asset.uri);
        await pdfInfo(bytes); // refuses locked or broken files with a clear message
        const pages = await initialPages(bytes, newId);
        const fields = await attempt(() => readFormFields(bytes));
        return { uri: asset.uri, name: asset.name, bytes, pages, fields: fields.ok ? fields.value : [] };
      }),
    );
    if (!read.ok) {
      toast({ message: friendlyError(read.error, 'Could not open this PDF.').message, tone: 'danger' });
      return;
    }
    setDoc(read.value);
    setPage(0);
    setPreviews({});
    setMarks({});
    setForm({});
    setSaved(null);
    void loadPreview(read.value.uri, 0);
  }

  async function close() {
    if (unsaved && !(await confirmClose())) return;
    setDoc(null);
    setSaved(null);
  }

  function goTo(index: number) {
    if (!doc) return;
    const next = Math.max(0, Math.min(doc.pages.length - 1, index));
    setPage(next);
    const original = doc.pages[next].index ?? 0;
    if (!previews[original]) void loadPreview(doc.uri, original);
  }

  function addMark(pageId: string, mark: Annotation) {
    setMarks((cur) => ({ ...cur, [pageId]: [...(cur[pageId] ?? []), mark] }));
    setSaved(null);
  }

  function undo(pageId: string) {
    setMarks((cur) => ({ ...cur, [pageId]: (cur[pageId] ?? []).slice(0, -1) }));
    setSaved(null);
  }

  async function placeText(pageId: string, x: number, y: number) {
    const text = await prompt({ title: 'Add text', placeholder: 'Type the text', multiline: true, confirmLabel: 'Add' });
    if (!text?.trim()) return;
    addMark(pageId, { id: newId(), type: 'text', text: text.trimEnd(), sizePt: SIZES[size], color: ink, font: 'sans', x, y: Math.max(0, y - SIZES[size] * 0.6) });
  }

  function placeSignature(pageId: string, x: number, y: number, pageW: number) {
    const sig = signatureDataUri(signature, ink);
    if (!sig) {
      setSigning(true);
      return;
    }
    const w = Math.min(160, pageW * 0.4);
    const h = (w * sig.height) / sig.width;
    addMark(pageId, { id: newId(), type: 'image', src: sig.src, x: x - w / 2, y: y - h / 2, w, h });
  }

  function setField(name: string, value: FormValue) {
    setForm((cur) => ({ ...cur, [name]: value }));
    setSaved(null);
  }

  async function pickOption(field: FormFieldInfo) {
    const value = await choose<string>({ title: field.name, options: (field.options ?? []).map((o) => ({ value: o, label: o })) });
    if (value !== null) setField(field.name, field.kind === 'list' ? [value] : value);
  }

  async function save() {
    if (!doc) return;
    const base = doc.name.replace(/\.pdf$/i, '');
    const r = await attempt(() =>
      withLoading('Saving your PDF…', async () => {
        const bytes = await flattenEdits(doc.bytes, { pages: doc.pages, marks, form }, { textRaster: skiaTextRaster });
        const name = safeName(`${base} signed`);
        const uri = writeFile(bytes, name);
        const thumb = await attempt(async () => (await thermalPrinter.renderPreview(uri, 0, await previewOptions())).uri);
        return { uri, name, pages: doc.pages.length, size: bytes.length, thumb: thumb.ok ? thumb.value : undefined };
      }),
    );
    if (!r.ok) {
      toast({ message: friendlyError(r.error, 'Could not save the PDF.').message, tone: 'danger' });
      return;
    }
    setSaved(r.value);
  }

  async function print(file: Saved) {
    if (!(await pay(file.uri))) return;
    openPreview({ title: file.name.replace(/\.pdf$/, ''), kind: 'document', uri: file.uri, mimeType: 'application/pdf', pageCount: file.pages });
  }

  async function share(file: Saved) {
    if (!(await pay(file.uri))) return;
    const r = await attempt(() => sharePdf(file.uri, file.name));
    if (!r.ok) toast({ message: friendlyError(r.error).message, tone: 'danger' });
  }

  const canWork = usage.access !== 'loading';
  const current = doc ? doc.pages[page] : null;
  const preview = current ? previews[current.index ?? 0] : undefined;
  const pageMarks = current ? (marks[current.id] ?? []) : [];
  const markCount = Object.values(marks).reduce((n, m) => n + m.length, 0);
  const filled = Object.keys(form).length;

  const footer = !canWork ? undefined : !doc ? (
    <FormActionBar primary={{ label: 'Choose a PDF', icon: 'document-attach', onPress: () => void open() }} />
  ) : saved ? (
    <FormActionBar primary={{ label: 'Preview & print', icon: 'print', onPress: () => void print(saved) }} secondary={[{ label: 'Share', icon: 'share-social', onPress: () => void share(saved) }]} />
  ) : (
    <FormActionBar
      primary={{ label: 'Save PDF', icon: 'checkmark', onPress: () => void save(), disabled: markCount === 0 && filled === 0 }}
      secondary={[{ label: 'Close', icon: 'close', onPress: () => void close() }]}
    />
  );

  return (
    <Screen title="Edit & sign PDF" eyebrow="PDF & Convert" subtitle={doc ? doc.name : 'Add text, a signature or a pen mark, white-out, and fill forms.'} tabBar={false} footer={footer}>
      <UsageStrip usage={usage.usage} kind="pdf_save" />
      {usage.access === 'guest' && !doc ? <SignInCard configured={sync.configured} /> : null}

      {canWork && !doc ? (
        <GlassCard style={styles.card}>
          <AppIcon name="create" size={30} color={Colors.light.primary} />
          <ThemedText type="smallBold">Sign a form, fill in a letter, cover a mistake</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            Open a PDF from your phone. Add text and your signature, draw, white-out, or fill its form fields, then print on Seznik or share. The original file is not changed.
          </ThemedText>
          <PrimaryButton label="Choose a PDF" icon="document-attach" onPress={() => void open()} />
        </GlassCard>
      ) : null}

      {doc && saved ? (
        <GlassCard style={styles.card}>
          <View style={styles.row}>
            <AppIcon name="checkmark-circle" size={26} color={Colors.light.primary} />
            <View style={styles.flex}>
              <ThemedText type="smallBold">{saved.name}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {saved.pages} {saved.pages === 1 ? 'page' : 'pages'} · {kb(saved.size)}
              </ThemedText>
            </View>
            <PrimaryButton label="Keep editing" variant="ghost" onPress={() => setSaved(null)} />
          </View>
          {saved.thumb ? <Image source={{ uri: saved.thumb }} style={styles.thumb} contentFit="contain" /> : null}
          <ThemedText type="caption" themeColor="textSecondary">
            Printing or sharing counts as one PDF save today. Saving and looking are free.
          </ThemedText>
        </GlassCard>
      ) : null}

      {doc && current && !saved ? (
        <>
          <View style={styles.tools}>
            {TOOLS.map((t) => (
              <AnimatedPressable
                key={t.id}
                accessibilityRole="button"
                accessibilityState={{ selected: tool === t.id }}
                accessibilityLabel={t.label}
                onPress={() => {
                  setTool(t.id);
                  if (t.id === 'sign' && !signature.length) setSigning(true);
                }}
                style={[styles.tool, tool === t.id && styles.toolOn]}>
                <AppIcon name={t.icon} size={20} color={tool === t.id ? Colors.light.background : Colors.light.text} />
                <ThemedText type="caption" style={tool === t.id ? styles.toolOnText : undefined}>
                  {t.label}
                </ThemedText>
              </AnimatedPressable>
            ))}
          </View>

          <View style={styles.row}>
            {tool !== 'whiteout'
              ? INKS.map((c) => (
                  <AnimatedPressable key={c.value} accessibilityLabel={`${c.label} ink`} accessibilityState={{ selected: ink === c.value }} hitSlop={5} onPress={() => setInk(c.value)} style={[styles.swatch, ink === c.value && styles.swatchOn]}>
                    <View style={[styles.dot, { backgroundColor: c.value }]} />
                  </AnimatedPressable>
                ))
              : null}
            <View style={styles.flex} />
            {tool === 'sign' && signature.length ? <PrimaryButton label="Sign again" variant="ghost" onPress={() => setSigning(true)} /> : null}
            <AnimatedPressable accessibilityLabel="Undo the last mark on this page" disabled={!pageMarks.length} onPress={() => undo(current.id)} style={[styles.iconBtn, !pageMarks.length && styles.dim]}>
              <AppIcon name="arrow-undo" size={18} color={Colors.light.text} />
            </AnimatedPressable>
          </View>

          {tool === 'text' ? <Segmented options={[{ value: 's', label: 'Small' }, { value: 'm', label: 'Medium' }, { value: 'l', label: 'Large' }]} value={size} onChange={setSize} /> : null}

          {signing ? (
            <FormSection id="sign" title="Your signature" hint="Draw it once; tap the page to place it as many times as needed." icon="create-outline">
              <SignaturePad strokes={signature} onChange={setSignature} />
              <View style={styles.row}>
                <PrimaryButton label="Clear" icon="trash" variant="ghost" onPress={() => setSignature([])} style={styles.flex} />
                <PrimaryButton
                  label="Use it"
                  icon="checkmark"
                  variant="secondary"
                  disabled={!signature.length}
                  onPress={() => {
                    setSigning(false);
                    setTool('sign');
                  }}
                  style={styles.flex}
                />
              </View>
            </FormSection>
          ) : (
            <ThemedText type="caption" themeColor="textSecondary">
              {TOOLS.find((t) => t.id === tool)?.hint}
            </ThemedText>
          )}

          <PageCanvas
            key={current.id}
            page={current}
            preview={preview}
            marks={pageMarks}
            tool={signing ? null : tool}
            ink={ink}
            onTap={(x, y) => {
              if (tool === 'text') void placeText(current.id, x, y);
              else if (tool === 'sign') placeSignature(current.id, x, y, current.width);
            }}
            onMark={(m) => addMark(current.id, m)}
          />

          {doc.pages.length > 1 ? (
            <View style={styles.row}>
              <AnimatedPressable accessibilityLabel="Previous page" disabled={page === 0} onPress={() => goTo(page - 1)} style={[styles.iconBtn, page === 0 && styles.dim]}>
                <AppIcon name="chevron-back" size={20} color={Colors.light.text} />
              </AnimatedPressable>
              <ThemedText type="smallBold" style={styles.pageLabel}>
                Page {page + 1} of {doc.pages.length}
              </ThemedText>
              <AnimatedPressable accessibilityLabel="Next page" disabled={page === doc.pages.length - 1} onPress={() => goTo(page + 1)} style={[styles.iconBtn, page === doc.pages.length - 1 && styles.dim]}>
                <AppIcon name="chevron-forward" size={20} color={Colors.light.text} />
              </AnimatedPressable>
            </View>
          ) : null}

          {doc.fields.length ? (
            <FormSection id="form" title={`Form fields (${doc.fields.length})`} hint="Filled values show in the saved PDF." icon="list-outline">
              {doc.fields.map((f) => {
                const value = form[f.name] ?? f.value;
                if (f.readOnly) return null;
                if (f.kind === 'text') return <FormField key={f.name} label={f.name} value={String(value ?? '')} onChangeText={(t) => setField(f.name, t)} kind={f.multiline ? 'multiline' : 'text'} />;
                if (f.kind === 'checkbox') return <ToggleRow key={f.name} title={f.name} value={value === true} onChange={(v) => setField(f.name, v)} />;
                const shown = Array.isArray(value) ? value.join(', ') : String(value || 'Choose');
                return (
                  <View key={f.name} style={styles.row}>
                    <ThemedText type="small" style={styles.flex} numberOfLines={1}>
                      {f.name}
                    </ThemedText>
                    <PrimaryButton label={shown} variant="secondary" onPress={() => void pickOption(f)} />
                  </View>
                );
              })}
            </FormSection>
          ) : null}

          <ThemedText type="caption" themeColor="textSecondary" style={styles.note}>
            The page shows in black and white, as it prints. The saved PDF keeps the original colours and selectable text. To turn, reorder or remove pages, use Organise pages.
          </ThemedText>
        </>
      ) : null}
    </Screen>
  );
}

function confirmClose() {
  return confirm({ title: 'Close this PDF?', message: 'Your marks are not saved yet.', confirmLabel: 'Close', cancelLabel: 'Keep editing', tone: 'danger' });
}

type Drag = { stroke: [number, number][]; box: { x0: number; y0: number; x1: number; y1: number } | null };

/** What the finger has drawn so far: one drag at a time, read once when it ends (state only holds what is on screen). */
const drag = (() => {
  let now: Drag = { stroke: [], box: null };
  return {
    start(ink: boolean, x: number, y: number) {
      now = ink ? { stroke: [[x, y]], box: null } : { stroke: [], box: { x0: x, y0: y, x1: x, y1: y } };
      return now;
    },
    move(x: number, y: number) {
      now = now.box ? { stroke: [], box: { ...now.box, x1: x, y1: y } } : { stroke: [...now.stroke, [x, y]], box: null };
      return now;
    },
    end() {
      const done = now;
      now = { stroke: [], box: null };
      return done;
    },
  };
})();

/** One page with its marks; taps and drags arrive in points, top-left origin. */
function PageCanvas({
  page,
  preview,
  marks,
  tool,
  ink,
  onTap,
  onMark,
}: {
  page: EditPage;
  preview: Preview | 'error' | undefined;
  marks: Annotation[];
  tool: Tool | null;
  ink: string;
  onTap: (x: number, y: number) => void;
  onMark: (mark: Annotation) => void;
}) {
  const [width, setWidth] = useState(0);
  const [stroke, setStroke] = useState<[number, number][]>([]);
  const [box, setBox] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  // Drawing up or down must draw, not scroll the page.
  const { holdScroll } = useScreenScroll();
  useEffect(() => () => holdScroll(false), [holdScroll]);

  const image = preview && preview !== 'error' ? preview : null;
  // The image is the page at its true size, centred on the paper width (see the note at the top).
  const pxPerPt = image ? image.height / page.height : 0;
  const left = image ? (image.width - page.width * pxPerPt) / 2 : 0;
  const shown = image ? width / image.width : 0; // screen px per image px
  const k = image ? pxPerPt * shown : width / page.width; // screen px per point
  const frameH = image ? image.height * shown : page.height * k;
  const pageLeft = image ? left * shown : 0;

  const toPt = (x: number, y: number): [number, number] => [Math.round((x / k) * 10) / 10, Math.round((y / k) * 10) / 10];

  const tap = Gesture.Tap()
    .runOnJS(true)
    .enabled(tool === 'text' || tool === 'sign')
    .onEnd((e, ok) => {
      if (ok) onTap(...toPt(e.x, e.y));
    });

  const pan = Gesture.Pan()
    .runOnJS(true)
    .enabled(tool === 'draw' || tool === 'whiteout')
    .minDistance(0)
    .onBegin((e) => {
      holdScroll(true);
      const [x, y] = toPt(e.x, e.y);
      const now = drag.start(tool === 'draw', x, y);
      setStroke(now.stroke);
      setBox(now.box);
    })
    .onUpdate((e) => {
      const [x, y] = toPt(e.x, e.y);
      const now = drag.move(x, y);
      setStroke(now.stroke);
      setBox(now.box);
    })
    .onFinalize(() => {
      holdScroll(false);
      const { stroke: s, box: b } = drag.end();
      setStroke([]);
      setBox(null);
      if (s.length) onMark({ id: newId(), type: 'ink', strokes: [s.length > 1 ? s : [s[0], [s[0][0] + 0.5, s[0][1] + 0.5]]], color: ink, width: 2 });
      if (b && Math.abs(b.x1 - b.x0) > 3 && Math.abs(b.y1 - b.y0) > 3) {
        onMark({ id: newId(), type: 'whiteout', x: Math.min(b.x0, b.x1), y: Math.min(b.y0, b.y1), w: Math.abs(b.x1 - b.x0), h: Math.abs(b.y1 - b.y0) });
      }
    });

  function onLayout(e: LayoutChangeEvent) {
    setWidth(e.nativeEvent.layout.width);
  }

  const live: Annotation[] = [
    ...marks,
    ...(stroke.length ? [{ id: 'live', type: 'ink' as const, strokes: [stroke], color: ink, width: 2 }] : []),
    ...(box ? [{ id: 'live', type: 'whiteout' as const, x: Math.min(box.x0, box.x1), y: Math.min(box.y0, box.y1), w: Math.abs(box.x1 - box.x0), h: Math.abs(box.y1 - box.y0) }] : []),
  ];

  return (
    <View style={styles.frame} onLayout={onLayout}>
      {width > 0 ? (
        <View style={{ height: frameH }}>
          {image ? <Image source={{ uri: image.uri }} style={StyleSheet.absoluteFill} contentFit="fill" /> : null}
          {preview === 'error' ? (
            <View style={styles.noPreview} pointerEvents="none">
              <ThemedText type="caption" themeColor="textSecondary">
                This page could not be drawn, but you can still mark it.
              </ThemedText>
            </View>
          ) : null}
          {preview === undefined ? (
            <View style={styles.noPreview} pointerEvents="none">
              <ThemedText type="caption" themeColor="textSecondary">
                Drawing the page…
              </ThemedText>
            </View>
          ) : null}
          <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
            <View style={{ position: 'absolute', left: pageLeft, top: 0, width: page.width * k, height: page.height * k }} accessibilityLabel="Page. Tap or draw to add marks.">
              <Svg width="100%" height="100%" viewBox={`0 0 ${page.width} ${page.height}`}>
                {live.map((a) => (
                  <MarkShape key={a.id} mark={a} />
                ))}
              </Svg>
            </View>
          </GestureDetector>
        </View>
      ) : null}
    </View>
  );
}

function MarkShape({ mark: a }: { mark: Annotation }) {
  switch (a.type) {
    case 'whiteout':
      return <Rect x={a.x} y={a.y} width={a.w} height={a.h} fill="#ffffff" stroke="#94a3b8" strokeWidth={0.6} strokeDasharray="3 2" />;
    case 'ink':
      return <Path d={inkPath(a.strokes)} stroke={a.color} strokeWidth={a.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
    case 'image':
      return <SvgImage x={a.x} y={a.y} width={a.w} height={a.h} href={a.src} preserveAspectRatio="none" />;
    case 'text':
      return (
        <>
          {a.text.split('\n').map((line, i) => (
            <SvgText key={i} x={a.x} y={a.y + a.sizePt * (0.95 + i * LINE_HEIGHT)} fontSize={a.sizePt} fill={a.color} fontFamily="sans-serif" fontWeight={a.bold ? 'bold' : 'normal'}>
              {line}
            </SvgText>
          ))}
        </>
      );
    default:
      return null;
  }
}

const styles = themedStyles(() =>
  StyleSheet.create({
    card: { gap: Spacing.three, padding: Spacing.three },
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
    flex: { flex: 1, minWidth: 0 },
    thumb: { width: '100%', aspectRatio: 1 / 1.414, borderRadius: 8, backgroundColor: Colors.light.paper },
    tools: { flexDirection: 'row', gap: Spacing.two },
    tool: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 8, borderRadius: 12, backgroundColor: Colors.light.backgroundElement },
    toolOn: { backgroundColor: Colors.light.text },
    toolOnText: { color: Colors.light.background },
    swatch: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
    swatchOn: { borderColor: Colors.light.text },
    dot: { width: 22, height: 22, borderRadius: 11 },
    iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.backgroundElement },
    dim: { opacity: 0.35 },
    frame: { width: '100%', borderRadius: 6, overflow: 'hidden', backgroundColor: '#ffffff', borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.light.muted },
    noPreview: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: Spacing.three },
    pageLabel: { flex: 1, textAlign: 'center' },
    note: { marginTop: Spacing.two },
  }),
);
