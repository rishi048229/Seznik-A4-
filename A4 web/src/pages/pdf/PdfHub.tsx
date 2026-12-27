import {
  BookOpen,
  BookOpenText,
  Camera,
  Combine,
  Contrast,
  Crop,
  EyeOff,
  FileCode,
  FileDiff,
  Grid2x2,
  Info,
  Layers,
  LockOpen,
  Maximize,
  PanelTop,
  Presentation,
  RotateCw,
  ScanText,
  Search,
  Shapes,
  Signature,
  Trash2,
  Wrench,
  X,
  FileImage,
  FileMinus,
  FilePenLine,
  FileSpreadsheet,
  FileText,
  FileType,
  Hash,
  ImageDown,
  Images,
  LayoutGrid,
  Lock,
  Minimize2,
  Scissors,
  ShieldCheck,
  Smartphone,
  Stamp,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { CONVERT_TOOLS, searchTools, TOOL_GROUPS, type ConvertGroup, type ConvertToolId } from '@/lib/convert/tools';
import { PageHead } from '~/components/ui';
import { emptyUsage, useToolUsage } from '~/lib/tools-usage';

import { LimitPanel, UsageMeter } from './usage-ui';
import './pdf.css';

export const TOOL_ICON: Record<ConvertToolId, LucideIcon> = {
  edit: FilePenLine,
  images: FileImage,
  word: FileText,
  markdown: FileCode,
  text: FileType,
  sheet: FileSpreadsheet,
  html: FileCode,
  'pdf-images': Images,
  merge: Combine,
  split: Scissors,
  organize: LayoutGrid,
  compress: Minimize2,
  numbers: Hash,
  watermark: Stamp,
  sign: Signature,
  redact: EyeOff,
  'header-footer': PanelTop,
  metadata: Info,
  scan: Camera,
  pptx: Presentation,
  odt: FileText,
  rtf: FileType,
  epub: BookOpenText,
  svg: Shapes,
  'pdf-word': FileText,
  'pdf-pptx': Presentation,
  'pdf-text': ScanText,
  'extract-images': ImageDown,
  ocr: ScanText,
  rotate: RotateCw,
  delete: Trash2,
  crop: Crop,
  'fit-a4': Maximize,
  'n-up': Grid2x2,
  booklet: BookOpen,
  grayscale: Contrast,
  protect: Lock,
  unlock: LockOpen,
  flatten: Layers,
  repair: Wrench,
  compare: FileDiff,
};

const TONE: Record<ConvertGroup, string> = { edit: 'mint', 'to-pdf': 'sky', pages: 'peach', 'from-pdf': 'lilac', print: 'sun', secure: 'mint' };

export const toolPath = (id: ConvertToolId) => (id === 'edit' ? '/pdf/edit' : id === 'sign' ? '/pdf/edit?tool=signature' : id === 'redact' ? '/pdf/edit?tool=redact' : `/pdf/${id}`);

const WEB_TOOLS = CONVERT_TOOLS.filter((t) => t.web);


/** /pdf: the PDF & Convert hub. Works signed out (counted in this browser); the server counts once signed in. */
export function PdfHub() {
  const tool = useToolUsage();
  const usage = tool.access.state === 'ready' ? (tool.usage ?? emptyUsage()) : null;
  const [query, setQuery] = useState('');
  const [only, setOnly] = useState<ConvertGroup | 'new' | null>(null);
  const found = query.trim() ? searchTools(WEB_TOOLS, query) : null;
  const shown = (list: typeof WEB_TOOLS) => (only === 'new' ? list.filter((t) => t.tag === 'New') : list);
  return (
    <div className="pdf-page">
      <PageHead eyebrow="PDF & Convert" title="PDF & Convert" caption={`${WEB_TOOLS.length} tools to edit, convert, fix and print PDFs on clean A4 pages.`} />

      <section className="pdf-hero fade-in">
        <div>
          <span className="pdf-hero-eyebrow">
            <ShieldCheck size={15} /> Private by design
          </span>
          <h1>Every PDF job, right in your browser.</h1>
          <p>Sign forms, fill them in, white-out a mistake, join files for an office submission, or turn a Word letter into a PDF. Then print it on your Seznik A4 printer.</p>
          <div className="pdf-hero-cta">
            <Link to="/pdf/edit" className="btn btn-light">
              <FilePenLine size={18} /> Edit a PDF
            </Link>
            <Link to="/pdf/word" className="btn btn-ghost" style={{ background: 'rgba(255,255,255,.08)', color: '#fff', borderColor: 'rgba(255,255,255,.25)' }}>
              <FileText size={18} /> Word to PDF
            </Link>
          </div>
          <div className="pdf-hero-trust">
            <span>
              <Lock size={14} /> Files never leave this device
            </span>
            <span>
              <WifiOff size={14} /> Works on a weak connection
            </span>
            <span>
              <Smartphone size={14} /> Same tools in the app
            </span>
          </div>
        </div>
        <div className="pdf-hero-art" aria-hidden>
          <div className="pdf-sheet a">
            <i className="h" />
            <i />
            <i className="s" />
            <i />
            <i />
            <i className="s" />
          </div>
          <div className="pdf-sheet c">
            <i className="h" />
            <i />
            <i />
            <i className="s" />
          </div>
          <div className="pdf-sheet b">
            <span className="badge">PDF</span>
            <i className="h" />
            <i />
            <i className="hl" />
            <i className="s" />
            <i />
            <div className="sig">
              <svg width="90" height="26" viewBox="0 0 90 26">
                <path d="M2 18c8-14 14-14 12 0s8-12 14-6 6 8 12-2 10 4 16 2 10-8 16-6" fill="none" stroke="#1b3cb0" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {usage ? <UsageMeter usage={usage} /> : null}

      <div className="pdf-find fade-in">
        <label className="pdf-find-box">
          <Search size={18} />
          <input type="search" placeholder={`Search ${WEB_TOOLS.length} tools: “unlock”, “word”, “aadhaar”, “2 per page”…`} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search PDF tools" />
          {query ? (
            <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => setQuery('')}>
              <X size={16} />
            </button>
          ) : null}
        </label>
        {!found ? (
          <div className="pdf-find-chips" role="group" aria-label="Show">
            <button type="button" className={`pdf-pick${only === null ? ' on' : ''}`} onClick={() => setOnly(null)}>
              All
            </button>
            <button type="button" className={`pdf-pick${only === 'new' ? ' on' : ''}`} onClick={() => setOnly(only === 'new' ? null : 'new')}>
              New
            </button>
            {TOOL_GROUPS.map((g) => (
              <button key={g.id} type="button" className={`pdf-pick${only === g.id ? ' on' : ''}`} onClick={() => setOnly(only === g.id ? null : g.id)}>
                {g.title}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {found ? (
        <section className="pdf-group fade-in">
          <div className="pdf-group-head">
            <h2>{found.length ? `${found.length} ${found.length === 1 ? 'tool' : 'tools'} found` : 'No tool matches'}</h2>
            {!found.length ? <span className="caption">Try a shorter word, like “pdf”, “page” or “image”.</span> : null}
          </div>
          <div className="pdf-tools">{found.map((t) => <ToolCard key={t.id} t={t} />)}</div>
        </section>
      ) : null}

      {found ? null : TOOL_GROUPS.map((group) => {
        if (only && only !== 'new' && only !== group.id) return null;
        const tools = shown(WEB_TOOLS.filter((t) => t.group === group.id));
        if (!tools.length) return null;
        return (
          <section key={group.id} className="pdf-group fade-in">
            <div className="pdf-group-head">
              <h2>{group.title}</h2>
              <span className="caption">{group.caption}</span>
            </div>
            <div className="pdf-tools">
              {tools.map((t) => (
                <ToolCard key={t.id} t={t} featured={t.id === 'edit' && !only} />
              ))}
            </div>
          </section>
        );
      })}

      <section className="pdf-privacy">
        <div className="card">
          <Lock size={20} />
          <span>
            <b>Nothing is uploaded</b>Converting and editing happen in this browser. Seznik only counts how many you did today.
          </span>
        </div>
        <div className="card">
          <FileMinus size={20} />
          <span>
            <b>Free, no account needed</b>10 conversions and 5 edited PDFs a day. Plus gives 500 of each.
          </span>
        </div>
        <div className="card">
          <ShieldCheck size={20} />
          <span>
            <b>Real redaction</b>Redact removes the text under the black boxes, not just covers it.
          </span>
        </div>
      </section>
      {tool.limit ? <LimitPanel kind={tool.limit.kind} usage={tool.limit.usage} message={tool.limit.message} onClose={tool.clearLimit} /> : null}
    </div>
  );
}

function ToolCard({ t, featured }: { t: (typeof WEB_TOOLS)[number]; featured?: boolean }) {
  const Icon = TOOL_ICON[t.id];
  return (
    <Link to={toolPath(t.id)} className={`pdf-tool${featured ? ' featured' : ''}`}>
      <span className={`ico tone-${TONE[t.group]}`}>
        <Icon size={featured ? 28 : 22} />
      </span>
      <span>
        <b>{t.title}</b>
        <span className="c">{t.caption}</span>
      </span>
      {t.tag ? <span className="tag">{t.tag}</span> : null}
    </Link>
  );
}
