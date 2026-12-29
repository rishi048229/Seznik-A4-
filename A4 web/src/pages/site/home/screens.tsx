/**
 * Real-looking app screens for the home page (from the V11 lab), built in HTML/CSS and driven by a progress value `t` (see engine.ts).
 * Screens are authored at fixed pixel sizes (browser 720 × 450, phone 300 × 620) and scaled with <Fit>.
 */
import { Battery, Check, ChevronLeft, Cloud, FileText, Home, Layers, Palette, Printer, Search, Signal, Wifi, Morph } from '~/components/icons/glyph';
import type { CSSProperties, ReactNode } from 'react';

import { PRINTER_PHOTO_INFO, type PrinterPhotoModel } from '~/components/PrinterPhoto';

import type { Flow } from './content';
import { Fit, Sheet, type DocKind } from './docs';
import { lerp, ph, seg, typed, win } from './engine';

/* ------------------------------------------------------------ frames */

export function Browser({ title = 'Seznik Studio', children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <Fit w={720} h={450} className={`s-browser ${className ?? ''}`}>
      <div className="s-win">
        <div className="s-win-bar">
          <span className="s-dots">
            <i />
            <i />
            <i />
          </span>
          <span className="s-win-tab">
            <span className="s-logo-dot" />
            {title}
          </span>
          <span className="s-win-sync">
            <Cloud size={12} /> Synced
          </span>
        </div>
        <div className="s-win-body">{children}</div>
      </div>
    </Fit>
  );
}

export function Phone({ children, className, dark }: { children: ReactNode; className?: string; dark?: boolean }) {
  return (
    <Fit w={300} h={620} className={`s-phone ${className ?? ''}`}>
      <div className={`s-ph ${dark ? 's-ph-dark' : ''}`}>
        <div className="s-ph-screen">
          <div className="s-ph-status">
            <span>10:24</span>
            <span className="s-ph-notch" />
            <span className="s-ph-icons">
              <Signal size={11} />
              <Wifi size={11} />
              <Battery size={13} />
            </span>
          </div>
          {children}
        </div>
      </div>
    </Fit>
  );
}

/* ------------------------------------------------------------ printer */

/** Photo, aspect and paper slot come from the shared PrinterPhoto info; `led` is where the status light sits. */
export const PRINTERS = {
  'a4-lite': { ...PRINTER_PHOTO_INFO['a4-lite'], led: { x: 0.106, y: 0.27 } },
  'a4-hd': { ...PRINTER_PHOTO_INFO['a4-hd'], led: { x: 0.183, y: 0.33 } },
};
export type PrinterModel = PrinterPhotoModel;

