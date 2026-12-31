import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import { useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isThermalPrinterAvailable, thermalPrinter, vision, type OcrScript } from 'thermal-printer';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ToolButton, TypeBar } from '@/components/canvas/ui';
import { EmptyState } from '@/components/empty-state';
import { FormActionBar } from '@/components/form';
import { GlassCard } from '@/components/glass-card';
import { COLORS, HIGHLIGHTS, LineBar, PenBar, SelectionBar, Strip, type LineDraft } from '@/components/pdf-editor/bars';
import { FormSheet, SignSheet } from '@/components/pdf-editor/sheets';
import { bringIntoView, PdfStage, placePage, type PageLine, type Preview, type Size, type Tool, type View2 } from '@/components/pdf-editor/stage';
import { UsageStrip, useChargeOnce, useToolsUsage } from '@/components/pdf-tools/usage';
import { WebsiteButton } from '@/components/pdf-tools/website-link';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { StoryIcon } from '@/components/story-icon';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { attempt } from '@/lib/attempt';
import { canRedo, canUndo, commit, makeHistory, redo, undo, type History } from '@/lib/canvas/history';
import { boxOf, flattenEdits, initialPages, moveAnnotation, previewEdits, readFormFields, rotateMarksClockwise, textKey, type Annotation, type EditPage, type FormFieldInfo, type FormValue } from '@/lib/convert/pdf-edit';
import { addPageNumbers, copyToEveryPage, landingSpot, restack, STAMPS, stampWidth, turnBox } from '@/lib/convert/pdf-marks';
import { addTextLayer, type LayerWord } from '@/lib/convert/pdf-pages';
import { readPdfText, type PdfTextLine, type TextEdit } from '@/lib/convert/pdf-text';
import { pdfInfo } from '@/lib/convert/pdf-tools';
import { saveFileToPhone } from '@/lib/extract/save';
import { imageDataUri, readBytes, safeName, sharePdf, signatureDataUri, skiaTextRaster, writeFile } from '@/lib/convert/phone-files';
import { choose, confirm, friendlyError, toast, withLoading } from '@/lib/dialog';
import { openPreview } from '@/lib/open-preview';
import { pickPhotos } from '@/lib/printables/image-data';
import { loadPrintSettings, nativePrintOptions } from '@/lib/printer/settings';
import { loadSignature, saveSignature } from '@/lib/signature-store';

/**
 * Edit & sign a PDF on the phone, full screen. Everything added lands on the page straight away, already
 * selected: drag it, pull a corner to resize it, or change it in the bar below. Words the PDF already has are
 * changed by tapping them. Saving makes a new flattened PDF with the code the website editor uses
 * (src/lib/convert/pdf-edit.ts), which then prints on the Seznik printer or shares.
 *
 * Pages are drawn by the printer module's native renderer (Android PdfRenderer), the same picture the print
 * preview shows: the page at its true size on the paper width, centred. The stage crops it back to the page.
 *
 * Saving counts one "PDF save" on the first print or share of that saved file.
 */

type Opened = { uri: string; name: string; bytes: Uint8Array; fields: FormFieldInfo[] };
type Edits = { pages: EditPage[]; marks: Record<string, Annotation[]>; form: Record<string, FormValue>; text: Record<string, TextEdit> };
type Saved = { uri: string; name: string; pages: number; size: number; thumb?: string };
type Insert = 'text' | 'sign' | 'image' | 'stamp' | 'tick' | 'date' | 'note' | 'rect' | 'ellipse' | 'line' | 'arrow' | 'whiteout' | 'numbers';

