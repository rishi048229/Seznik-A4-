/**
 * Looping product demos (from the V11 lab): Canvas and PDF editor.
 * Each shows the web Studio and the phone app together, both driven by one progress value `t`.
 */
import {
  Check,
  Cloud,
  Crown,
  Highlighter,
  ImageIcon,
  Layers,
  PenLine,
  Printer,
  QrCode,
  RotateCw,
  Save,
  Send,
  Shapes,
  Smile,
  Type,
  Morph,
} from '~/components/icons/glyph';

import { Sheet, type DocKind } from './docs';
import { lerp, ph, seg, typed, win } from './engine';
import { Browser, Cursor, Phone, Tap } from './screens';

/* ------------------------------------------------------------ shared phone bits */

export function PhoneHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="s-app-head">
      <span className="s-app-title">
        {title}
        {sub ? <small>{sub}</small> : null}
      </span>
      <span className="s-app-chip">
        <span className="s-live" /> A4 Lite
      </span>
    </div>
  );
}

export function PrintSheet({ t, from, to, pages = 1 }: { t: number; from: number; to: number; pages?: number }) {
  const up = ph(t, from - 0.04, from + 0.02);
  const prog = ph(t, from, to);
  const done = t > to + 0.01;
  const page = Math.min(pages, 1 + Math.floor(prog * pages));
  return (
    <div className="s-app-sheetup" style={{ transform: `translateY(${(1 - up) * 110}%)` }}>
      <span className="s-grab" />
      <div className="s-app-sheetup-row">
        <Morph when={done} on={Check} off={Printer} size={18} className={done ? 's-ok' : undefined} />
        <span>
          <b>{done ? 'Printed' : 'Printing…'}</b>
          <small>
            Page {page} of {pages} · Seznik A4 Lite
          </small>
        </span>
      </div>
      <span className="s-bar">
        <i style={{ width: `${prog * 100}%` }} />
      </span>
    </div>
  );
}

/* ------------------------------------------------------------ Canvas */

const CANVAS_TEMPLATES: { kind: DocKind; plus: boolean; name: string }[] = [
  { kind: 'certificate', plus: true, name: 'Classic border' },
  { kind: 'notice', plus: false, name: 'Plain notice' },
  { kind: 'resume', plus: true, name: 'Two column' },
  { kind: 'offer', plus: false, name: 'Offer poster' },
  { kind: 'worksheet', plus: true, name: 'Tracing' },
  { kind: 'stencil', plus: true, name: 'Mandala' },
];

