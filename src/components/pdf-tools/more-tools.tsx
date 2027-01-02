import { useState, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { vision, type OcrScript } from 'thermal-printer';

import { FormField, FormSection } from '@/components/form';
import { Segmented, SettingGroup, ToggleRow } from '@/components/print-controls';
import { ThemedText } from '@/components/themed-text';
import { Spacing, themedStyles } from '@/constants/theme';
import { htmlToPdfFile, readBytes, safeName, skiaTextRaster, writeFile } from '@/lib/convert/phone-files';
import {
  addHeaderFooter,
  addTextLayer,
  bookletPdf,
  cropPdf,
  deletePages,
  fitToA4,
  flattenPdf,
  marginRect,
  nUpPdf,
  readDetails,
  repairPdf,
  rotatePdf,
  writeDetails,
  type HeaderFooterSlots,
  type LayerWord,
  type PdfDetails,
} from '@/lib/convert/pdf-pages';
import type { DocxPicture } from '@/lib/convert/docx-write';
import { compressPdf } from '@/lib/convert/pdf-compress';
import { protectPdf, unlockPdf } from '@/lib/convert/pdf-security';
import { imagesToPdf, loadPdf, parsePageRanges, pdfInfo, PdfToolError, type PdfImage } from '@/lib/convert/pdf-tools';
import type { ConvertToolId } from '@/lib/convert/tools';
import { toast } from '@/lib/dialog';
import { docToText, fromMlKit, ocrDocHtml, toEditableDoc } from '@/lib/ocr';

/**
 * The newer phone tools (compress, rotate, crop, resize to A4, 2 per sheet, booklet, header & footer, details, flatten,
 * repair, password on/off, PDF to Word/text, OCR, extract images): their option sections and how each makes
 * its file. All the PDF work is the shared engine (src/lib/convert/pdf-pages.ts …), the same as the website;
 * reading text uses the phone's on-device ML Kit instead of the website's Tesseract.
 */

export type Picked = { uri: string; name: string; mimeType?: string; size?: number };
export type PdfOut = { uri: string; name: string; pages: number; bytes: number; thumb?: string; locked?: boolean; /** Size of the original, when the point was to make it smaller. */ before?: number };
export type FileOut = { uri: string; name: string; type: string; bytes: number; width?: number; height?: number };
export type MoreResult =
  | { kind: 'pdf'; pdf: PdfOut }
  /** Nothing better than the original could be made: says why, and nothing is counted. */
  | { kind: 'none'; message: string }
  | {
      kind: 'files';
      title: string;
      files: FileOut[];
      /** First lines of the text, shown on the result card. */
      preview?: string;
      /** A4 print document of the text (PDF to Word / text). */
      printHtml?: string;
      /** The pictures, to put on A4 pages (Extract images). */
      images?: PdfImage[];
    };

export const MORE_TOOLS = new Set<ConvertToolId>(['rotate', 'delete', 'crop', 'fit-a4', 'n-up', 'booklet', 'header-footer', 'metadata', 'flatten', 'repair', 'protect', 'unlock', 'pdf-word', 'pdf-text', 'ocr', 'extract-images', 'compress']);

const NOTES: Partial<Record<ConvertToolId, string>> = {
  rotate: 'Pages are turned for good: every reader and printer shows them the new way.',
  crop: 'Cropping hides the edges; the content outside is kept in the file but not shown or printed.',
  'fit-a4': 'Letter, Legal, A3 and odd sizes are scaled to fit A4 without cutting anything off. Text stays sharp.',
  'n-up': 'Pages are shrunk to fit: 2 per sheet is easy to read, 4 suits slides and notes.',
  booklet: 'Print on both sides (flip on the short edge), stack, fold in the middle and staple.',
  'header-footer': 'Fill-ins: {page} {pages} {date} {title}. Hindi works too.',
  metadata: 'These show as the title in PDF readers, WhatsApp previews and search.',
  flatten: 'Filled form fields, ticks and stamps become part of the page so they print exactly as shown.',
  repair: 'Rebuilds the file from everything that can still be read.',
  protect: 'Standard 128-bit PDF password. Keep the original: a forgotten password cannot be recovered.',
  unlock: 'You need the password: this removes it, it does not guess it. Works for most bank and Aadhaar PDFs; some newer AES-locked files need the website.',
  'pdf-word': 'Each page is read with on-device text recognition. Headings, lists, tables and most pictures come across; colours, exact fonts and positions do not.',
  'pdf-text': 'Each page is read with on-device text recognition, so scans work too.',
  ocr: 'The pages look the same; the words become searchable and copyable in any PDF reader.',
  'extract-images': 'Photos come out exactly as stored in the PDF.',
  compress: 'Only the pictures are made smaller. Text stays sharp, and can still be selected and searched.',
};

/** The same three steps as the website's Compress PDF (A4 web/src/pages/pdf/PageTools.tsx). */
const COMPRESS = {
  strong: { label: 'Smallest', maxSide: 1100, quality: 0.6, note: 'Pictures fine on a phone screen' },
  balanced: { label: 'Balanced', maxSide: 1600, quality: 0.72, note: 'Good for WhatsApp, email and upload forms' },
  light: { label: 'Best quality', maxSide: 2400, quality: 0.82, note: 'Pictures stay sharp in print' },
} as const;
type CompressLevel = keyof typeof COMPRESS;

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function useMoreTool(id: ConvertToolId, files: Picked[]) {
  const [angle, setAngle] = useState<'90' | '180' | '270'>('90');
  const [which, setWhich] = useState<'all' | 'portrait' | 'landscape' | 'pick'>('all');
  const [pages, setPages] = useState('');
  const [crop, setCrop] = useState({ top: '10', right: '10', bottom: '10', left: '10' });
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [margin, setMargin] = useState<'0' | '5' | '10'>('5');
  const [scaleUp, setScaleUp] = useState(true);
  const [perSheet, setPerSheet] = useState<'2' | '4' | '6' | '9'>('2');
  const [border, setBorder] = useState(false);
  const [header, setHeader] = useState('');
  const [headerAt, setHeaderAt] = useState<'left' | 'center' | 'right'>('left');
  const [footer, setFooter] = useState('Page {page} of {pages}');
  const [footerAt, setFooterAt] = useState<'left' | 'center' | 'right'>('center');
  const [skipFirst, setSkipFirst] = useState(false);
  const [details, setDetails] = useState<PdfDetails | null>(null);
  const [clean, setClean] = useState(false);
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(true);
  const [script, setScript] = useState<OcrScript>('latin');
  const [skipSmall, setSkipSmall] = useState(true);
  const [level, setLevel] = useState<CompressLevel>('balanced');
  const [grey, setGrey] = useState(false);

  const handles = MORE_TOOLS.has(id);
  const file = files[0];

  /** Called when a PDF is picked: reads what the options need. */
  async function onPicked(picked: Picked) {
    setDetails(null);
    if (id === 'metadata') setDetails(await readDetails(await readBytes(picked.uri)));
  }

  const ready = (() => {
    if (!file) return false;
    if (id === 'delete') return !!pages.trim();
    if (id === 'rotate' && which === 'pick') return !!pages.trim();
    if (id === 'header-footer') return !!(header.trim() || footer.trim());
    if (id === 'metadata') return !!details;
    if (id === 'protect') return !!password && password === again;
    if (id === 'unlock') return !!password;
    return true;
  })();

  async function produce(progress?: ReadProgress): Promise<MoreResult> {
    const bytes = await readBytes(file.uri);
    const base = file.name.replace(/\.pdf$/i, '');
    const pdf = async (out: Uint8Array, suffix: string, extra: Partial<PdfOut> = {}): Promise<MoreResult> => {
      const name = safeName(`${base}${suffix}`);
      const uri = writeFile(out, name);
      const count = extra.locked ? (await pdfInfo(bytes)).pageCount : (await pdfInfo(out)).pageCount;
      return { kind: 'pdf', pdf: { uri, name, pages: count, bytes: out.length, ...extra } };
    };
    switch (id) {
      case 'rotate': {
        const count = (await pdfInfo(bytes)).pageCount;
        return pdf(await rotatePdf(bytes, Number(angle) as 90 | 180 | 270, which === 'pick' ? parsePageRanges(pages, count) : which), ' turned');
      }
      case 'delete': {
        const count = (await pdfInfo(bytes)).pageCount;
        const remove = parsePageRanges(pages, count);
        if (new Set(remove).size >= count) throw new PdfToolError('That would remove every page. Keep at least one.', 'range');
        return pdf(await deletePages(bytes, remove), ' pages removed');
      }
      case 'crop': {
        const mm = (v: string) => Math.max(0, Math.min(80, Number(v) || 0));
        const m = { top: mm(crop.top), right: mm(crop.right), bottom: mm(crop.bottom), left: mm(crop.left) };
        return pdf(await cropPdf(bytes, (_, view) => marginRect(view, m)), ' cropped');
      }
      case 'fit-a4':
        return pdf(await fitToA4(bytes, { orientation, marginMm: Number(margin), scaleUp }), ' A4');
      case 'n-up':
        return pdf(await nUpPdf(bytes, { perSheet: Number(perSheet) as 2 | 4 | 6 | 9, border }), ` ${perSheet} per sheet`);
      case 'booklet':
        return pdf(await bookletPdf(bytes), ' booklet');
      case 'header-footer': {
        const slot = (text: string, at: 'left' | 'center' | 'right'): HeaderFooterSlots | undefined => (text.trim() ? { [at]: text } : undefined);
        return pdf(await addHeaderFooter(bytes, { header: slot(header, headerAt), footer: slot(footer, footerAt), skipFirst, fileName: file.name }, skiaTextRaster), ' labelled');
      }
      case 'metadata':
        if (!details) throw new PdfToolError('Still reading the details.', 'empty');
        return pdf(await writeDetails(bytes, details, { clean }), '');
      case 'flatten':
        return pdf((await flattenPdf(bytes)).bytes, ' flat');
      case 'repair':
        return pdf((await repairPdf(bytes)).bytes, ' repaired');
      case 'protect':
        return pdf(await protectPdf(bytes, { password, allowPrinting: allowPrint, allowCopying: allowCopy }), ' protected', { locked: true });
      case 'unlock':
        return pdf(await unlockPdf(bytes, password), ' unlocked');
      case 'pdf-word':
      case 'pdf-text': {
        const read = await readPages(file.uri, script, progress);
        const doc = toEditableDoc(read.map((r, i) => fromMlKit(r, i)), base);
        const text = docToText(doc);
        if (!text.trim()) throw new PdfToolError('No text was found in this PDF.', 'empty');
        let out: FileOut;
        if (id === 'pdf-word') {
          const { docToDocx } = await import('@/lib/convert/docx-write');
          const docx = await docToDocx(doc, { pageBreaks: true, pictures: await pagePictures(bytes, read) });
          const name = safeName(base, 'docx');
          out = { uri: writeFile(docx, name), name, type: DOCX, bytes: docx.length };
        } else {
          const txt = new TextEncoder().encode(text.replace(/\n/g, '\r\n'));
          const name = safeName(base, 'txt');
          out = { uri: writeFile(txt, name), name, type: 'text/plain', bytes: txt.length };
        }
        return { kind: 'files', title: id === 'pdf-word' ? 'Your Word file is ready' : 'Your text is ready', files: [out], preview: text.slice(0, 600), printHtml: ocrDocHtml(doc) };
      }
      case 'ocr': {
        const read = await readPages(file.uri, script, progress);
        const words: (LayerWord[] | null)[] = read.map((r) => {
          const list: LayerWord[] = [];
          for (const block of r.blocks) for (const line of block.lines) for (const w of line.words) list.push({ text: w.text, x: w.box[0] / r.width, y: w.box[1] / r.height, w: w.box[2] / r.width, h: w.box[3] / r.height });
          return list;
        });
        const out = await addTextLayer(bytes, words);
        if (!out.words) throw new PdfToolError('No words could be read on these pages.', 'empty');
        return pdf(out.bytes, ' searchable');
      }
      case 'extract-images': {
        const { extractPdfImages } = await import('@/lib/convert/pdf-images');
        const found = await extractPdfImages(bytes, { minSide: skipSmall ? 48 : 1, baseName: base });
        if (!found.images.length) throw new PdfToolError(found.tiny ? 'Only small icons were found. Turn off “Skip tiny pictures”.' : 'This PDF has no pictures inside that can be saved.', 'empty');
        const outs: FileOut[] = found.images.map((img) => ({ uri: writeFile(img.bytes, img.name), name: img.name, type: img.type, bytes: img.bytes.length, width: img.width, height: img.height }));
        const images: PdfImage[] = found.images.map((img) => ({ bytes: img.bytes, format: img.type === 'image/png' ? 'png' : 'jpg', width: img.width, height: img.height }));
        return { kind: 'files', title: `${outs.length} ${outs.length === 1 ? 'picture' : 'pictures'} found`, files: outs, images };
      }
      case 'compress': {
        const { phoneRecode } = await import('@/lib/convert/phone-recode');
        const { recode, failed } = phoneRecode();
        const step = COMPRESS[level];
        const out = await compressPdf(
          bytes,
          {
            maxSide: step.maxSide,
            quality: step.quality,
            gray: grey,
            onProgress: (done, total) => {
              if (progress?.cancelled()) throw new PdfToolError('Stopped. Nothing was saved.', 'empty');
              if (done < total) progress?.update(`Shrinking picture ${done + 1} of ${total}…`);
            },
          },
          recode
        );
        // Never offer (or count) a file that is not really smaller.
        if (out.bytes.length >= bytes.length * 0.97) {
          return {
            kind: 'none',
            message:
              failed() > 0 && !out.recoded
                ? 'The pictures in this PDF could not be opened on this phone, so nothing got smaller. Keep the original, or try Compress PDF on the website.'
                : out.images === 0
                  ? 'Nothing got smaller. This PDF has no pictures to shrink, only text and drawings, which are already stored compactly. Keep the original.'
                  : `Nothing got smaller at “${step.label}”: the pictures are already small.${level === 'strong' ? '' : ' Try “Smallest”.'} Keep the original.`,
          };
        }
        return pdf(out.bytes, ' small', { before: bytes.length });
      }
      default:
        throw new PdfToolError('This tool is on the website.', 'invalid');
    }
  }

  const positions = [
    { value: 'left' as const, label: 'Left' },
    { value: 'center' as const, label: 'Centre' },
    { value: 'right' as const, label: 'Right' },
  ];

  let options: ReactNode = null;
  if (file) {
    switch (id) {
      case 'rotate':
        options = (
          <FormSection id="rotate" title="Turn" icon="refresh">
            <SettingGroup title="Turn by">
              <Segmented options={[{ value: '90', label: '90° right' }, { value: '180', label: 'Upside down' }, { value: '270', label: '90° left' }]} value={angle} onChange={setAngle} />
            </SettingGroup>
            <SettingGroup title="Which pages">
              <Segmented options={[{ value: 'all', label: 'All' }, { value: 'portrait', label: 'Upright' }, { value: 'landscape', label: 'Sideways' }, { value: 'pick', label: 'Pick' }]} value={which} onChange={setWhich} columns={2} />
            </SettingGroup>
            {which === 'pick' ? <FormField label="Pages to turn" value={pages} onChangeText={setPages} placeholder="1, 3-4" hint="Use a dash for a range." /> : null}
          </FormSection>
        );
        break;
      case 'delete':
        options = (
          <FormSection id="delete" title="Remove" icon="trash">
            <FormField label="Pages to remove" value={pages} onChangeText={setPages} placeholder="2, 5-7" hint="Use a dash for a range." />
          </FormSection>
        );
        break;
      case 'crop':
        options = (
          <FormSection id="crop" title="Trim the edges (mm)" icon="crop">
            {(['top', 'bottom', 'left', 'right'] as const).map((side) => (
              <FormField key={side} label={side[0].toUpperCase() + side.slice(1)} value={crop[side]} onChangeText={(v) => setCrop({ ...crop, [side]: v })} kind="number" placeholder="10" />
            ))}
          </FormSection>
        );
        break;
      case 'fit-a4':
        options = (
          <FormSection id="fit" title="A4 sheet" icon="resize">
            <SettingGroup title="Sheet">
              <Segmented options={[{ value: 'auto', label: 'Auto' }, { value: 'portrait', label: 'Upright' }, { value: 'landscape', label: 'Sideways' }]} value={orientation} onChange={setOrientation} />
            </SettingGroup>
            <SettingGroup title="Margin">
              <Segmented options={[{ value: '0', label: 'None' }, { value: '5', label: 'Small' }, { value: '10', label: 'Normal' }]} value={margin} onChange={setMargin} />
            </SettingGroup>
            <ToggleRow title="Enlarge small pages" hint="A5, receipts and tickets fill the sheet" value={scaleUp} onChange={setScaleUp} />
          </FormSection>
        );
        break;
      case 'n-up':
        options = (
          <FormSection id="nup" title="Pages per sheet" icon="apps">
            <Segmented options={(['2', '4', '6', '9'] as const).map((v) => ({ value: v, label: v }))} value={perSheet} onChange={setPerSheet} />
            <ToggleRow title="Thin border around each page" value={border} onChange={setBorder} />
          </FormSection>
        );
        break;
      case 'header-footer':
        options = (
          <FormSection id="hf" title="Header & footer" icon="headFoot">
            <FormField label="Header" value={header} onChangeText={setHeader} placeholder="{title}  ·  {date}" autoCapitalize="none" />
            <Segmented options={positions} value={headerAt} onChange={setHeaderAt} />
            <FormField label="Footer" value={footer} onChangeText={setFooter} placeholder="Page {page} of {pages}" autoCapitalize="none" />
            <Segmented options={positions} value={footerAt} onChange={setFooterAt} />
            <ToggleRow title="Skip the first page" hint="For a cover page" value={skipFirst} onChange={setSkipFirst} />
          </FormSection>
        );
        break;
      case 'metadata':
        options = details ? (
          <FormSection id="details" title="Details" icon="information-circle">
            <FormField label="Title" value={details.title} onChangeText={(v) => setDetails({ ...details, title: v })} />
            <FormField label="Author" value={details.author} onChangeText={(v) => setDetails({ ...details, author: v })} kind="name" />
            <FormField label="Subject" value={details.subject} onChangeText={(v) => setDetails({ ...details, subject: v })} />
            <FormField label="Keywords" value={details.keywords} onChangeText={(v) => setDetails({ ...details, keywords: v })} hint="Comma separated" />
            <ToggleRow title="Remove everything else" hint="Program names, dates and hidden details" value={clean} onChange={setClean} />
          </FormSection>
        ) : null;
        break;
      case 'protect':
        options = (
          <FormSection id="protect" title="Password" icon="lock-closed">
            <FormField label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} />
            <FormField label="Type it again" value={again} onChangeText={setAgain} secureTextEntry autoCapitalize="none" autoCorrect={false} error={again && again !== password ? 'The two passwords are different.' : undefined} />
            <ToggleRow title="Allow printing" value={allowPrint} onChange={setAllowPrint} />
            <ToggleRow title="Allow copying text" value={allowCopy} onChange={setAllowCopy} />
          </FormSection>
        );
        break;
      case 'unlock':
        options = (
          <FormSection id="unlock" title="Password" icon="key">
            <FormField label="The PDF’s password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} hint="Bank statements often use your date of birth (DDMMYYYY)." />
          </FormSection>
        );
        break;
      case 'pdf-word':
      case 'pdf-text':
      case 'ocr':
        options = (
          <FormSection id="script" title="Language" icon="language">
            <Segmented options={[{ value: 'latin', label: 'English' }, { value: 'devanagari', label: 'Hindi + English' }]} value={script} onChange={setScript} />
          </FormSection>
        );
        break;
      case 'compress':
        options = (
          <FormSection id="compress" title="Size" icon="contract">
            <SettingGroup title="How small" note={COMPRESS[level].note}>
              <Segmented options={(Object.keys(COMPRESS) as CompressLevel[]).map((value) => ({ value, label: COMPRESS[value].label }))} value={level} onChange={setLevel} />
            </SettingGroup>
            <ToggleRow title="Black and white pictures" hint="Smaller still" value={grey} onChange={setGrey} />
          </FormSection>
        );
        break;
      case 'extract-images':
        options = (
          <FormSection id="images" title="Pictures" icon="images">
            <ToggleRow title="Skip tiny pictures" hint="Icons and lines" value={skipSmall} onChange={setSkipSmall} />
          </FormSection>
        );
        break;
    }
  }

  const note = NOTES[id] ? (
    <ThemedText type="caption" themeColor="textSecondary" style={styles.note}>
      {NOTES[id]}
    </ThemedText>
  ) : null;

  return { handles, options, ready, produce, onPicked, note, actionLabel: ACTION[id] ?? 'Make PDF' };
}

