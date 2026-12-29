import {
  Camera,
  Contrast,
  Crop,
  FileDiff,
  LockOpen,
  ScanText,
  Signature,
  Wrench,
  FileMinus,
  FilePenLine,
  Lock,
  type LucideIcon,
  MergePdf,
  SplitPdf,
  Organize,
  Compress,
  PageNumber,
  DocDrop,
  Redact,
  HeadFoot,
  DocInfo,
  ExtractImage,
  RotatePage,
  FitPage,
  NUp,
  BookletIcon,
  Flatten,
  WordToPdf,
  ExcelToPdf,
  PptToPdf,
  JpgToPdf,
  TxtToPdf,
  HtmlToPdf,
  SvgToPdf,
  EpubToPdf,
  MdToPdf,
  RtfToPdf,
  OdtToPdf,
  PdfToWord,
  PdfToPpt,
  PdfToTxt,
  PdfToJpg,
} from '~/components/icons/glyph';

import { CONVERT_TOOLS, TOOL_GROUPS, type ConvertToolId } from '@/lib/convert/tools';
import { usageLine } from '@/lib/convert/usage';
import { ToolPicker } from '~/components/ToolPicker';
import { emptyUsage, useToolUsage } from '~/lib/tools-usage';

import { LimitPanel } from './usage-ui';
import './pdf.css';

export const TOOL_ICON: Record<ConvertToolId, LucideIcon> = {
  edit: FilePenLine,
  images: JpgToPdf,
  word: WordToPdf,
  markdown: MdToPdf,
  text: TxtToPdf,
  sheet: ExcelToPdf,
  html: HtmlToPdf,
  'pdf-images': PdfToJpg,
  merge: MergePdf,
  split: SplitPdf,
  organize: Organize,
  compress: Compress,
  numbers: PageNumber,
  watermark: DocDrop,
  sign: Signature,
  redact: Redact,
  'header-footer': HeadFoot,
  metadata: DocInfo,
  scan: Camera,
  pptx: PptToPdf,
  odt: OdtToPdf,
  rtf: RtfToPdf,
  epub: EpubToPdf,
  svg: SvgToPdf,
  'pdf-word': PdfToWord,
  'pdf-pptx': PdfToPpt,
  'pdf-text': PdfToTxt,
  'extract-images': ExtractImage,
  ocr: ScanText,
  rotate: RotatePage,
  delete: FileMinus,
  crop: Crop,
  'fit-a4': FitPage,
  'n-up': NUp,
  booklet: BookletIcon,
  grayscale: Contrast,
  protect: Lock,
  unlock: LockOpen,
  flatten: Flatten,
  repair: Wrench,
  compare: FileDiff,
};

export const toolPath = (id: ConvertToolId) => (id === 'edit' ? '/pdf/edit' : id === 'sign' ? '/pdf/edit?tool=signature' : id === 'redact' ? '/pdf/edit?tool=redact' : `/pdf/${id}`);

const WEB_TOOLS = CONVERT_TOOLS.filter((t) => t.web);


const ITEMS = WEB_TOOLS.map((t) => ({ href: toolPath(t.id), title: t.title, hint: t.caption, icon: TOOL_ICON[t.id], group: t.group, tag: t.tag, keywords: t.keywords }));

/** /pdf: the PDF & Convert hub. */
export function PdfHub() {
  const tool = useToolUsage();
  const usage = tool.access.state === 'ready' ? (tool.usage ?? emptyUsage()) : null;
  return (
    <>
      <ToolPicker
        title="PDF & Convert"
        caption="Files stay on this device."
        tabs={TOOL_GROUPS.map((g) => ({ id: g.id, title: g.title }))}
        items={ITEMS}
        picks={['/pdf/edit', '/pdf/images', '/pdf/merge', '/pdf/word']}
        searchHint={`Search ${ITEMS.length} tools: word, unlock…`}
        footer={
          <p className="caption pick-foot">
            {usage ? (
              <>
                {usageLine(usage, 'convert')}
                <br />
                {usageLine(usage, 'pdf_save')}
                <br />
              </>
            ) : null}
            Converting and editing happen in this browser. Nothing is uploaded; Seznik only counts how many you did today.
          </p>
        }
      />
      {tool.limit ? <LimitPanel kind={tool.limit.kind} usage={tool.limit.usage} message={tool.limit.message} onClose={tool.clearLimit} /> : null}
    </>
  );
}
