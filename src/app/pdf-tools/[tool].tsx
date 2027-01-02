import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { type Href, Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { isThermalPrinterAvailable, thermalPrinter } from 'thermal-printer';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { FileMark } from '@/components/file-mark';
import { EmptyState } from '@/components/empty-state';
import { FormActionBar, FormField, FormSection } from '@/components/form';
import { GlassCard } from '@/components/glass-card';
import { TOOL_ICONS } from '@/components/pdf-tools/icons';
import { imagesOnA4, textOnA4, useMoreTool, type MoreResult } from '@/components/pdf-tools/more-tools';
import { UsageStrip, useChargeOnce, useToolsUsage } from '@/components/pdf-tools/usage';
import { WebsiteButton } from '@/components/pdf-tools/website-link';
import { PrimaryButton } from '@/components/primary-button';
import { Segmented, SettingGroup, ToggleRow } from '@/components/print-controls';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { attempt } from '@/lib/attempt';
import { decodeText, htmlToPrintHtml, textToHtml, type DocMargin, type DocOptions } from '@/lib/convert/doc-html';
import { docxToHtml, isLegacyDoc, markdownToHtml, readSheetBook, sheetsToHtml } from '@/lib/convert/documents';
import { saveFileToPhone } from '@/lib/extract/save';
import { htmlToPdfFile, photoForPdf, readBytes, safeName, shareFileAny, sharePdf, skiaTextRaster, writeFile } from '@/lib/convert/phone-files';
import {
  A4_PT,
  addPageNumbers,
  addWatermark,
  assemblePdf,
  groupsOf,
  imageLayout,
  imagesToPdf,
  mergePdfs,
  parsePageRanges,
  pdfInfo,
  splitPdf,
  type NumberFormat,
  type NumberPosition,
  type PageInfo,
} from '@/lib/convert/pdf-tools';
import { toolById, type ConvertTool } from '@/lib/convert/tools';
import { friendlyError, toast, withLoading } from '@/lib/dialog';
import { loadPrintSettings, nativePrintOptions } from '@/lib/printer/settings';
import { openPreview } from '@/lib/open-preview';

/**
 * One PDF & Convert tool on the phone (/pdf-tools/word, /pdf-tools/merge, …). Pick → options → Make PDF →
 * look at the first page → Preview & print or Share. The use is counted on the first print or share of a
 * result; making and looking are free.
 */

type Picked = { uri: string; name: string; mimeType?: string; size?: number };
type Result = { uri: string; name: string; pages: number; bytes: number; thumb?: string; locked?: boolean; before?: number };
type FilesResult = Extract<MoreResult, { kind: 'files' }>;
type OrgPage = { key: string; index: number | null; rotate: number };

const HTML_TOOLS = new Set(['word', 'markdown', 'text', 'sheet', 'html', 'pptx', 'odt', 'rtf', 'epub', 'svg']);
/** Files that carry their own margins and fonts: those are kept unless the person picks others. */
const OWN_LAYOUT = new Set(['word', 'odt', 'rtf', 'sheet']);
const PASTE_TOOLS = new Set(['markdown', 'text', 'html']);

const kb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

async function firstPageThumb(uri: string): Promise<string | undefined> {
  if (!isThermalPrinterAvailable()) return undefined;
  const r = await attempt(async () => (await thermalPrinter.renderPreview(uri, 0, nativePrintOptions(await loadPrintSettings('document')))).uri);
  return r.ok ? r.value : undefined;
}

export default function PdfToolScreen() {
  const { tool: id } = useLocalSearchParams<{ tool: string }>();
  const tool = toolById(String(id ?? ''));
  // Scan uses the camera scanner screen; Sign opens the editor with the signature tool.
  if (tool?.id === 'scan') return <Redirect href="/scan" />;
  if (tool?.id === 'sign') return <Redirect href={'/pdf-tools/edit?tool=sign' as Href} />;
  if (!tool || !tool.app || tool.id === 'edit') {
    return (
      <Screen title="PDF & Convert" tabBar={false}>
        <EmptyState title="Not on the phone yet" message="This tool is on the website for now." icon="laptop" />
        <WebsiteButton path={tool ? `/pdf/${tool.id}` : '/pdf'} />
      </Screen>
    );
  }
  return <ToolBody key={tool.id} tool={tool} />;
}

function ToolBody({ tool }: { tool: ConvertTool }) {
  const usage = useToolsUsage(tool.id);
  const pay = useChargeOnce(usage.charge, 'convert');
  const [files, setFiles] = useState<Picked[]>([]);
  const [pasted, setPasted] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [parts, setParts] = useState<Result[]>([]);
  const [outFiles, setOutFiles] = useState<FilesResult | null>(null);
  const more = useMoreTool(tool.id, files);
  const [notes, setNotes] = useState<string[]>([]);
  /** "Nothing got smaller": shown with the options still open, nothing to save and nothing counted. */
  const [nothing, setNothing] = useState<string | null>(null);
  // options
  const [margin, setMargin] = useState<DocMargin | 'file'>(OWN_LAYOUT.has(tool.id) ? 'file' : 'normal');
  const [font, setFont] = useState<'sans' | 'serif' | 'file'>(OWN_LAYOUT.has(tool.id) ? 'file' : 'sans');
  const [mono, setMono] = useState(false);
  const [header, setHeader] = useState(true);
  const [perPage, setPerPage] = useState<'1' | '2' | '4' | '6'>('1');
  const [fit, setFit] = useState<'fit' | 'fill'>('fit');
  const [ranges, setRanges] = useState('');
  const [splitMode, setSplitMode] = useState<'extract' | 'every'>('extract');
  const [every, setEvery] = useState('1');
  const [position, setPosition] = useState<NumberPosition>('bottom-center');
  const [format, setFormat] = useState<NumberFormat>('page-n-of-N');
  const [skipFirst, setSkipFirst] = useState(false);
  const [mark, setMark] = useState('COPY');
  const [tiled, setTiled] = useState(false);
  // organise
  const [info, setInfo] = useState<{ pages: PageInfo[] } | null>(null);
  const [org, setOrg] = useState<OrgPage[]>([]);

  const isImages = tool.id === 'images';
  const isPdfIn = ['merge', 'split', 'organize', 'numbers', 'watermark'].includes(tool.id);
  const docOptions: DocOptions = { margin: margin === 'file' ? undefined : margin, font: font === 'file' ? undefined : font };

  function clearResult() {
    setResult(null);
    setParts([]);
    setOutFiles(null);
    setNothing(null);
  }

  async function pick() {
    const r = await attempt(pickFiles);
    if (!r.ok) toast({ message: friendlyError(r.error, 'Could not open the file.').message, tone: 'danger' });
  }

  async function pickFiles() {
    if (isImages) {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 60, quality: 1, orderedSelection: true });
      if (r.canceled) return;
      setFiles((cur) => [...cur, ...r.assets.map((a, i) => ({ uri: a.uri, name: a.fileName ?? `Photo ${cur.length + i + 1}`, mimeType: a.mimeType ?? undefined, size: a.fileSize ?? undefined }))]);
      clearResult();
      return;
    }
    const r = await DocumentPicker.getDocumentAsync({ type: tool.mimeTypes, multiple: !!tool.multiple, copyToCacheDirectory: true });
    if (r.canceled || !r.assets.length) return;
    const picked = r.assets.map((a) => ({ uri: a.uri, name: a.name, mimeType: a.mimeType ?? undefined, size: a.size ?? undefined }));
    clearResult();
    setNotes([]);
    if (tool.id === 'word' && isLegacyDoc(picked[0].name)) {
      toast({ message: 'Old .doc files cannot be read here. Open it in Word or Google Docs and save as .docx.', tone: 'warning' });
      return;
    }
    if (tool.multiple) setFiles((cur) => [...cur, ...picked]);
    else setFiles(picked.slice(0, 1));
    if (more.handles) {
      const read = await attempt(() => more.onPicked(picked[0]));
      if (!read.ok) {
        toast({ message: friendlyError(read.error).message, tone: 'danger' });
        setFiles([]);
        return;
      }
    }
    if (tool.id === 'organize') {
      const read = await attempt(async () => pdfInfo(await readBytes(picked[0].uri)));
      if (!read.ok) {
        toast({ message: friendlyError(read.error).message, tone: 'danger' });
        setFiles([]);
        return;
      }
      setInfo({ pages: read.value.pages });
      setOrg(read.value.pages.map((_, i) => ({ key: `p${i}`, index: i, rotate: 0 })));
    }
  }

  async function htmlFor(): Promise<{ html: string; landscape?: boolean; name: string }> {
    const file = files[0];
    const name = file?.name ?? (tool.id === 'markdown' ? 'Notes.md' : tool.id === 'html' ? 'Page.html' : 'Text.txt');
    const text = async () => (file ? decodeText(await readBytes(file.uri)) : pasted);
    if (tool.id === 'word') {
      const out = await docxToHtml(await readBytes(file.uri), docOptions);
      setNotes(out.messages);
      return { html: out.html, landscape: out.landscape, name };
    }
    if (tool.id === 'markdown') return { html: await markdownToHtml(await text(), docOptions), name };
    if (tool.id === 'text') return { html: textToHtml(await text(), { ...docOptions, mono, title: file?.name }), name };
    if (tool.id === 'html') return { html: htmlToPrintHtml(await text(), docOptions), name };
    if (tool.id === 'pptx') {
      const { pptxToHtml } = await import('@/lib/convert/pptx');
      const out = await pptxToHtml(await readBytes(file.uri));
      setNotes(out.notes);
      return { html: out.html, landscape: out.landscape, name };
    }
    if (tool.id === 'odt' || tool.id === 'rtf' || tool.id === 'epub' || tool.id === 'svg') {
      const open = await import('@/lib/convert/open-docs');
      if (tool.id === 'odt') {
        const out = await open.odtToHtml(await readBytes(file.uri), docOptions);
        setNotes(out.notes);
        return { html: out.html, landscape: out.landscape, name };
      }
      if (tool.id === 'rtf') {
        const out = await open.rtfToPages(open.rtfText(await readBytes(file.uri)), docOptions);
        setNotes(out.notes);
        return { html: out.html, landscape: out.landscape, name };
      }
      if (tool.id === 'epub') {
        const out = await open.epubToHtml(await readBytes(file.uri), docOptions);
        setNotes(out.notes);
        return { html: out.html, name };
      }
      const out = open.svgToHtml(await text(), docOptions);
      return { html: out.html, landscape: out.landscape, name };
    }
    // sheet
    const isCsv = /\.(csv|txt)$/i.test(file.name) || /csv|text\/plain/.test(file.mimeType ?? '');
    const book = await readSheetBook(isCsv ? { text: await text() } : { bytes: await readBytes(file.uri) });
    const out = sheetsToHtml(book, { header, margin: docOptions.margin });
    setNotes(out.notes);
    return { html: out.html, landscape: out.landscape, name };
  }

  async function produce(): Promise<Result | Result[]> {
    const base = files[0]?.name ?? tool.title;
    if (HTML_TOOLS.has(tool.id)) {
      const { html, landscape, name } = await htmlFor();
      const uri = await htmlToPdfFile(html, safeName(name), landscape);
      const bytes = await readBytes(uri);
      const pages = (await pdfInfo(bytes)).pageCount;
      return { uri, name: safeName(name), pages, bytes: bytes.length, thumb: await firstPageThumb(uri) };
    }
    if (isImages) {
      const images = [];
      for (const f of files) images.push(await photoForPdf(f.uri));
      const options = { perPage: Number(perPage) as 1 | 2 | 4 | 6, fit, marginMm: 10, orientation: 'auto' as const };
      const bytes = await imagesToPdf(images, options);
      const name = safeName(files.length === 1 ? base : `${files.length} photos`);
      const uri = writeFile(bytes, name);
      return { uri, name, pages: imageLayout(images, options).length, bytes: bytes.length, thumb: await firstPageThumb(uri) };
    }
    const all = await Promise.all(files.map((f) => readBytes(f.uri)));
    const one = async (bytes: Uint8Array, suffix: string, pages: number) => {
      const name = safeName(`${base.replace(/\.pdf$/i, '')}${suffix}`);
      const uri = writeFile(bytes, name);
      return { uri, name, pages, bytes: bytes.length, thumb: await firstPageThumb(uri) };
    };
    if (tool.id === 'merge') {
      const bytes = await mergePdfs(all);
      return one(bytes, ' merged', (await pdfInfo(bytes)).pageCount);
    }
    if (tool.id === 'split') {
      const count = (await pdfInfo(all[0])).pageCount;
      const groups = splitMode === 'extract' ? [parsePageRanges(ranges, count)] : groupsOf(count, Math.max(1, Number(every) || 1));
      const outs = await splitPdf(all[0], groups);
      if (outs.length === 1) return one(outs[0], ' pages', groups[0].length);
      const results: Result[] = [];
      for (const [i, bytes] of outs.entries()) results.push(await one(bytes, ` part ${i + 1}`, groups[i].length));
      return results;
    }
    if (tool.id === 'organize') {
      const picks = org.map((p, i) => {
        if (p.index !== null) return { src: 0, index: p.index, rotate: p.rotate };
        const near = org.slice(0, i).reverse().find((q) => q.index !== null);
        const size = near && near.index !== null && info ? info.pages[near.index] : A4_PT;
        const turned = p.rotate % 180 !== 0;
        return { src: 0, index: null, blankSize: turned ? { width: size.height, height: size.width } : { width: size.width, height: size.height } };
      });
      return one(await assemblePdf([all[0]], picks), ' organised', org.length);
    }
    if (tool.id === 'numbers') {
      const bytes = await addPageNumbers(all[0], { position, format, skipFirst });
      return one(bytes, ' numbered', (await pdfInfo(bytes)).pageCount);
    }
    const bytes = await addWatermark(all[0], { text: mark, layout: tiled ? 'tiled' : 'center' }, skiaTextRaster);
    return one(bytes, ' watermark', (await pdfInfo(bytes)).pageCount);
  }

  async function makeMore() {
    const reading = tool.id === 'pdf-word' || tool.id === 'pdf-text' || tool.id === 'ocr';
    const slow = reading || tool.id === 'compress';
    const stop = { now: false };
    setNothing(null);
    const r = await attempt(() =>
      withLoading(
        reading ? 'Reading the pages…' : 'Working…',
        (handle) => more.produce({ update: handle.update, cancelled: () => stop.now }),
        slow
          ? {
              onCancel: () => {
                stop.now = true;
              },
            }
          : undefined
      )
    );
    if (!r.ok) {
      toast({ message: friendlyError(r.error, 'Could not finish this PDF.').message, tone: 'danger' });
      return;
    }
    if (r.value.kind === 'none') {
      setNothing(r.value.message);
      return;
    }
    if (r.value.kind === 'files') {
      setOutFiles(r.value);
      return;
    }
    const pdf = r.value.pdf;
    setResult({ ...pdf, thumb: pdf.locked ? undefined : await firstPageThumb(pdf.uri) });
  }

  /** Prints the files result as A4: the pictures, or the text. Counted (with the result's own key) once the pages exist. */
  async function printFiles(out: FilesResult) {
    const base = out.files[0].name.replace(/\.[^.]+$/, '').replace(/ \d+$/, '');
    const r = await attempt(() => withLoading('Making A4 pages…', () => (out.images ? imagesOnA4(out.images, base) : textOnA4(out.printHtml ?? '', base))));
    if (!r.ok) {
      toast({ message: friendlyError(r.error).message, tone: 'danger' });
      return;
    }
    if (!(await pay(out.files[0].uri))) return;
    openPreview({ title: r.value.name.replace(/\.pdf$/, ''), kind: 'document', uri: r.value.uri, mimeType: 'application/pdf', pageCount: r.value.pages });
  }

  async function shareOut(f: FilesResult['files'][number], key: string) {
    if (!(await pay(key))) return;
    const r = await attempt(() => shareFileAny(f.uri, f.type, f.name));
    if (!r.ok) toast({ message: friendlyError(r.error).message, tone: 'danger' });
  }

  async function make() {
    if (more.handles) return makeMore();
    const r = await attempt(() => withLoading('Making your PDF…', () => produce()));
    if (!r.ok) {
      toast({ message: friendlyError(r.error, 'Could not make the PDF.').message, tone: 'danger' });
      return;
    }
    if (Array.isArray(r.value)) {
      setParts(r.value);
      setResult(null);
    } else {
      setResult(r.value);
      setParts([]);
    }
  }

  async function print(file: Result, key: string) {
    if (!(await pay(key))) return;
    openPreview({ title: file.name.replace(/\.pdf$/, ''), kind: 'document', uri: file.uri, mimeType: 'application/pdf', pageCount: file.pages });
  }

  /** Download/A4 Seznik, where every file manager shows it. Counts once, like sharing. */
  async function save(file: { uri: string; name: string; type?: string }, key: string) {
    if (!(await pay(key))) return;
    const r = await attempt(() => saveFileToPhone(file.uri, file.name, file.type ?? 'application/pdf'));
    if (!r.ok) toast({ message: friendlyError(r.error).message, tone: 'danger' });
    else if (r.value) toast({ message: `Saved in ${r.value}`, tone: 'success' });
  }

  async function share(file: Result, key: string) {
    if (!(await pay(key))) return;
    const r = await attempt(() => sharePdf(file.uri, file.name));
    if (!r.ok) toast({ message: friendlyError(r.error).message, tone: 'danger' });
  }

  const ready =
    usage.access !== 'loading'
      ? more.handles
        ? more.ready
        : (PASTE_TOOLS.has(tool.id) && pasted.trim().length > 0) ||
        (tool.id === 'merge' ? files.length >= 2 : files.length > 0) &&
          !(tool.id === 'split' && splitMode === 'extract' && !ranges.trim()) &&
          !(tool.id === 'watermark' && !mark.trim())
      : false;

  const footer = result?.locked ? (
    <FormActionBar primary={{ label: 'Share', icon: 'share-social', onPress: () => void share(result, result.uri) }} secondary={[{ label: 'Save', icon: 'save', onPress: () => void save(result, result.uri) }]} />
  ) : result ? (
    <FormActionBar primary={{ label: 'Preview & print', icon: 'print', onPress: () => void print(result, result.uri) }} secondary={[{ label: 'Save', icon: 'save', onPress: () => void save(result, result.uri) }, { label: 'Share', icon: 'share-social', onPress: () => void share(result, result.uri) }]} />
  ) : outFiles ? (
    outFiles.images ? (
      <FormActionBar primary={{ label: 'Print on A4', icon: 'print', onPress: () => void printFiles(outFiles) }} />
    ) : (
      <FormActionBar primary={{ label: 'Share', icon: 'share-social', onPress: () => void shareOut(outFiles.files[0], outFiles.files[0].uri) }} secondary={[{ label: 'Save', icon: 'save', onPress: () => void save(outFiles.files[0], outFiles.files[0].uri) }, { label: 'Print', icon: 'print', onPress: () => void printFiles(outFiles) }]} />
    )
  ) : (
    <FormActionBar primary={{ label: more.handles ? more.actionLabel : tool.id === 'merge' ? 'Merge PDFs' : tool.id === 'split' ? 'Split' : 'Make PDF', icon: 'document', onPress: () => void make(), disabled: !ready }} />
  );

  return (
    <Screen title={tool.title} eyebrow="PDF & Convert" subtitle={tool.caption} tabBar={false} footer={footer}>
      <UsageStrip usage={usage.usage} kind="convert" />

      {result ? (
        <GlassCard style={styles.result}>
          <View style={styles.row}>
            <AppIcon name="checkmark-circle" size={26} color={Colors.light.primary} />
            <View style={styles.flex}>
              <ThemedText type="smallBold">{result.name}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {result.pages} {result.pages === 1 ? 'page' : 'pages'} · {kb(result.bytes)}
              </ThemedText>
              {result.before ? (
                <ThemedText type="smallBold">
                  {kb(result.before)} before · {kb(result.bytes)} now · {Math.round((1 - result.bytes / result.before) * 100)}% smaller
                </ThemedText>
              ) : null}
            </View>
            <PrimaryButton label="Change" variant="ghost" onPress={clearResult} />
          </View>
          {result.thumb ? <Image source={{ uri: result.thumb }} style={styles.thumb} contentFit="contain" /> : null}
          <ThemedText type="caption" themeColor="textSecondary">
            {result.locked ? 'This copy opens only with your password. Share it, and send the password separately. To print, use the original.' : 'Printing or sharing counts as one conversion today. Looking is free.'}
          </ThemedText>
        </GlassCard>
      ) : null}

      {outFiles ? (
        <GlassCard style={styles.result}>
          <View style={styles.row}>
            <AppIcon name="checkmark-circle" size={26} color={Colors.light.primary} />
            <ThemedText type="smallBold" style={styles.flex}>
              {outFiles.title}
            </ThemedText>
            <PrimaryButton label="Change" variant="ghost" onPress={clearResult} />
          </View>
          {outFiles.files.map((f) => (
            <View key={f.uri} style={styles.fileRow}>
              {f.type.startsWith('image/') ? <Image source={{ uri: f.uri }} style={styles.fileThumb} contentFit="cover" /> : <FileMark title={f.name} mimeType={f.type} />}
              <View style={styles.flex}>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {f.name}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {f.width ? `${f.width}×${f.height} · ` : ''}
                  {kb(f.bytes)}
                </ThemedText>
              </View>
              <AnimatedPressable accessibilityLabel={`Save ${f.name} to the phone`} onPress={() => void save(f, outFiles.files[0].uri)} style={styles.iconBtn}>
                <AppIcon name="save" size={20} color={Colors.light.text} />
              </AnimatedPressable>
              <AnimatedPressable accessibilityLabel={`Share ${f.name}`} onPress={() => void shareOut(f, outFiles.files[0].uri)} style={styles.iconBtn}>
                <AppIcon name="share-social" size={20} color={Colors.light.text} />
              </AnimatedPressable>
            </View>
          ))}
          {outFiles.preview ? (
            <ThemedText type="caption" style={styles.preview} numberOfLines={12}>
              {outFiles.preview}
            </ThemedText>
          ) : null}
          <ThemedText type="caption" themeColor="textSecondary">
            Saving, sharing or printing counts as one conversion today.
          </ThemedText>
        </GlassCard>
      ) : null}

      {parts.length ? (
        <FormSection id="parts" title={`${parts.length} files`} hint="Print, save or share each part. The split counts once." icon="documents-outline">
          {parts.map((p, i) => (
            <View key={p.uri} style={styles.fileRow}>
              <FileMark title="part.pdf" />
              <View style={styles.flex}>
                <ThemedText type="smallBold">Part {i + 1}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {p.pages} {p.pages === 1 ? 'page' : 'pages'} · {kb(p.bytes)}
                </ThemedText>
              </View>
              <AnimatedPressable accessibilityLabel={`Print part ${i + 1}`} onPress={() => void print(p, parts[0].uri)} style={styles.iconBtn}>
                <AppIcon name="print" size={20} color={Colors.light.text} />
              </AnimatedPressable>
              <AnimatedPressable accessibilityLabel={`Save part ${i + 1} to the phone`} onPress={() => void save({ ...p, name: p.name }, parts[0].uri)} style={styles.iconBtn}>
                <AppIcon name="save" size={20} color={Colors.light.text} />
              </AnimatedPressable>
              <AnimatedPressable accessibilityLabel={`Share part ${i + 1}`} onPress={() => void share(p, parts[0].uri)} style={styles.iconBtn}>
                <AppIcon name="share-social" size={20} color={Colors.light.text} />
              </AnimatedPressable>
            </View>
          ))}
          <PrimaryButton label="Start again" variant="ghost" onPress={clearResult} />
        </FormSection>
      ) : null}

      {!result && !parts.length && !outFiles ? (
        <>
          <FormSection id="files" title={isImages ? 'Photos' : tool.multiple ? 'Files' : 'File'} hint={isImages ? 'In the order they will print. Up to 60.' : tool.id === 'merge' ? 'Two or more PDFs, in order.' : undefined} icon={TOOL_ICONS[tool.id]}>
            {files.map((f, i) => (
              <View key={`${f.uri}-${i}`} style={styles.fileRow}>
                {isImages ? <Image source={{ uri: f.uri }} style={styles.fileThumb} contentFit="cover" /> : <FileMark title={f.name} />}
                <View style={styles.flex}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {f.name}
                  </ThemedText>
                  {f.size ? (
                    <ThemedText type="caption" themeColor="textSecondary">
                      {kb(f.size)}
                    </ThemedText>
                  ) : null}
                </View>
                {tool.multiple || isImages ? (
                  <AnimatedPressable
                    accessibilityLabel={`Move ${f.name} up`}
                    disabled={i === 0}
                    onPress={() =>
                      setFiles((cur) => {
                        const next = [...cur];
                        [next[i - 1], next[i]] = [next[i], next[i - 1]];
                        return next;
                      })
                    }
                    style={[styles.iconBtn, i === 0 && styles.dim]}>
                    <AppIcon name="arrow-up" size={18} color={Colors.light.text} />
                  </AnimatedPressable>
                ) : null}
                <AnimatedPressable
                  accessibilityLabel={`Remove ${f.name}`}
                  onPress={() => {
                    setFiles((cur) => cur.filter((_, k) => k !== i));
                    setNothing(null);
                    if (tool.id === 'organize') setOrg([]);
                  }}
                  style={styles.iconBtn}>
                  <AppIcon name="close" size={18} color={Colors.light.text} />
                </AnimatedPressable>
              </View>
            ))}
            {!files.length || tool.multiple || isImages ? <PrimaryButton label={files.length ? 'Add more' : isImages ? 'Choose photos' : 'Choose a file'} icon="add" variant={files.length ? 'secondary' : 'primary'} onPress={() => void pick()} /> : null}
            {PASTE_TOOLS.has(tool.id) && !files.length ? (
              <FormField label={tool.id === 'html' ? 'Or paste HTML' : tool.id === 'markdown' ? 'Or type Markdown' : 'Or type the text'} value={pasted} onChangeText={setPasted} kind="multiline" placeholder={tool.id === 'markdown' ? '# Title\n\n- point one\n- point two' : 'Type or paste here'} />
            ) : null}
          </FormSection>

          {HTML_TOOLS.has(tool.id) && tool.id !== 'sheet' && tool.id !== 'pptx' ? (
            <FormSection id="page" title="Page" icon="document-outline">
              <SettingGroup title="Margins">
                <Segmented options={[...(OWN_LAYOUT.has(tool.id) ? [{ value: 'file' as const, label: 'As in file' }] : []), { value: 'narrow', label: 'Narrow' }, { value: 'normal', label: 'Normal' }, { value: 'wide', label: 'Wide' }]} value={margin} onChange={setMargin} />
              </SettingGroup>
              {tool.id === 'svg' ? null : (
              <SettingGroup title="Font" note={tool.id === 'html' ? 'A whole web page keeps its own font and margins.' : undefined}>
                <Segmented options={[...(OWN_LAYOUT.has(tool.id) ? [{ value: 'file' as const, label: 'As in file' }] : []), { value: 'sans', label: 'Clean' }, { value: 'serif', label: 'Classic' }]} value={font} onChange={setFont} />
              </SettingGroup>
              )}
              {tool.id === 'text' ? <ToggleRow title="Typewriter font" hint="Keeps columns lined up" value={mono} onChange={setMono} /> : null}
            </FormSection>
          ) : null}

          {tool.id === 'sheet' ? (
            <FormSection id="sheet" title="Table" icon="grid-outline">
              <ToggleRow title="First row is the header" hint="Bold, and repeated on every page" value={header} onChange={setHeader} />
              <ThemedText type="caption" themeColor="textSecondary">
                Wide sheets turn the page sideways and use smaller text so every column fits.
              </ThemedText>
            </FormSection>
          ) : null}

          {isImages ? (
            <FormSection id="layout" title="Layout" icon="grid-outline">
              <SettingGroup title="Photos per page">
                <Segmented options={(['1', '2', '4', '6'] as const).map((v) => ({ value: v, label: v }))} value={perPage} onChange={setPerPage} />
              </SettingGroup>
              <SettingGroup title="Size in the box">
                <Segmented options={[{ value: 'fit', label: 'Whole photo' }, { value: 'fill', label: 'Fill the box' }]} value={fit} onChange={setFit} />
              </SettingGroup>
            </FormSection>
          ) : null}

          {tool.id === 'split' && files.length ? (
            <FormSection id="split" title="Pages" icon="cut-outline">
              <Segmented options={[{ value: 'extract', label: 'Pick pages' }, { value: 'every', label: 'Every N pages' }]} value={splitMode} onChange={setSplitMode} />
              {splitMode === 'extract' ? (
                <FormField label="Pages to keep" value={ranges} onChangeText={setRanges} placeholder="1-3, 5, 8" hint="In this order. Use a dash for a range." />
              ) : (
                <FormField label="Pages in each part" value={every} onChangeText={setEvery} kind="number" placeholder="1" />
              )}
            </FormSection>
          ) : null}

          {tool.id === 'organize' && org.length ? (
            <FormSection id="org" title={`${org.length} pages`} hint="Turn, move or remove pages. Add a blank page after any page." icon="layers-outline">
              {org.map((p, i) => (
                <View key={p.key} style={styles.fileRow}>
                  <ThemedText type="smallBold" style={styles.flex}>
                    {p.index === null ? 'Blank page' : `Page ${p.index + 1}`}
                    {p.rotate ? ` · turned ${p.rotate}°` : ''}
                  </ThemedText>
                  <AnimatedPressable accessibilityLabel="Turn" onPress={() => setOrg((cur) => cur.map((q) => (q.key === p.key ? { ...q, rotate: (q.rotate + 90) % 360 } : q)))} style={styles.iconBtn}>
                    <AppIcon name="refresh" size={18} color={Colors.light.text} />
                  </AnimatedPressable>
                  <AnimatedPressable
                    accessibilityLabel="Move up"
                    disabled={i === 0}
                    onPress={() =>
                      setOrg((cur) => {
                        const next = [...cur];
                        [next[i - 1], next[i]] = [next[i], next[i - 1]];
                        return next;
                      })
                    }
                    style={[styles.iconBtn, i === 0 && styles.dim]}>
                    <AppIcon name="arrow-up" size={18} color={Colors.light.text} />
                  </AnimatedPressable>
                  <AnimatedPressable
                    accessibilityLabel="Blank page after"
                    onPress={() =>
                      setOrg((cur) => {
                        const next = [...cur];
                        next.splice(i + 1, 0, { key: `b${Date.now()}`, index: null, rotate: 0 });
                        return next;
                      })
                    }
                    style={styles.iconBtn}>
                    <AppIcon name="add" size={18} color={Colors.light.text} />
                  </AnimatedPressable>
                  <AnimatedPressable accessibilityLabel="Remove page" disabled={org.length < 2} onPress={() => setOrg((cur) => cur.filter((q) => q.key !== p.key))} style={[styles.iconBtn, org.length < 2 && styles.dim]}>
                    <AppIcon name="trash" size={18} color={Colors.light.text} />
                  </AnimatedPressable>
                </View>
              ))}
            </FormSection>
          ) : null}

          {tool.id === 'numbers' && files.length ? (
            <FormSection id="numbers" title="Numbers" icon="list-outline">
              <SettingGroup title="Style">
                <Segmented
                  options={[
                    { value: 'n', label: '1' },
                    { value: 'n-of-N', label: '1 / 9' },
                    { value: 'page-n', label: 'Page 1' },
                    { value: 'page-n-of-N', label: 'Page 1 of 9' },
                  ]}
                  value={format}
                  onChange={setFormat}
                  columns={2}
                />
              </SettingGroup>
              <SettingGroup title="Where">
                <Segmented
                  options={[
                    { value: 'bottom-left', label: 'Left' },
                    { value: 'bottom-center', label: 'Centre' },
                    { value: 'bottom-right', label: 'Right' },
                  ]}
                  value={position}
                  onChange={setPosition}
                />
              </SettingGroup>
              <ToggleRow title="No number on the first page" hint="For a cover page" value={skipFirst} onChange={setSkipFirst} />
            </FormSection>
          ) : null}

          {tool.id === 'watermark' && files.length ? (
            <FormSection id="mark" title="Watermark" icon="water-outline">
              <FormField label="Text" value={mark} onChangeText={setMark} placeholder="COPY" hint="Any language, Hindi too." />
              <Segmented options={['COPY', 'CONFIDENTIAL', 'DRAFT', 'ORIGINAL'].map((v) => ({ value: v, label: v }))} value={mark} onChange={setMark} columns={2} />
              <ToggleRow title="Repeat across the page" value={tiled} onChange={setTiled} />
            </FormSection>
          ) : null}

          {nothing ? (
            <GlassCard style={styles.result}>
              <View style={styles.row}>
                <AppIcon name="information-circle" size={24} color={Colors.light.text} />
                <ThemedText type="small" style={styles.flex} accessibilityLiveRegion="polite">
                  {nothing}
                </ThemedText>
              </View>
            </GlassCard>
          ) : null}
          {more.options}
          {more.note}

          {tool.id === 'word' ? (
            <ThemedText type="caption" themeColor="textSecondary" style={styles.note}>
              Word layouts are approximated: headings, lists, tables, bold and pictures come across, but columns, text boxes, headers and footers do not. For an exact copy, save as PDF from Word.
            </ThemedText>
          ) : null}
          {notes.map((n) => (
            <ThemedText key={n} type="caption" themeColor="textSecondary" style={styles.note}>
              {n}
            </ThemedText>
          ))}
          {isPdfIn || (more.handles && !['protect', 'unlock', 'repair'].includes(tool.id)) ? (
            <ThemedText type="caption" themeColor="textSecondary" style={styles.note}>
              Text in your PDF stays selectable. Password-protected PDFs need the password removed first.
            </ThemedText>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    result: { gap: Spacing.three, padding: Spacing.three },
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
    flex: { flex: 1, minWidth: 0 },
    thumb: { width: '100%', aspectRatio: 1 / 1.414, borderRadius: 8, backgroundColor: Colors.light.paper },
    fileRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 6 },
    fileThumb: { width: 44, height: 44, borderRadius: 8, backgroundColor: Colors.light.backgroundElement },
    iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.backgroundElement },
    dim: { opacity: 0.35 },
    note: { marginTop: Spacing.two },
    preview: { padding: Spacing.two, borderRadius: 8, backgroundColor: Colors.light.backgroundElement },
  }),
);