const ACTION: Partial<Record<ConvertToolId, string>> = {
  rotate: 'Turn pages',
  delete: 'Remove pages',
  crop: 'Crop',
  'fit-a4': 'Fit to A4',
  'n-up': 'Make sheets',
  booklet: 'Make booklet',
  'header-footer': 'Add to every page',
  metadata: 'Save details',
  flatten: 'Flatten',
  repair: 'Repair',
  protect: 'Add password',
  unlock: 'Remove password',
  'pdf-word': 'Convert to Word',
  'pdf-text': 'Get the text',
  ocr: 'Make searchable',
  'extract-images': 'Extract pictures',
  compress: 'Compress',
};

/** Progress of a long read: "Reading page 12 of 120", and the overlay's Cancel. */
export type ReadProgress = { update: (message: string) => void; cancelled: () => boolean };

/** The most pages one read goes through on the phone (each page is a full OCR pass). */
export const MAX_READ_PAGES = 200;

/**
 * Every page of a PDF read by ML Kit (on the phone), up to MAX_READ_PAGES. Reports progress, stops when
 * cancelled, and says so when the file is longer than the cap (the rest of the pages are not read).
 */
async function readPages(uri: string, script: OcrScript, progress?: ReadProgress) {
  if (!vision.isAvailable()) throw new Error('Reading text needs the latest Seznik A4 app. Install the new version and try again.');
  const first = await vision.recognizeText(uri, { script, page: 0 });
  const total = Math.min(first.pageCount, MAX_READ_PAGES);
  const results = [first];
  for (let page = 1; page < total; page += 1) {
    if (progress?.cancelled()) throw new PdfToolError('Stopped. Nothing was saved.', 'empty');
    progress?.update(`Reading page ${page + 1} of ${total}…`);
    results.push(await vision.recognizeText(uri, { script, page }));
  }
  if (first.pageCount > MAX_READ_PAGES) {
    toast({
      message: `Read the first ${MAX_READ_PAGES} of ${first.pageCount} pages. Split the PDF to convert the rest.`,
      tone: 'warning',
    });
  }
  return results;
}

