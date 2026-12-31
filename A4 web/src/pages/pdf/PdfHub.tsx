import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';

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
  ArrowRight,
  Search,
  Upload,
  X,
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

import { CONVERT_SOURCES, CONVERT_TOOLS, TOOL_GROUPS, type ConvertToolId } from '@/lib/convert/tools';
import { usageLines } from '@/lib/convert/usage';
import { FileIcon } from '~/components/FileIcon';
import { StoryBox } from '~/components/icons/story/StoryIcon';
import { matches, noteOpened, PickList, PickSearch, Suggested, useSuggested } from '~/components/ToolPicker';
import { PageHead } from '~/components/ui';
import { handFile } from '~/lib/hand-file';
import { emptyUsage, useToolUsage } from '~/lib/tools-usage';

import { LimitPanel } from './usage-ui';
import './pdf.css';
import './hub.css';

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


const ITEMS = WEB_TOOLS.map((t) => ({ id: t.id, href: toolPath(t.id), title: t.title, hint: t.caption, icon: TOOL_ICON[t.id], group: t.group, tag: t.tag, keywords: t.keywords }));
const PICKS = ['/pdf/edit', '/pdf/images', '/pdf/merge', '/pdf/word'];

/** /pdf: say what you have, or pick from every tool, section by section. */
export function PdfHub() {
  const tool = useToolUsage();
  const usage = tool.access.state === 'ready' ? (tool.usage ?? emptyUsage()) : null;
  const [query, setQuery] = useState('');
  const suggested = useSuggested(ITEMS, PICKS);
  const found = query.trim() ? matches(ITEMS, query) : null;
  return (
    <>
      <PageHead title="PDF & Convert" caption="Files stay on this device." />
      <div className="pick">
        <PickSearch value={query} onChange={setQuery} hint={`Search ${ITEMS.length} tools: word, unlock…`} />
        {found ? (
          found.length ? (
            <PickList items={found} />
          ) : (
            <div className="card empty">
              <Search size={28} />
              <p>Nothing matches “{query.trim()}”. Try a shorter word.</p>
            </div>
          )
        ) : (
          <>
            <Chooser />
            <Suggested items={suggested} />
            <div className="ch-groups">
              {TOOL_GROUPS.map((g) => (
                <section key={g.id} className="ch-group" aria-labelledby={`ch-${g.id}`}>
                  <h2 id={`ch-${g.id}`}>{g.title}</h2>
                  <p>{g.caption}</p>
                  <div className="ch-tools">
                    {ITEMS.filter((t) => t.group === g.id).map((t) => (
                      <Link key={t.href} to={t.href} title={t.hint} onClick={() => noteOpened(t.href)}>
                        <StoryBox className="ch-ico">
                          <t.icon size={40} />
                        </StoryBox>
                        <span>{t.title}</span>
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </>
        )}
        <p className="caption pick-foot">
          {usage
            ? usageLines(usage).map((line) => (
                <span key={line}>
                  {line}
                  <br />
                </span>
              ))
            : null}
          Converting and editing happen in this browser. Nothing is uploaded; Seznik only counts how many you did today.
        </p>
      </div>
      {tool.limit ? <LimitPanel kind={tool.limit.kind} usage={tool.limit.usage} message={tool.limit.message} onClose={tool.clearLimit} /> : null}
    </>
  );
}

const extOf = (name: string) => name.slice(name.lastIndexOf('.') + 1).toLowerCase();

/** "Turn my … into": pick a kind of file, or drop a file and the tool opens with it already in. */
function Chooser() {
  const [params] = useSearchParams();
  const [id, setId] = useState(params.get('from') ?? CONVERT_SOURCES[0].id);
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState('');
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const source = CONVERT_SOURCES.find((s) => s.id === id) ?? CONVERT_SOURCES[0];
  // With a real file in hand, only the tools that take exactly that kind of file.
  const tools = source.tools.flatMap((toolId) => {
    const item = ITEMS.find((t) => t.id === toolId);
    if (!item) return [];
    const accept = CONVERT_TOOLS.find((t) => t.id === toolId)?.accept ?? '';
    const fits = !file || accept.split(',').some((a) => a === `.${extOf(file.name)}` || (a === 'image/*' && extOf(file.name) !== 'svg'));
    return fits ? [item] : [];
  });

  const take = (next: File | undefined) => {
    if (!next) return;
    const ext = extOf(next.name);
    const match = CONVERT_SOURCES.find((s) => s.ext.includes(ext));
    if (!match || ext === 'doc' || ext === 'ppt') {
      setFile(null);
      setProblem(match ? `Old .${ext} files can’t be read here. Save it as .${ext}x first, then drop it again.` : `${next.name} is not a kind of file these tools can read.`);
      return;
    }
    setProblem('');
    setFile(next);
    setId(match.id);
  };

  return (
    <section
      className={`ch${over ? ' is-over' : ''}`}
      aria-label="Turn a file into another kind"
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files[0]);
      }}>
      <div className="ch-head">
        <h2>Turn my…</h2>
        <button type="button" className="ch-drop" onClick={() => input.current?.click()}>
          <Upload size={17} /> Choose a file, or drop it here
        </button>
        <input
          ref={input}
          type="file"
          hidden
          accept={CONVERT_SOURCES.flatMap((s) => s.ext.map((e) => `.${e}`)).join(',')}
          onChange={(e) => {
            take(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
      <div className="ch-from" role="group" aria-label="What you have">
        {CONVERT_SOURCES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={s.id === source.id}
            onClick={() => {
              setId(s.id);
              setFile(null);
              setProblem('');
            }}>
            <FileIcon name={s.sample} size={38} />
            <span>{s.label}</span>
          </button>
        ))}
      </div>
      <p className="ch-into" aria-live="polite">
        {problem ? (
          problem
        ) : file ? (
          <>
            <b>{file.name}</b>
            <button type="button" className="icon-btn" aria-label="Remove this file" onClick={() => setFile(null)}>
              <X size={14} />
            </button>
          </>
        ) : (
          '…into'
        )}
      </p>
      <div className="ch-to" key={`${source.id}-${file?.name ?? ''}`}>
        {tools.map((t, i) => (
          <Link
            key={t.href}
            to={t.href}
            style={{ animationDelay: `${i * 35}ms` }}
            onClick={() => {
              noteOpened(t.href);
              if (file) handFile(file, t.href.split('?')[0]);
            }}>
            <StoryBox className="ch-ico">
              <t.icon size={40} />
            </StoryBox>
            <span>
              <b>{t.title}</b>
              <small>{t.hint}</small>
            </span>
            <ArrowRight size={16} className="ch-go" />
          </Link>
        ))}
      </div>
    </section>
  );
}