const PENS: { id: Tool; label: string; icon: AppIconName; hint: string }[] = [
  { id: 'highlight', label: 'Highlight', icon: 'highlighter', hint: 'Slide a finger across the words to highlight.' },
  { id: 'underline', label: 'Underline', icon: 'penLine', hint: 'Slide a finger across the words to underline.' },
  { id: 'strikeout', label: 'Strike out', icon: 'remove', hint: 'Slide a finger across the words to strike out.' },
  { id: 'draw', label: 'Pen', icon: 'brush', hint: 'Draw on the page. Two fingers zoom.' },
];
const INSERTS: { id: Insert; label: string; icon: AppIconName }[] = [
  { id: 'text', label: 'Text', icon: 'text' },
  { id: 'sign', label: 'Sign', icon: 'signature' },
  { id: 'image', label: 'Image', icon: 'image' },
  { id: 'stamp', label: 'Stamp', icon: 'stamp' },
  { id: 'tick', label: 'Tick', icon: 'check' },
  { id: 'date', label: 'Date', icon: 'calendar' },
  { id: 'note', label: 'Note', icon: 'notebookPen' },
  { id: 'whiteout', label: 'White-out', icon: 'eraser' },
];
const SHAPES: { id: Insert; label: string; icon: AppIconName }[] = [
  { id: 'rect', label: 'Box', icon: 'square' },
  { id: 'ellipse', label: 'Circle', icon: 'circle' },
  { id: 'line', label: 'Line', icon: 'remove' },
  { id: 'arrow', label: 'Arrow', icon: 'arrow-forward' },
  { id: 'numbers', label: 'Page no.', icon: 'pageNumber' },
];
const NO_EDITS: Edits = { pages: [], marks: {}, form: {}, text: {} };
const START: View2 = { s: 1, x: 0, y: 0 };