export function CanvasDemo({ t }: { t: number }) {
  const drawer = 1 - ph(t, 0.2, 0.26);
  const picked = t > 0.2;
  const name = typed('Ananya Sharma', ph(t, 0.32, 0.46));
  const qrK = ph(t, 0.52, 0.64);
  const qrOn = t > 0.5;
  const sel = t > 0.3 && t < 0.5 ? 'name' : t > 0.5 && t < 0.68 ? 'qr' : null;
  const synced = t > 0.68;
  const cursor: [number, number, number][] = [
    [0, 420, 330],
    [0.12, 109, 160],
    [0.2, 109, 160],
    [0.3, 311, 205],
    [0.46, 330, 205],
    [0.52, 26, 229],
    [0.64, 311, 356],
    [0.72, 660, 22],
    [0.8, 660, 22],
    [1, 420, 330],
  ];
  const qrX = lerp(-36, 241, qrK);
  const qrY = lerp(190, 296, qrK);

  return (
    <div className="dm">
      <Browser title="Canvas · Residence certificate" className="dm-desk">
        <div className="cv">
          <div className="cv-top">
            <b>{picked ? 'Residence certificate' : 'Untitled design'}</b>
            <span className="cv-tools">
              <Type size={13} /> Text <Shapes size={13} /> Shapes <ImageIcon size={13} /> Photo <QrCode size={13} /> QR <Smile size={13} /> Stickers
              <span className="cv-hi">हिंदी</span>
            </span>
            <span className={`s-btn s-btn-print sm ${t > 0.71 && t < 0.75 ? 'is-down' : ''}`}>
              <Send size={12} /> Send to phone
            </span>
          </div>
          <div className="cv-rail">
            {[Layers, Type, Shapes, ImageIcon, QrCode, Smile].map((Icon, i) => (
              <span key={i} className={`cv-rail-i ${(i === 0 && drawer > 0.5) || (i === 4 && t > 0.5 && t < 0.56) ? 'on' : ''}`}>
                <Icon size={15} />
              </span>
            ))}
          </div>
          <div className="cv-stage">
            <div className="cv-page">
              {picked ? (
                <div className="cv-cert" style={{ opacity: seg(t, 0.2, 0.26) }}>
                  <div className="cv-frame" />
                  <svg className="cv-seal" width="34" height="34" viewBox="0 0 56 56" aria-hidden>
                    <circle cx="28" cy="28" r="26" fill="none" stroke="#111" strokeWidth="2" />
                    <circle cx="28" cy="28" r="8" fill="#111" />
                  </svg>
                  <div className="cv-title">CERTIFICATE</div>
                  <div className="cv-sub">of residence</div>
                  <div className="cv-p">This is to certify that</div>
                  <div className={`cv-name ${sel === 'name' ? 'is-sel' : ''}`}>
                    {name || '\u00a0'}
                    {sel === 'name' ? <i className="s-caret" /> : null}
                    {sel === 'name' ? <Handles /> : null}
                  </div>
                  <div className="cv-bars">
                    <i />
                    <i />
                    <i />
                  </div>
                  <div className="cv-sign">
                    <span>Issuing officer</span>
                    <span>Date & seal</span>
                  </div>
                </div>
              ) : (
                <div className="cv-empty">Pick a template or start blank</div>
              )}
            </div>
            {qrOn ? (
              <div className={`cv-qr ${sel === 'qr' ? 'is-sel' : ''}`} style={{ transform: `translate(${qrX}px, ${qrY}px) scale(${lerp(1.3, 1, qrK)})` }}>
                <QrCode size={30} strokeWidth={1.6} />
                {sel === 'qr' ? <Handles /> : null}
              </div>
            ) : null}
          </div>
          <div className="cv-insp">
            <small>{sel === 'name' ? 'Text' : sel === 'qr' ? 'QR code' : 'Page'}</small>
            {sel === 'name' ? (
              <>
                <Prop k="Font" v="Serif title" />
                <Prop k="Size" v="22" />
                <Prop k="Align" v="Centre" />
                <Prop k="Weight" v="Bold" />
              </>
            ) : sel === 'qr' ? (
              <>
                <Prop k="Content" v="Verify link" />
                <Prop k="Size" v="18 mm" />
                <Prop k="Colour" v="Black" />
              </>
            ) : (
              <>
                <Prop k="Size" v="A4" />
                <Prop k="Layout" v="Portrait" />
                <Prop k="Print" v="Black" />
              </>
            )}
            <div className={`cv-sync ${synced ? 'on' : ''}`}>
              <Cloud size={12} /> {synced ? 'Saved · on your phone' : 'Saving…'}
            </div>
          </div>
          {/* template drawer */}
          <div className="cv-drawer" style={{ transform: `translateX(${(drawer - 1) * 110}%)`, opacity: drawer }}>
            <div className="cv-drawer-head">
              <b>Templates</b>
              <small>Certificates · 24</small>
            </div>
            <div className="cv-drawer-grid">
              {CANVAS_TEMPLATES.map((tp, i) => (
                <div key={tp.name} className={`cv-tp ${i === 0 && t > 0.15 ? 'is-picked' : ''}`}>
                  <div className="cv-tp-sheet">
                    <Sheet kind={tp.kind} />
                  </div>
                  {tp.plus ? (
                    <span className="cv-crown">
                      <Crown size={9} /> Plus
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
          <Cursor pts={cursor} t={t} clicks={[0.16, 0.3, 0.73]} />
        </div>
      </Browser>

      <Phone className="dm-phone">
        <div className="s-app">
          <PhoneHead title={t < 0.78 ? 'Canvas' : 'Residence certificate'} sub={t < 0.78 ? 'Your designs' : 'From website · just now'} />
          <div className="s-app-body">
            <div className="s-layer" style={{ opacity: 1 - seg(t, 0.78, 0.81) }}>
              <div className="ph-designs">
                <div className={`ph-design is-new ${synced ? 'on' : ''}`}>
                  <div className="ph-design-sheet">
                    <Sheet kind="certificate" fill={{ name: 'Ananya Sharma' }} />
                  </div>
                  <span className="ph-new">New · from website</span>
                </div>
                {(['offer', 'worksheet', 'resume'] as DocKind[]).map((k) => (
                  <div key={k} className="ph-design">
                    <div className="ph-design-sheet">
                      <Sheet kind={k} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="s-layer s-app-preview" style={{ opacity: seg(t, 0.78, 0.81) }}>
              <div className="s-app-sheet">
                <Sheet kind="certificate" fill={{ name: 'Ananya Sharma' }} />
              </div>
              <div className="s-app-meta">Canvas · A4 · black</div>
              <span className={`s-app-print ${t > 0.83 && t < 0.86 ? 'is-down' : ''}`}>
                <Printer size={16} /> Print
              </span>
            </div>
            <PrintSheet t={t} from={0.87} to={0.97} />
            <Tap x={74} y={100} at={0.77} t={t} />
            <Tap x={150} y={478} at={0.84} t={t} />
          </div>
        </div>
      </Phone>
    </div>
  );
}

function Handles() {
  return (
    <span className="cv-handles" aria-hidden>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

function Prop({ k, v }: { k: string; v: string }) {
  return (
    <div className="cv-prop">
      <span>{k}</span>
      <b>{v}</b>
    </div>
  );
}

/* ------------------------------------------------------------ PDF editor */

export function PdfDemo({ t }: { t: number }) {
  const hl = ph(t, 0.06, 0.2);
  const txt = typed('Received on 22.12.2026', ph(t, 0.26, 0.4));
  const sig = ph(t, 0.46, 0.6);
  const swap = ph(t, 0.64, 0.76);
  const saved = t > 0.8;
  const tool = t < 0.22 ? 1 : t < 0.43 ? 0 : t < 0.62 ? 2 : t < 0.78 ? 3 : -1;
  const cursor: [number, number, number][] = [
    [0, 420, 340],
    [0.05, 310, 106],
    [0.2, 505, 106],
    [0.24, 307, 380],
    [0.42, 330, 384],
    [0.46, 440, 300],
    [0.6, 520, 300],
    [0.64, 50, 325],
    [0.76, 50, 213],
    [0.8, 664, 22],
    [0.86, 664, 22],
    [1, 420, 340],
  ];
  const thumbs: { kind: DocKind; label: string }[] = [
    { kind: 'affidavit', label: '1' },
    { kind: 'notes', label: '2' },
    { kind: 'idphotos', label: '3' },
  ];
  const thumbY = (i: number) => {
    const base = 14 + i * 112;
    if (i === 1) return base + swap * 112;
    if (i === 2) return base - swap * 112;
    return base;
  };

  return (
    <div className="dm">
      <Browser title="PDF editor · Affidavit_draft.pdf" className="dm-desk">
        <div className="pe">
          <div className="pe-top">
            <b>Affidavit_draft.pdf</b>
            <span className="pe-tools">
              {[
                [Type, 'Text'],
                [Highlighter, 'Highlight'],
                [PenLine, 'Sign'],
                [Layers, 'Pages'],
                [RotateCw, 'Rotate'],
              ].map(([Icon, label], i) => {
                const I = Icon as typeof Type;
                return (
                  <span key={label as string} className={`pe-tool ${tool === i ? 'on' : ''}`}>
                    <I size={13} /> {label as string}
                  </span>
                );
              })}
            </span>
            <span className={`s-btn s-btn-print sm ${t > 0.84 && t < 0.88 ? 'is-down' : ''}`}>
              <Save size={12} /> {saved ? 'Saved' : 'Save'}
            </span>
          </div>
          <div className="pe-thumbs">
            {thumbs.map((th, i) => (
              <div key={th.label} className={`pe-thumb ${(i === 2 && swap > 0 && swap < 1) || (i === 0 && t < 0.62) ? 'on' : ''}`} style={{ transform: `translateY(${thumbY(i)}px)` }}>
                <Sheet kind={th.kind} />
                <small>{th.label}</small>
              </div>
            ))}
          </div>
          <div className="pe-stage">
            <div className="pe-page">
              <Sheet kind="affidavit" />
              <span className="pe-hl" style={{ width: `${hl * 78}%` }} />
              {t > 0.24 ? (
                <span className={`pe-text ${t < 0.43 ? 'is-sel' : ''}`}>
                  {txt}
                  {t < 0.42 ? <i className="s-caret" /> : null}
                </span>
              ) : null}
              <svg className="pe-sig" viewBox="0 0 120 40" aria-hidden>
                <path
                  d="M6 30 C16 6, 26 36, 36 18 S52 6, 60 26 S78 34, 86 14 S104 10, 114 22"
                  fill="none"
                  stroke="#1d3fa8"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray="1"
                  strokeDashoffset={1 - sig}
                />
              </svg>
            </div>
          </div>
          <div className="s-toast" style={{ opacity: win(t, 0.86, 0.98, 0.03) }}>
            <Cloud size={14} className="s-ok" />
            <span>Saved · synced to your phone</span>
          </div>
          <Cursor pts={cursor} t={t} clicks={[0.05, 0.25, 0.64, 0.85]} />
        </div>
      </Browser>

      <Phone className="dm-phone">
        <div className="s-app">
          <PhoneHead title="Affidavit_draft.pdf" sub={saved ? 'Updated from website' : 'Waiting for changes'} />
          <div className="s-app-body">
            <div className="s-layer s-app-preview">
              <div className="s-app-sheet pe-phone-sheet">
                <Sheet kind="affidavit" />
                <span className="pe-hl" style={{ width: `${(saved ? 1 : 0) * 78}%` }} />
                {saved ? <span className="pe-text">Received on 22.12.2026</span> : null}
                {saved ? (
                  <svg className="pe-sig" viewBox="0 0 120 40" aria-hidden>
                    <path d="M6 30 C16 6, 26 36, 36 18 S52 6, 60 26 S78 34, 86 14 S104 10, 114 22" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                ) : null}
              </div>
              <div className="s-app-meta">3 pages · A4 · black</div>
              <span className={`s-app-print ${t > 0.88 && t < 0.91 ? 'is-down' : ''}`}>
                <Printer size={16} /> Print 3 pages
              </span>
            </div>
            <PrintSheet t={t} from={0.91} to={0.985} pages={3} />
            <Tap x={150} y={478} at={0.89} t={t} />
          </div>
        </div>
      </Phone>
    </div>
  );
}
