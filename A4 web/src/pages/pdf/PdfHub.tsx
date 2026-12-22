import {
  Combine,
  FileCode,
  FileImage,
  FileMinus,
  FilePenLine,
  FileSpreadsheet,
  FileText,
  FileType,
  Hash,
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
import { Link } from 'react-router';

import { CONVERT_TOOLS, TOOL_GROUPS, type ConvertToolId } from '@/lib/convert/tools';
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
};

const TONE: Record<string, string> = { edit: 'mint', 'to-pdf': 'sky', pages: 'peach', 'from-pdf': 'lilac' };

export const toolPath = (id: ConvertToolId) => (id === 'edit' ? '/pdf/edit' : `/pdf/${id}`);

/** /pdf: the PDF & Convert hub. Tools need a (free) account; the counters show once signed in. */
export function PdfHub() {
  const tool = useToolUsage();
  const usage = tool.access.state === 'ready' ? (tool.usage ?? emptyUsage()) : null;
  return (
    <div className="pdf-page">
      <PageHead eyebrow="PDF & Convert" title="PDF & Convert" caption="Edit PDFs and turn Word, photos, notes and sheets into clean A4 PDFs." />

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

      {TOOL_GROUPS.map((group) => {
        const tools = CONVERT_TOOLS.filter((t) => t.group === group.id && t.web);
        if (!tools.length) return null;
        return (
          <section key={group.id} className="pdf-group fade-in">
            <div className="pdf-group-head">
              <h2>{group.title}</h2>
              <span className="caption">{group.caption}</span>
            </div>
            <div className="pdf-tools">
              {tools.map((t) => {
                const Icon = TOOL_ICON[t.id];
                return (
                  <Link key={t.id} to={toolPath(t.id)} className={`pdf-tool${t.id === 'edit' ? ' featured' : ''}`}>
                    <span className={`ico tone-${TONE[t.group]}`}>
                      <Icon size={t.id === 'edit' ? 28 : 22} />
                    </span>
                    <span>
                      <b>{t.title}</b>
                      <span className="c">{t.caption}</span>
                    </span>
                    {t.tag ? <span className="tag">{t.tag}</span> : null}
                  </Link>
                );
              })}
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
            <b>Free with an account</b>10 conversions and 5 edited PDFs a day. Plus gives 500 of each.
          </span>
        </div>
        <div className="card">
          <ShieldCheck size={20} />
          <span>
            <b>Real redaction</b>Black-out boxes in the editor remove the text under them, not just cover it.
          </span>
        </div>
      </section>
      {tool.limit ? <LimitPanel kind={tool.limit.kind} usage={tool.limit.usage} message={tool.limit.message} onClose={tool.clearLimit} /> : null}
    </div>
  );
}