let seq = 0;
const newId = () => `m${Date.now().toString(36)}${(seq++).toString(36)}`;
const kb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
const today = () => {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

/** Which picture of each page was asked for last, so a slow older one never replaces a newer one. */
const wanted: Record<number, string> = {};

/** A page picture depends on the words changed on it and on the filled form. */
function pictureKey(edits: Edits, index: number) {
  const words = Object.values(edits.text).filter((t) => t.page === index);
  return words.length || Object.keys(edits.form).length ? JSON.stringify([words, edits.form]) : '';
}

async function previewOptions() {
  return { ...nativePrintOptions(await loadPrintSettings('document')), landscape: false, mirrored: false };
}

export default function PdfEditScreen() {
  const insets = useSafeAreaInsets();
  const usage = useToolsUsage('edit');
  const pay = useChargeOnce(usage.charge, 'pdf_save');
  // /pdf-tools/edit?tool=sign (the Sign PDF tool) opens the signature pad first.
  const { tool: asked } = useLocalSearchParams<{ tool?: string }>();

  const [doc, setDoc] = useState<Opened | null>(null);
  const [hist, setHist] = useState<History<Edits>>(() => makeHistory(NO_EDITS));
  const [page, setPage] = useState(0);
  const [previews, setPreviews] = useState<Record<number, (Preview & { key: string }) | 'error'>>({});
  /** The PDF's own lines by original page, read when a page is opened. */
  const [lines, setLines] = useState<Record<number, PdfTextLine[]>>({});
  const [saved, setSaved] = useState<Saved | null>(null);

  const [tool, setTool] = useState<Tool>('edit');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [openLine, setOpenLine] = useState<{ line: PageLine; draft: LineDraft } | null>(null);
  const [color, setColor] = useState(COLORS[0]);
  const [marker, setMarker] = useState(HIGHLIGHTS[0]);
  const [penWidth, setPenWidth] = useState(2);

  const [size, setSize] = useState<Size>({ w: 0, h: 0 });
  const [view, setView] = useState<View2>(START);
  const [keyboard, setKeyboard] = useState(0);

  const [signature, setSignature] = useState<string[]>([]);
  const [signColor, setSignColor] = useState(COLORS[0]);
  const [signing, setSigning] = useState(false);
  const [filling, setFilling] = useState(false);

  const edits = hist.present;
  const unsaved = !!doc && !saved && canUndo(hist);

  useEffect(() => {
    let here = true;
    void loadSignature().then((s) => {
      if (here) setSignature(s);
    });
    // The window does not resize for the keyboard (edge to edge): the bars are lifted by its height, which
    // is counted from the top of the phone's own navigation bar.
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboard(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => {
      here = false;
      show.remove();
      hide.remove();
    };
  }, []);

  // The phone's Back key asks first too, not only the Close button.
  usePreventRemove(!!doc && !saved, ({ repeat }) => {
    if (selectedId || openLine || (tool !== 'edit' && tool !== 'select')) {
      settle();
      setTool('edit');
      return;
    }
    if (!unsaved) {
      repeat();
      return;
    }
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

  const current = edits.pages[page] as EditPage | undefined;
  const marks = current ? (edits.marks[current.id] ?? []) : [];
  const selected = marks.find((m) => m.id === selectedId) ?? null;
  const ownLines = current?.index != null ? lines[current.index] : undefined;
  const shownLines: PageLine[] | undefined = current ? ownLines?.map((l) => ({ ...l, shown: turnBox(l, ...flatSize(current), current.rotate) })) : undefined;

  /* ---------------------------------------------------------------- pictures and words of a page */

  async function drawPage(from: Opened, next: Edits, index: number | null) {
    if (index === null) return;
    const key = pictureKey(next, index);
    const have = previews[index];
    if (have && have !== 'error' && have.key === key) return;
    wanted[index] = key;
    const r = await attempt(async () => {
      const uri = key ? writeFile(await previewEdits(from.bytes, { form: next.form, text: next.text }, skiaTextRaster), safeName(`edit-preview-${newId()}`)) : from.uri;
      return thermalPrinter.renderPreview(uri, index, await previewOptions());
    });
    if (wanted[index] !== key) return;
    setPreviews((cur) => ({ ...cur, [index]: r.ok ? { uri: r.value.uri, width: r.value.width, height: r.value.height, key } : 'error' }));
  }

  async function readLines(bytes: Uint8Array, index: number) {
    const r = await attempt(() => readPdfText(bytes, index));
    setLines((cur) => ({ ...cur, [index]: r.ok ? r.value : [] }));
  }

  /** Reads the words of a scanned page, so they can be changed like typed ones. */
  async function readScan(index: number) {
    if (!doc) return;
    const script = await choose<OcrScript>({ title: 'Language on the scan', options: [{ value: 'latin', label: 'English' }, { value: 'devanagari', label: 'Hindi and English' }] });
    if (!script) return;
    const r = await attempt(() =>
      withLoading('Reading the page…', async () => {
        const read = await vision.recognizeText(doc.uri, { script, page: index });
        const { pageCount } = await pdfInfo(doc.bytes);
        const words: LayerWord[] = [];
        for (const block of read.blocks) for (const l of block.lines) for (const w of l.words) words.push({ text: w.text, x: w.box[0] / read.width, y: w.box[1] / read.height, w: w.box[2] / read.width, h: w.box[3] / read.height });
        const pages: (LayerWord[] | null)[] = Array.from({ length: pageCount }, () => null);
        pages[index] = words;
        return addTextLayer(doc.bytes, pages);
      }),
    );
    if (!r.ok || !r.value.words) {
      toast({ message: r.ok ? 'No words could be read on this page. Use White-out and Text instead.' : friendlyError(r.error, 'Could not read this page.').message, tone: 'danger' });
      return;
    }
    setDoc({ ...doc, bytes: r.value.bytes });
    await readLines(r.value.bytes, index);
  }

  /* ---------------------------------------------------------------- changes */

  /** One change = one undo step; the same `key` in a row (typing, a slider) stays one step. */
  function change(make: (e: Edits) => Edits, key = '') {
    setHist((h) => commit(h, make(h.present), key));
  }

  function changeMarks(make: (m: Annotation[]) => Annotation[], key = '') {
    if (!current) return;
    const id = current.id;
    change((e) => ({ ...e, marks: { ...e.marks, [id]: make(e.marks[id] ?? []) } }), key);
  }

  function step(to: History<Edits>) {
    if (!doc) return;
    settle();
    setHist(to);
    const next = to.present;
    const at = Math.min(page, next.pages.length - 1);
    setPage(at);
    void drawPage(doc, next, next.pages[at].index);
  }

  /** Ends typing and closes what is open. A text left empty is taken away. */
  function settle() {
    if (typing && selected?.type === 'text' && !selected.text.trim()) changeMarks((m) => m.filter((a) => a.id !== selected.id), `type:${selected.id}`);
    setTyping(false);
    setSelectedId(null);
    setOpenLine(null);
    Keyboard.dismiss();
  }

  function select(id: string | null) {
    if (id !== selectedId || openLine) settle();
    setSelectedId(id);
  }

  function pickTool(next: Tool) {
    settle();
    setTool(next);
  }

  /* ---------------------------------------------------------------- putting things on the page */

  /** Puts a new item in the middle of what is on screen, on free paper, and selects it. */
  function land(mark: Annotation, at?: { x: number; y: number }) {
    if (!current) return;
    settle();
    const b = boxOf(mark);
    let spot = at ? { x: at.x, y: at.y - b.h / 2 } : null;
    if (!spot) {
      const { k, left, top } = placePage(current, size, view);
      const middle = { x: Math.max(0, Math.min(current.width, (size.w / 2 - left) / k)), y: Math.max(0, Math.min(current.height, (size.h / 2 - top) / k)) };
      spot = landingSpot(b.w, b.h, middle, current, marks.map(boxOf), (shownLines ?? []).map((l) => l.shown));
    }
    const placed = moveAnnotation(mark, spot.x - b.x, spot.y - b.y);
    changeMarks((m) => [...m, placed], `type:${mark.id}`);
    if (tool !== 'edit' && tool !== 'select') setTool('edit');
    setSelectedId(mark.id);
    setView(bringIntoView(current, size, view, boxOf(placed)));
  }

  function write(text: string, more: { bg?: string; color?: string } = {}, at?: { x: number; y: number }) {
    land({ id: newId(), type: 'text', text, x: 0, y: 0, sizePt: 14, color, font: 'sans', ...more }, at);
    if (!text) setTyping(true);
  }

  function landSignature(strokes: string[]) {
    if (!current) return;
    const sig = signatureDataUri(strokes, signColor);
    if (!sig) {
      setSigning(true);
      return;
    }
    const w = Math.min(150, current.width * 0.4);
    land({ id: newId(), type: 'image', sign: true, src: sig.src, x: 0, y: 0, w, h: (w * sig.height) / sig.width });
  }

  async function landPhoto() {
    if (!current) return;
    const r = await attempt(async () => {
      const [photo] = await pickPhotos();
      return photo ? withLoading('Adding the picture…', () => imageDataUri(photo.uri)) : null;
    });
    if (!r.ok) {
      toast({ message: friendlyError(r.error, 'Could not add this picture.').message, tone: 'danger' });
      return;
    }
    if (!r.value) return;
    const img = r.value;
    const w = Math.min(200, current.width * 0.8, (current.height * 0.7 * img.width) / img.height);
    land({ id: newId(), type: 'image', src: img.src, x: 0, y: 0, w, h: (w * img.height) / img.width });
  }

  function insert(id: Insert) {
    const box = { x: 0, y: 0 };
    if (id === 'text') write('');
    else if (id === 'note') write('', { bg: '#fff3a3', color: '#111111' });
    else if (id === 'date') write(today());
    else if (id === 'sign') landSignature(signature);
    else if (id === 'image') void landPhoto();
    else if (id === 'stamp') land({ id: newId(), type: 'stamp', text: STAMPS[0].text, color: STAMPS[0].color, ...box, w: stampWidth(STAMPS[0].text), h: 34 });
    else if (id === 'tick') land({ id: newId(), type: 'symbol', kind: 'tick', color, ...box, w: 18, h: 18 });
    else if (id === 'rect' || id === 'ellipse') land({ id: newId(), type: id, ...box, w: 150, h: 80, stroke: color, fill: null, width: 1.5 });
    else if (id === 'line' || id === 'arrow') land({ id: newId(), type: id, x1: 0, y1: 0, x2: 150, y2: 0, color, width: 1.5 });
    else if (id === 'whiteout') land({ id: newId(), type: 'whiteout', ...box, w: 150, h: 20 });
    else {
      settle();
      change((e) => ({ ...e, ...addPageNumbers(e, newId), text: e.text }));
      toast({ message: `Page numbers added to ${edits.pages.length} ${edits.pages.length === 1 ? 'page' : 'pages'}. Tap one to change it.` });
    }
  }

  /* ---------------------------------------------------------------- the PDF's own words */

  function pickLine(line: PageLine) {
    settle();
    const done = edits.text[textKey({ page: line.page, line: line.id })];
    setOpenLine({ line, draft: { text: done?.text ?? line.text, sizePt: done?.sizePt ?? line.sizePt, color: done?.color ?? line.color, bold: done?.bold ?? line.bold } });
  }

  function applyLine(line: PageLine, draft: LineDraft) {
    if (!doc) return;
    const key = textKey({ page: line.page, line: line.id });
    const text = { ...edits.text };
    delete text[key];
    if (draft.text !== line.text || draft.sizePt !== line.sizePt || draft.color !== line.color || draft.bold !== line.bold) {
      const edit: TextEdit = { page: line.page, line: line.id, text: draft.text.replace(/\s*\n\s*/g, ' ') };
      if (draft.sizePt !== line.sizePt) edit.sizePt = draft.sizePt;
      if (draft.color !== line.color) edit.color = draft.color;
      if (draft.bold !== line.bold) edit.bold = draft.bold;
      text[key] = edit;
    }
    settle();
    change((e) => ({ ...e, text }));
    void drawPage(doc, { ...edits, text }, line.page);
  }

  /* ---------------------------------------------------------------- pages */

  function goTo(next: number, from: Edits = edits, source: Opened | null = doc) {
    if (!source) return;
    const at = Math.max(0, Math.min(from.pages.length - 1, next));
    settle();
    setPage(at);
    setView(START);
    const index = from.pages[at].index;
    void drawPage(source, from, index);
    if (index !== null && !lines[index]) void readLines(source.bytes, index);
  }

  async function pageActions() {
    if (!current) return;
    settle();
    const many = edits.pages.length > 1;
    const pick = await choose<'turn' | 'blank' | 'earlier' | 'later' | 'delete'>({
      title: `Page ${page + 1} of ${edits.pages.length}`,
      options: [
        { value: 'turn', label: 'Turn the page' },
        { value: 'blank', label: 'Add a blank page after it' },
        ...(page > 0 ? [{ value: 'earlier' as const, label: 'Move it earlier' }] : []),
        ...(page < edits.pages.length - 1 ? [{ value: 'later' as const, label: 'Move it later' }] : []),
        ...(many ? [{ value: 'delete' as const, label: 'Delete this page' }] : []),
      ],
    });
    if (!pick) return;
    const pages = [...edits.pages];
    let at = page;
    let next: Edits = edits;
    if (pick === 'turn') {
      pages[page] = { ...current, rotate: (current.rotate + 90) % 360, width: current.height, height: current.width };
      next = { ...edits, pages, marks: { ...edits.marks, [current.id]: rotateMarksClockwise(marks, current.width, current.height) } };
    } else if (pick === 'blank') {
      pages.splice(page + 1, 0, { id: newId(), index: null, rotate: 0, width: current.width, height: current.height });
      at = page + 1;
      next = { ...edits, pages };
    } else if (pick === 'delete') {
      pages.splice(page, 1);
      at = Math.min(page, pages.length - 1);
      next = { ...edits, pages };
    } else {
      at = pick === 'earlier' ? page - 1 : page + 1;
      pages.splice(at, 0, ...pages.splice(page, 1));
      next = { ...edits, pages };
    }
    change(() => next);
    goTo(at, next);
  }

  /* ---------------------------------------------------------------- open, save, print */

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
        return { opened: { uri: asset.uri, name: asset.name, bytes, fields: fields.ok ? fields.value.filter((f) => !f.readOnly) : [] }, pages };
      }),
    );
    if (!read.ok) {
      toast({ message: friendlyError(read.error, 'Could not open this PDF.').message, tone: 'danger' });
      return;
    }
    const { opened, pages } = read.value;
    const start: Edits = { ...NO_EDITS, pages };
    setDoc(opened);
    setHist(makeHistory(start));
    setPreviews({});
    setLines({});
    setPage(0);
    setView(START);
    setTool('edit');
    setSelectedId(null);
    setOpenLine(null);
    setTyping(false);
    setSaved(null);
    const index = pages[0].index ?? 0;
    wanted[index] = '';
    const first = await attempt(async () => thermalPrinter.renderPreview(opened.uri, index, await previewOptions()));
    setPreviews({ [index]: first.ok ? { uri: first.value.uri, width: first.value.width, height: first.value.height, key: '' } : 'error' });
    void readLines(opened.bytes, index);
    if (asked === 'sign') setSigning(true);
    else if (opened.fields.length) setFilling(true);
  }

  async function close() {
    if (unsaved && !(await confirmClose())) return;
    settle();
    setDoc(null);
    setSaved(null);
  }

  async function save() {
    if (!doc) return;
    settle();
    // The state above is one step behind when an empty text was just taken away, so leave empty texts out here too.
    const clean = Object.fromEntries(Object.entries(edits.marks).map(([id, m]) => [id, m.filter((a) => a.type !== 'text' || a.text.trim())]));
    const base = doc.name.replace(/\.pdf$/i, '');
    const r = await attempt(() =>
      withLoading('Saving your PDF…', async () => {
        const bytes = await flattenEdits(doc.bytes, { ...edits, marks: clean }, { textRaster: skiaTextRaster });
        const name = safeName(`${base} edited`);
        const uri = writeFile(bytes, name);
        const thumb = await attempt(async () => (await thermalPrinter.renderPreview(uri, 0, await previewOptions())).uri);
        return { uri, name, pages: edits.pages.length, size: bytes.length, thumb: thumb.ok ? thumb.value : undefined };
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

  async function saveCopy(file: Saved) {
    if (!(await pay(file.uri))) return;
    const r = await attempt(() => saveFileToPhone(file.uri, file.name, 'application/pdf'));
    if (!r.ok) toast({ message: friendlyError(r.error).message, tone: 'danger' });
    else if (r.value) toast({ message: `Saved in ${r.value}`, tone: 'success' });
  }

  async function share(file: Saved) {
    if (!(await pay(file.uri))) return;
    const r = await attempt(() => sharePdf(file.uri, file.name));
    if (!r.ok) toast({ message: friendlyError(r.error).message, tone: 'danger' });
  }

  function setField(name: string, value: FormValue) {
    change((e) => ({ ...e, form: { ...e.form, [name]: value } }), `form:${name}`);
  }

  const canWork = usage.access !== 'loading';

  /* ---------------------------------------------------------------- before opening, and after saving */

  if (!doc || !current || saved) {
    const footer = !canWork ? undefined : saved ? (
      <FormActionBar primary={{ label: 'Preview & print', icon: 'print', onPress: () => void print(saved) }} secondary={[{ label: 'Save', icon: 'save', onPress: () => void saveCopy(saved) }, { label: 'Share', icon: 'share-social', onPress: () => void share(saved) }]} />
    ) : (
      <FormActionBar primary={{ label: 'Choose a PDF', icon: 'document-attach', onPress: () => void open() }} />
    );
    return (
      <Screen title="Edit & sign PDF" eyebrow="PDF & Convert" subtitle={saved ? 'Your edited PDF is ready.' : 'Change the words, sign, stamp, highlight and fill forms.'} tabBar={false} footer={footer}>
        <UsageStrip usage={usage.usage} kind="pdf_save" />
        {saved ? (
          <GlassCard style={styles.card}>
            <View style={styles.row}>
              <AppIcon name="checkmark-circle" size={26} color={Colors.light.primary} />
              <View style={styles.grow}>
                <ThemedText type="smallBold">{saved.name}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {saved.pages} {saved.pages === 1 ? 'page' : 'pages'} · {kb(saved.size)}
                </ThemedText>
              </View>
              <PrimaryButton label="Keep editing" variant="ghost" compact onPress={() => setSaved(null)} />
            </View>
            {saved.thumb ? <Image source={{ uri: saved.thumb }} style={styles.thumb} contentFit="contain" /> : null}
            <ThemedText type="caption" themeColor="textSecondary">
              Printing or sharing counts as one PDF save today. Saving and looking are free.
            </ThemedText>
          </GlassCard>
        ) : canWork ? (
          <GlassCard style={styles.card}>
            <StoryIcon name="edit" size={64} />
            <ThemedText type="smallBold">Open a PDF and change anything on it</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              Tap any words to retype them. Add text, your signature, pictures, stamps, ticks and dates: each one lands on the page, ready to drag and resize. Your original file is not changed.
            </ThemedText>
          </GlassCard>
        ) : null}
      </Screen>
    );
  }

  /* ---------------------------------------------------------------- the editor */

  const pen = PENS.find((t) => t.id === tool);
  const onPage = current.index;
  const scanned = onPage !== null && ownLines?.length === 0 && tool === 'edit' && !selected;

  let bar;
  if (openLine) {
    bar = (
      <LineBar
        draft={openLine.draft}
        onDraft={(draft) => setOpenLine({ ...openLine, draft })}
        onApply={() => applyLine(openLine.line, openLine.draft)}
        onRemove={() => applyLine(openLine.line, { ...openLine.draft, text: '' })}
        onClose={settle}
      />
    );
  } else if (selected?.type === 'text' && typing) {
    bar = <TypeBar value={selected.text} onText={(text) => changeMarks((m) => m.map((a) => (a.id === selected.id ? ({ ...a, text } as Annotation) : a)), `type:${selected.id}`)} onDone={finishTyping} />;
  } else if (selected) {
    bar = (
      <SelectionBar
        key={selected.id}
        mark={selected}
        pages={edits.pages.length}
        onChange={(mark, key) => changeMarks((m) => m.map((a) => (a.id === mark.id ? mark : a)), key)}
        onRetype={() => setTyping(true)}
        onCopy={() => {
          const copy = { ...moveAnnotation(selected, 14, 14), id: newId() };
          changeMarks((m) => [...m, copy]);
          setSelectedId(copy.id);
        }}
        onEveryPage={() => {
          change((e) => ({ ...e, marks: copyToEveryPage(e, current.id, selected, boxOf(selected), moveAnnotation, newId).marks }));
          toast({ message: `Copied to all ${edits.pages.length} pages.` });
        }}
        onOrder={(to) => changeMarks((m) => restack(m, selected.id, to))}
        onNewSign={() => {
          changeMarks((m) => m.filter((a) => a.id !== selected.id));
          setSelectedId(null);
          setSigning(true);
        }}
        onDelete={() => {
          changeMarks((m) => m.filter((a) => a.id !== selected.id));
          setSelectedId(null);
        }}
        onDone={settle}
      />
    );
  } else if (pen) {
    const high = tool === 'highlight';
    bar = (
      <PenBar
        hint={pen.hint}
        color={high ? marker : color}
        colors={high ? HIGHLIGHTS : COLORS}
        onColor={high ? setMarker : setColor}
        width={tool === 'draw' ? penWidth : undefined}
        onWidth={setPenWidth}
        onDone={() => pickTool('edit')}
      />
    );
  } else {
    bar = (
      <Strip>
        <ToolButton icon="edit" label="Edit text" active={tool === 'edit'} onPress={() => pickTool(tool === 'edit' ? 'select' : 'edit')} />
        <View style={styles.rule} />
        {INSERTS.map((t) => (
          <ToolButton key={t.id} icon={t.icon} label={t.label} onPress={() => insert(t.id)} />
        ))}
        <View style={styles.rule} />
        {PENS.map((t) => (
          <ToolButton key={t.id} icon={t.icon} label={t.label} onPress={() => pickTool(t.id)} />
        ))}
        <View style={styles.rule} />
        {SHAPES.map((t) => (
          <ToolButton key={t.id} icon={t.icon} label={t.label} onPress={() => insert(t.id)} />
        ))}
        {doc.fields.length ? <ToolButton icon="list" label="Fill form" onPress={() => setFilling(true)} /> : null}
      </Strip>
    );
  }

  function finishTyping() {
    const empty = selected?.type === 'text' && !selected.text.trim();
    if (empty) settle();
    else {
      setTyping(false);
      Keyboard.dismiss();
    }
  }

  function resized(next: Size) {
    if (next.w === size.w && next.h === size.h) return;
    setSize(next);
    // The keyboard has just opened: keep what is being typed in sight.
    const box = openLine ? openLine.line.shown : typing && selected ? boxOf(selected) : null;
    if (box && current) setView(bringIntoView(current, next, view, box));
  }

  const picture = onPage === null ? undefined : previews[onPage];

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: keyboard + insets.bottom }]}>
      <View style={styles.top}>
        <Round icon="close" label="Close this PDF" onPress={() => void close()} />
        <View style={styles.grow}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {doc.name}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
            {canUndo(hist) ? 'Not saved yet' : 'Tap words to change them'}
          </ThemedText>
        </View>
        <Round icon="arrow-undo" label="Undo" disabled={!canUndo(hist)} onPress={() => step(undo(hist))} />
        <Round icon="arrow-redo" label="Redo" disabled={!canRedo(hist)} onPress={() => step(redo(hist))} />
        <AnimatedPressable accessibilityRole="button" accessibilityLabel="Save the PDF" accessibilityState={{ disabled: !canUndo(hist) }} disabled={!canUndo(hist)} onPress={() => void save()} style={[styles.save, !canUndo(hist) && styles.dim]}>
          <ThemedText type="smallBold" style={styles.saveText}>
            Save
          </ThemedText>
        </AnimatedPressable>
      </View>

      <PdfStage
        page={current}
        preview={picture}
        marks={marks}
        lines={shownLines}
        openLine={openLine?.line.id ?? null}
        selectedId={selectedId}
        tool={tool}
        color={tool === 'highlight' ? marker : color}
        penWidth={penWidth}
        size={size}
        view={view}
        onSize={resized}
        onView={setView}
        onSelect={select}
        onRetype={() => setTyping(true)}
        onLine={pickLine}
        onTextAt={(x, y) => write('', {}, { x, y })}
        onChange={(mark) => changeMarks((m) => m.map((a) => (a.id === mark.id ? mark : a)))}
        onCreate={(made) => changeMarks((m) => [...m, ...made.map((a) => ({ ...a, id: newId() }) as Annotation)])}
      />

      {scanned && keyboard === 0 ? (
        <View style={styles.scan}>
          <ThemedText type="caption" style={styles.grow}>
            This page is a scan. Read its words to change them.
          </ThemedText>
          <PrimaryButton label="Read words" icon="scan" variant="secondary" compact disabled={!vision.isAvailable()} onPress={() => void readScan(onPage)} />
        </View>
      ) : null}

      {keyboard === 0 && !openLine ? (
        <View style={styles.pages}>
          <Round icon="chevron-back" label="Previous page" disabled={page === 0} onPress={() => goTo(page - 1)} />
          <AnimatedPressable accessibilityRole="button" accessibilityLabel="Page options: turn, add, move or delete" onPress={() => void pageActions()} style={styles.pageBtn}>
            <ThemedText type="smallBold">
              Page {page + 1} of {edits.pages.length}
            </ThemedText>
            <AppIcon name="chevron-down" size={16} color={Colors.light.text} />
          </AnimatedPressable>
          <Round icon="chevron-forward" label="Next page" disabled={page === edits.pages.length - 1} onPress={() => goTo(page + 1)} />
        </View>
      ) : null}

      <View style={styles.bar}>{bar}</View>

      <SignSheet
        visible={signing}
        strokes={signature}
        color={signColor}
        onStrokes={setSignature}
        onColor={setSignColor}
        onUse={() => {
          setSigning(false);
          void saveSignature(signature);
          landSignature(signature);
        }}
        onClose={() => setSigning(false)}
      />
      <FormSheet
        visible={filling}
        fields={doc.fields}
        values={edits.form}
        onValue={setField}
        onClose={() => {
          setFilling(false);
          void drawPage(doc, edits, onPage);
        }}
      />
    </View>
  );
}