/** The photos and logos of the pages that were read, placed where the reader saw them. A PDF that hides them still gives its words. */
async function pagePictures(bytes: Uint8Array, read: { width: number; height: number }[]): Promise<DocxPicture[]> {
  const out: DocxPicture[] = [];
  try {
    const { readPdfPictures } = await import('@/lib/convert/pdf-text');
    const doc = await loadPdf(bytes);
    for (const [page, size] of read.entries()) {
      for (const p of await readPdfPictures(doc, page)) {
        const kx = size.width / p.pageW;
        const ky = size.height / p.pageH;
        out.push({ page, bbox: { x: p.x * kx, y: p.y * ky, w: p.w * kx, h: p.h * ky }, pt: { w: p.w, h: p.h }, bytes: p.bytes, type: p.type });
      }
    }
  } catch {
    // Locked or damaged inside: the words alone.
  }
  return out;
}

/** Pictures on A4 pages (Extract images → print). */
export async function imagesOnA4(images: PdfImage[], name: string): Promise<PdfOut> {
  const bytes = await imagesToPdf(images, { perPage: 1, fit: 'fit', marginMm: 10, orientation: 'auto' });
  const file = safeName(`${name} pictures`);
  return { uri: writeFile(bytes, file), name: file, pages: images.length, bytes: bytes.length };
}

/** The text of PDF to Word / text as an A4 PDF, to print. */
export async function textOnA4(html: string, name: string): Promise<PdfOut> {
  const file = safeName(name);
  const uri = await htmlToPdfFile(html, file);
  const bytes = await readBytes(uri);
  return { uri, name: file, pages: (await pdfInfo(bytes)).pageCount, bytes: bytes.length };
}

const styles = themedStyles(() =>
  StyleSheet.create({
    note: { marginTop: Spacing.two },
  }),
);