/** The printer photo with a sheet sliding out of its slot. `p` is how far the sheet is out (0..1). */
export function PrinterFeed({
  model = 'a4-lite',
  p,
  kind,
  fill,
  busy,
  className,
  style,
}: {
  model?: PrinterModel;
  p: number;
  kind: DocKind;
  fill?: Record<string, string>;
  busy?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const info = PRINTERS[model];
  return (
    <div className={`s-pf ${className ?? ''}`} style={{ aspectRatio: String(info.aspect), ...style }}>
      <span className="s-pf-shadow" aria-hidden />
      <img src={info.src} alt={info.name} width={2000} height={Math.round(2000 / info.aspect)} draggable={false} />
      {busy ? <span className="s-pf-led" style={{ left: `${info.led.x * 100}%`, top: `${info.led.y * 100}%` }} aria-hidden /> : null}
      <div
        className="s-pf-feed"
        aria-hidden
        style={{ top: `${info.slot.y * 100}%`, left: `${info.slot.x0 * 100}%`, width: `${(info.slot.x1 - info.slot.x0) * 100}%` }}>
        <div className="s-pf-paper" style={{ transform: `translateY(${(p - 1) * 8}%)`, clipPath: `inset(0 0 ${(1 - p) * 100}% 0)` }}>
          <Sheet kind={kind} fill={fill} />
          {p > 0 && p < 1 ? <span className="s-pf-edge" style={{ top: `${p * 100}%` }} /> : null}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ pointer */

type Pt = [number, number, number];
function along(pts: Pt[], t: number): [number, number] {
  if (t <= pts[0][0]) return [pts[0][1], pts[0][2]];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const k = ph(t, pts[i - 1][0], pts[i][0]);
      return [lerp(pts[i - 1][1], pts[i][1], k), lerp(pts[i - 1][2], pts[i][2], k)];
    }
  }
  const last = pts[pts.length - 1];
  return [last[1], last[2]];
}

export function Cursor({ pts, t, clicks = [], hidden }: { pts: Pt[]; t: number; clicks?: number[]; hidden?: boolean }) {
  const [x, y] = along(pts, t);
  const down = clicks.some((c) => t >= c && t < c + 0.03);
  return (
    <div className="s-cursor" style={{ transform: `translate(${x}px, ${y}px)`, opacity: hidden ? 0 : 1 }} aria-hidden>
      {clicks.map((c) => {
        const k = seg(t, c, c + 0.07);
        return k > 0 && k < 1 ? <span key={c} className="s-ripple" style={{ opacity: 1 - k, transform: `translate(-50%, -50%) scale(${0.4 + k * 1.4})` }} /> : null;
      })}
      <svg width="20" height="22" viewBox="0 0 20 22" style={{ transform: `scale(${down ? 0.86 : 1})` }}>
        <path d="M2 2 L2 17 L6.2 13.2 L9 20 L12 18.8 L9.2 12.2 L15 12.2 Z" fill="#0d1b2a" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function Tap({ x, y, at, t }: { x: number; y: number; at: number; t: number }) {
  const k = seg(t, at - 0.03, at + 0.06);
  if (k <= 0 || k >= 1) return null;
  return <span className="s-tap" style={{ left: x, top: y, opacity: k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65, transform: `translate(-50%, -50%) scale(${0.5 + k})` }} aria-hidden />;
}

/* ------------------------------------------------------------ small bits */

export const EXT_COLOR: Record<string, string> = {
  DOCX: '#2f6fd6',
  MD: '#334155',
  TXT: '#5b6470',
  JPG: '#d9822b',
  PNG: '#c2671b',
  PDF: '#d64545',
  XLSX: '#1d8a4e',
  CSV: '#1d8a4e',
  HTML: '#e0601f',
  TPL: '#007a36',
  SCAN: '#6b4fd1',
  IMG: '#d9822b',
  ID: '#0e7490',
};

export function FileIcon({ ext, size = 40 }: { ext: string; size?: number }) {
  return (
    <span className="s-file" style={{ width: size, height: size * 1.25, ['--c' as string]: EXT_COLOR[ext] ?? '#334155' }}>
      <span className="s-file-fold" />
      <b style={{ fontSize: size * 0.24 }}>{ext}</b>
    </span>
  );
}

const FIELD_LABELS: Partial<Record<DocKind, [string, string]>> = {
  certificate: ['Name', 'Address'],
  notice: ['Reference no.', 'Name'],
  worksheet: ['Child’s name', 'Practice'],
  offer: ['Item', 'Price'],
};

export function fillFor(kind: DocKind, values: string[]): Record<string, string> {
  if (kind === 'certificate') return { name: values[0], place: values[1] };
  if (kind === 'notice') return { ref: values[0], name: values[1] };
  if (kind === 'worksheet') return { name: values[0] };
  if (kind === 'offer') return { item: values[0], price: values[1] };
  return {};
}

const TEMPLATE_SETS: Record<string, DocKind[]> = {
  certificate: ['certificate', 'notice', 'resume', 'offer'],
  notice: ['notice', 'certificate', 'bill', 'resume'],
  worksheet: ['worksheet', 'idphotos', 'stencil', 'notes'],
  offer: ['offer', 'bill', 'certificate', 'stencil'],
};

const STUDIO_NAV = [
  { icon: Home, label: 'Home' },
  { icon: Palette, label: 'Canvas' },
  { icon: FileText, label: 'PDF editor' },
  { icon: Layers, label: 'Converters' },
  { icon: Printer, label: 'Printer' },
];

/* ------------------------------------------------------------ web Studio flow (hero) */

/** One loop of the web Studio: a file is dropped (or a template picked), it becomes an A4 page, Print is pressed. */
export function StudioFlow({ flow, t, accent }: { flow: Flow; t: number; accent: string }) {
  const convert = flow.mode === 'convert';
  const nav = convert ? 3 : 1;
  const values = flow.fields.map((f, i) => typed(f, ph(t, 0.3 + i * 0.1, 0.38 + i * 0.1)));
  const fill = convert ? {} : fillFor(flow.doc, values);
  const a = win(t, -0.1, 0.27, 0.03);
  const b = convert ? win(t, 0.3, 0.48, 0.03) : 0;
  const c = convert ? seg(t, 0.49, 0.53) : seg(t, 0.27, 0.31);
  const printing = seg(t, 0.66, 0.92);
  const done = t > 0.93;
  const templates = TEMPLATE_SETS[flow.doc] ?? TEMPLATE_SETS.certificate;
  const labels = FIELD_LABELS[flow.doc] ?? ['Field', 'Field'];

  const cursor: Pt[] = convert
    ? [
        [0, 520, 380],
        [0.5, 470, 380],
        [0.6, 120, 318],
        [0.9, 120, 318],
        [1, 520, 380],
      ]
    : [
        [0, 470, 360],
        [0.18, 80, 150],
        [0.28, 80, 150],
        [0.42, 200, 150],
        [0.6, 120, 318],
        [0.9, 120, 318],
        [1, 470, 360],
      ];
  const fileIn = ph(t, 0.03, 0.2);

  return (
    <div className="s-studio" style={{ ['--acc' as string]: accent }}>
      <aside className="s-side">
        <div className="s-brand">
          <span className="s-logo-dot" /> Seznik
        </div>
        {STUDIO_NAV.map((n, i) => (
          <div key={n.label} className={`s-side-item ${i === nav ? 'on' : ''}`}>
            <n.icon size={14} />
            {n.label}
          </div>
        ))}
        <div className="s-side-printer">
          <span className="s-live" />
          A4 Lite
          <small>Connected</small>
        </div>
      </aside>
      <main className="s-main">
        <div className="s-main-head">
          <div>
            <small>{convert ? 'Converters' : flow.tool}</small>
            <b>{convert ? flow.tool : flow.file}</b>
          </div>
          <span className="s-search">
            <Search size={12} /> Search tools
          </span>
        </div>

        {/* A: drop zone / template grid */}
        <div className="s-layer" style={{ opacity: a }}>
          {convert ? (
            <div className={`s-drop ${fileIn > 0.92 ? 'is-over' : ''}`}>
              <FileIcon ext="PDF" size={30} />
              <b>Drop a Word, Markdown or image file</b>
              <small>It becomes an A4 PDF, ready to edit or print</small>
            </div>
          ) : (
            <div className="s-tgrid">
              {templates.map((k, i) => (
                <div key={k + i} className={`s-tcard ${i === 0 && t > 0.2 ? 'is-picked' : ''}`}>
                  <div className="s-tcard-sheet">
                    <Sheet kind={k} />
                  </div>
                  <span className={`s-badge ${i % 2 ? 'free' : 'plus'}`}>{i % 2 ? 'Free' : 'Plus'}</span>
                </div>
              ))}
            </div>
          )}
          {convert ? (
            <div
              className="s-flying"
              style={{
                transform: `translate(${lerp(470, 210, fileIn)}px, ${lerp(-60, 150, fileIn)}px) rotate(${lerp(10, 0, fileIn)}deg) scale(${lerp(1, 0.9, seg(t, 0.2, 0.26))})`,
                opacity: fileIn > 0 ? 1 - seg(t, 0.24, 0.28) : 0,
              }}>
              <FileIcon ext={flow.kind} size={30} />
              <span>
                <b>{flow.file}</b>
                <small>{flow.kind === 'MD' ? '6 KB' : '48 KB'}</small>
              </span>
            </div>
          ) : null}
        </div>

        {/* B: converting */}
        {convert ? (
          <div className="s-layer s-convert" style={{ opacity: b }}>
            <div className="s-convert-row">
              <FileIcon ext={flow.kind} size={44} />
              <span className="s-convert-arrow">
                <i style={{ width: `${ph(t, 0.3, 0.47) * 100}%` }} />
              </span>
              <FileIcon ext="PDF" size={44} />
            </div>
            <b>Converting {flow.tool}</b>
            <div className="s-bar">
              <i style={{ width: `${ph(t, 0.3, 0.47) * 100}%` }} />
            </div>
            <small>{Math.round(ph(t, 0.3, 0.47) * 100)}% · keeps fonts, headings and tables</small>
          </div>
        ) : null}

        {/* C: page ready */}
        <div className="s-layer s-ready" style={{ opacity: c }}>
          <div className="s-ready-left">
            {convert ? (
              <div className="s-ready-file">
                <FileIcon ext="PDF" size={30} />
                <span>
                  <b>{flow.file.replace(/\.\w+$/, '.pdf')}</b>
                  <small>1 page · A4 · 216 mm</small>
                </span>
              </div>
            ) : (
              <div className="s-form">
                {labels.map((label, i) => (
                  <label key={label}>
                    <small>{label}</small>
                    <span className={`s-input ${t > 0.3 + i * 0.1 && t < 0.4 + i * 0.1 ? 'is-focus' : ''}`}>
                      {values[i]}
                      {t > 0.3 + i * 0.1 && t < 0.4 + i * 0.1 ? <i className="s-caret" /> : null}
                    </span>
                  </label>
                ))}
              </div>
            )}
            <div className="s-actions">
              <span className="s-btn">Edit PDF</span>
              <span className="s-btn">Save PDF</span>
            </div>
            <span className={`s-btn s-btn-print ${t > 0.64 && t < 0.68 ? 'is-down' : ''}`}>
              <Printer size={14} /> Print on A4 Lite
            </span>
          </div>
          <div className="s-ready-sheet">
            <Sheet kind={flow.doc} fill={fill} />
          </div>
        </div>

        {/* toast */}
        <div className="s-toast" style={{ opacity: win(t, 0.68, 0.98, 0.03), transform: `translateY(${(1 - ph(t, 0.66, 0.72)) * 16}px)` }}>
          <Morph when={done} on={Check} off={Printer} size={14} className={done ? 's-ok' : undefined} />
          <span>{done ? 'Printed · 1 page' : 'Printing on Seznik A4 Lite'}</span>
          <span className="s-bar s-bar-sm">
            <i style={{ width: `${printing * 100}%` }} />
          </span>
        </div>

        <Cursor pts={cursor} t={t} clicks={convert ? [0.64] : [0.2, 0.64]} />
      </main>
    </div>
  );
}

/* ------------------------------------------------------------ phone app flow */

const FILE_ROWS: Record<string, { name: string; ext: string; meta: string }[]> = {
  DOCX: [
    { name: 'Vakalatnama_scan.jpg', ext: 'JPG', meta: 'Yesterday' },
    { name: 'Affidavit_draft.docx', ext: 'DOCX', meta: 'Just now · from client' },
    { name: 'Rent_agreement.pdf', ext: 'PDF', meta: 'Mon' },
    { name: 'Case_notes.md', ext: 'MD', meta: '12 Dec' },
  ],
  MD: [
    { name: 'Physics_ch2.pdf', ext: 'PDF', meta: 'Yesterday' },
    { name: 'Biology_ch6.md', ext: 'MD', meta: 'Just now' },
    { name: 'Lab_record.docx', ext: 'DOCX', meta: 'Mon' },
    { name: 'Timetable.jpg', ext: 'JPG', meta: '10 Dec' },
  ],
};

/** One loop of the phone app: open a file (or a template), fill it, tap Print, watch it print. */
export function AppFlow({ flow, t, accent }: { flow: Flow; t: number; accent: string }) {
  const convert = flow.mode === 'convert';
  const values = flow.fields.map((f, i) => typed(f, ph(t, 0.3 + i * 0.08, 0.37 + i * 0.08)));
  const fill = convert ? {} : fillFor(flow.doc, values);
  const rows = FILE_ROWS[flow.kind] ?? FILE_ROWS.DOCX;
  const templates = TEMPLATE_SETS[flow.doc] ?? TEMPLATE_SETS.certificate;
  const labels = FIELD_LABELS[flow.doc] ?? ['Field', 'Field'];
  const a = win(t, -0.1, 0.25, 0.03);
  const b = win(t, 0.27, 0.47, 0.03);
  const c = seg(t, 0.47, 0.51);
  const sheetUp = ph(t, 0.66, 0.72);
  const prog = ph(t, 0.7, 0.92);
  const done = t > 0.93;

  return (
    <div className="s-app" style={{ ['--acc' as string]: accent }}>
      <div className="s-app-head">
        <span className="s-app-title">
          {t > 0.27 ? <ChevronLeft size={16} /> : null}
          {t < 0.27 ? (convert ? 'Open a file' : 'Templates') : t < 0.47 ? (convert ? flow.tool : 'Fill in') : 'Preview'}
        </span>
        <span className="s-app-chip">
          <span className="s-live" /> A4 Lite
        </span>
      </div>

      <div className="s-app-body">
        {/* A */}
        <div className="s-layer" style={{ opacity: a }}>
          {convert ? (
            <div className="s-files">
              <small className="s-cap">Recent</small>
              {rows.map((r, i) => (
                <div key={r.name} className={`s-row ${i === 1 && t > 0.16 ? 'is-hot' : ''}`}>
                  <FileIcon ext={r.ext} size={26} />
                  <span>
                    <b>{r.name}</b>
                    <small>{r.meta}</small>
                  </span>
                </div>
              ))}
              <div className="s-tools-strip">
                {['Word → PDF', 'Markdown → PDF', 'Image → PDF'].map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </div>
            </div>
          ) : (
            <div className="s-app-tgrid">
              {templates.map((k, i) => (
                <div key={k + i} className={`s-tcard ${i === 0 && t > 0.18 ? 'is-picked' : ''}`}>
                  <div className="s-tcard-sheet">
                    <Sheet kind={k} />
                  </div>
                  <span className={`s-badge ${i % 2 ? 'free' : 'plus'}`}>{i % 2 ? 'Free' : 'Plus'}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* B */}
        <div className="s-layer" style={{ opacity: b }}>
          {convert ? (
            <div className="s-app-convert">
              <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden>
                <circle cx="60" cy="60" r="50" fill="none" stroke="#e6e9ee" strokeWidth="8" />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke={accent}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={314}
                  strokeDashoffset={314 * (1 - ph(t, 0.28, 0.46))}
                  transform="rotate(-90 60 60)"
                />
              </svg>
              <b>{Math.round(ph(t, 0.28, 0.46) * 100)}%</b>
              <span className="s-app-convert-files">
                <FileIcon ext={flow.kind} size={24} /> → <FileIcon ext="PDF" size={24} />
              </span>
              <small>{flow.file}</small>
            </div>
          ) : (
            <div className="s-app-form">
              <div className="s-app-mini">
                <Sheet kind={flow.doc} fill={fill} />
              </div>
              {labels.map((label, i) => (
                <label key={label}>
                  <small>{label}</small>
                  <span className={`s-input ${t > 0.3 + i * 0.08 && t < 0.38 + i * 0.08 ? 'is-focus' : ''}`}>
                    {values[i]}
                    {t > 0.3 + i * 0.08 && t < 0.38 + i * 0.08 ? <i className="s-caret" /> : null}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* C */}
        <div className="s-layer s-app-preview" style={{ opacity: c }}>
          <div className="s-app-sheet">
            <Sheet kind={flow.doc} fill={fill} />
          </div>
          <div className="s-app-meta">A4 · 1 page · black</div>
          <span className={`s-app-print ${t > 0.62 && t < 0.66 ? 'is-down' : ''}`}>
            <Printer size={16} /> Print
          </span>
        </div>

        {/* D: printing sheet */}
        <div className="s-app-sheetup" style={{ transform: `translateY(${(1 - sheetUp) * 110}%)` }}>
          <span className="s-grab" />
          <div className="s-app-sheetup-row">
            <Morph when={done} on={Check} off={Printer} size={18} className={done ? 's-ok' : undefined} />
            <span>
              <b>{done ? 'Printed' : 'Printing…'}</b>
              <small>Page 1 of 1 · Seznik A4 Lite</small>
            </span>
          </div>
          <span className="s-bar">
            <i style={{ width: `${prog * 100}%` }} />
          </span>
        </div>

        <Tap x={convert ? 150 : 76} y={convert ? 128 : 106} at={0.2} t={t} />
        <Tap x={150} y={478} at={0.63} t={t} />
      </div>
    </div>
  );
}