/** The page's size before it was turned in the editor. */
function flatSize(p: EditPage): [number, number] {
  return p.rotate % 180 !== 0 ? [p.height, p.width] : [p.width, p.height];
}

function confirmClose() {
  return confirm({ title: 'Close this PDF?', message: 'Your changes are not saved yet.', confirmLabel: 'Close', cancelLabel: 'Keep editing', tone: 'danger' });
}

function Round({ icon, label, disabled, onPress }: { icon: AppIconName; label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[styles.round, disabled && styles.dim]}>
      <AppIcon name={icon} size={20} color={Colors.light.text} />
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: Colors.light.surface },
    top: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Spacing.two, minHeight: 60 },
    round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    dim: { opacity: 0.3 },
    save: { minHeight: 44, paddingHorizontal: 20, borderRadius: 22, justifyContent: 'center', backgroundColor: Colors.light.primarySolid },
    saveText: { color: Colors.light.onPrimary },
    grow: { flex: 1, minWidth: 0 },
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
    card: { gap: Spacing.three, padding: Spacing.three },
    thumb: { width: '100%', aspectRatio: 1 / 1.414, borderRadius: 8, backgroundColor: Colors.light.paper },
    scan: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border },
    pages: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border },
    pageBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: Spacing.three },
    rule: { width: 1, height: 30, marginHorizontal: 6, backgroundColor: Colors.light.border },
    bar: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border },
  }),
);
