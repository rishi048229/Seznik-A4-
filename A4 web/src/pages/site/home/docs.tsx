/**
 * Small A4 pages drawn in HTML (black only, like a real thermal print). Authored at 420 × 594 px and scaled
 * to any size with <Fit>, so the same page can sit in a phone preview, a laptop editor or a printer's slot.
 */
import { memo, useRef, type CSSProperties, type ReactNode } from 'react';

import { useFitScale } from './engine';

export type DocKind = 'certificate' | 'affidavit' | 'notice' | 'notes' | 'worksheet' | 'offer' | 'resume' | 'stencil' | 'idphotos' | 'bill' | 'meeting';

export function Fit({ w, h, className, style, children }: { w: number; h: number; className?: string; style?: CSSProperties; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const s = useFitScale(ref, w);
  return (
    <div ref={ref} className={`hm-fit ${className ?? ''}`} style={{ aspectRatio: `${w} / ${h}`, ...style }}>
      <div className="hm-fit-in" style={{ width: w, height: h, transform: `scale(${s})`, visibility: s ? 'visible' : 'hidden' }}>
        {children}
      </div>
    </div>
  );
}

/** A4 sheet that scales to its container's width. */
export function Sheet({ kind, className, style, fill }: { kind: DocKind; className?: string; style?: CSSProperties; fill?: Record<string, string> }) {
  return (
    <Fit w={420} h={594} className={`hm-sheet ${className ?? ''}`} style={style}>
      <Doc kind={kind} fill={fill} />
    </Fit>
  );
}

const Bars = ({ n, widths = [100, 96, 98, 88, 100, 72], gap = 9 }: { n: number; widths?: number[]; gap?: number }) => (
  <div className="d-bars" style={{ gap }}>
    {Array.from({ length: n }, (_, i) => (
      <i key={i} style={{ width: `${widths[i % widths.length]}%` }} />
    ))}
  </div>
);

function Qr({ size = 54 }: { size?: number }) {
  // A fixed, QR-looking pattern (decorative).
  const cells = [
    '1111111010111111',
    '1000001011100001',
    '1011101001101101',
    '1011101110101101',
    '1011101010001101',
    '1000001101100001',
    '1111111010111111',
    '0000000011000000',
    '1101011101101011',
    '0110100100110110',
    '1011011011011001',
    '0000000010100110',
    '1111111001011011',
    '1000001110010100',
    '1011101011101011',
    '1111111010011101',
  ];
  const c = size / 16;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      {cells.flatMap((row, y) => row.split('').map((v, x) => (v === '1' ? <rect key={`${x}-${y}`} x={x * c} y={y * c} width={c} height={c} fill="#111" /> : null)))}
    </svg>
  );
}

function Seal() {
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden>
      <circle cx="28" cy="28" r="26" fill="none" stroke="#111" strokeWidth="1.5" />
      <circle cx="28" cy="28" r="21" fill="none" stroke="#111" strokeWidth="0.8" strokeDasharray="2 2" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M28 12 L30 20 L26 20 Z" fill="#111" transform={`rotate(${i * 30} 28 28)`} />
      ))}
      <circle cx="28" cy="28" r="6" fill="#111" />
    </svg>
  );
}

function Mandala() {
  return (
    <svg viewBox="0 0 200 200" width="300" height="300" aria-hidden>
      <g fill="none" stroke="#111" strokeWidth="1.6">
        <circle cx="100" cy="100" r="92" />
        <circle cx="100" cy="100" r="12" />
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 30} 100 100)`}>
            <ellipse cx="100" cy="58" rx="12" ry="30" />
            <ellipse cx="100" cy="66" rx="5" ry="16" />
            <circle cx="100" cy="18" r="5" />
          </g>
        ))}
        {Array.from({ length: 24 }, (_, i) => (
          <path key={`p${i}`} d="M100 30 Q106 22 100 14 Q94 22 100 30" transform={`rotate(${i * 15} 100 100)`} />
        ))}
      </g>
    </svg>
  );
}

export const Doc = memo(function Doc({ kind, fill = {} }: { kind: DocKind; fill?: Record<string, string> }) {
  switch (kind) {
    case 'certificate':
      return (
        <div className="d-page d-cert">
          <div className="d-cert-frame">
            <div className="d-cert-inner">
              <Seal />
              <div className="d-cert-title">CERTIFICATE</div>
              <div className="d-cert-sub">of residence</div>
              <p className="d-cert-p">This is to certify that</p>
              <div className="d-cert-name">{fill.name ?? 'Ananya Sharma'}</div>
              <p className="d-cert-p">resident of {fill.place ?? 'Ward 14, Block B'}, has been verified at the camp held on 22 December 2026.</p>
              <Bars n={3} widths={[92, 84, 60]} />
              <div className="d-cert-foot">
                <span>
                  <i />
                  Issuing officer
                </span>
                <Qr size={40} />
                <span>
                  <i />
                  Date & seal
                </span>
              </div>
            </div>
          </div>
        </div>
      );
    case 'affidavit':
      return (
        <div className="d-page d-legal">
          <div className="d-legal-title">AFFIDAVIT</div>
          <p className="d-legal-lead">
            I, <b>Rohit Verma</b>, son of Shri K. L. Verma, aged 34 years, resident of 12 Civil Lines, do hereby solemnly affirm and declare as under:
          </p>
          {[1, 2, 3, 4].map((n) => (
            <div className="d-legal-para" key={n}>
              <span>{n}.</span>
              <Bars n={n === 2 ? 3 : 2} widths={[100, 94, 62]} gap={7} />
            </div>
          ))}
          <div className="d-legal-sign">
            <svg width="90" height="28" viewBox="0 0 90 28" aria-hidden>
              <path d="M4 20 C12 4, 20 26, 28 12 S40 4, 46 18 S60 24, 66 10 S80 8, 86 16" fill="none" stroke="#111" strokeWidth="1.6" />
            </svg>
            DEPONENT
          </div>
          <div className="d-legal-sub">VERIFICATION</div>
          <Bars n={3} widths={[100, 96, 70]} gap={7} />
          <div className="d-legal-foot">Verified at New Delhi on this 22nd day of December 2026.</div>
        </div>
      );
    case 'notice':
      return (
        <div className="d-page d-notice">
          <div className="d-notice-head">
            <b>NOTICE</b>
            <span>
              {fill.ref ?? 'Ref. 214/2026'}
              <br />
              Date: 22.12.2026
            </span>
          </div>
          <div className="d-notice-to">
            To,
            <br />
            <b>{fill.name ?? 'Suresh Kumar'}</b>
            <br />
            H. No. 45, Sector 9
          </div>
          <div className="d-notice-sub">Subject: Request to appear with documents</div>
          <Bars n={7} gap={9} />
          <div className="d-notice-box">
            <span>Date to appear</span>
            <b>26.12.2026, 11:00</b>
          </div>
          <Bars n={3} widths={[100, 86, 54]} gap={9} />
          <div className="d-notice-foot">
            <Qr size={46} />
            <span>
              <i />
              Issued by
            </span>
          </div>
        </div>
      );
    case 'notes':
      return (
        <div className="d-page d-notes">
          <div className="d-notes-kicker">Biology · Chapter 6</div>
          <div className="d-notes-h1">Photosynthesis</div>
          <div className="d-notes-h2">1. What it needs</div>
          <ul className="d-notes-list">
            <li>Sunlight, absorbed by chlorophyll</li>
            <li>Carbon dioxide from the air</li>
            <li>Water from the roots</li>
          </ul>
          <div className="d-notes-eq">6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂</div>
          <div className="d-notes-h2">2. Where it happens</div>
          <Bars n={4} gap={8} />
          <div className="d-notes-box">
            <b>Remember</b>
            <Bars n={2} widths={[96, 70]} gap={7} />
          </div>
          <div className="d-notes-h2">3. Light and dark reactions</div>
          <table className="d-notes-table">
            <tbody>
              <tr>
                <th>Light</th>
                <th>Dark</th>
              </tr>
              <tr>
                <td>Thylakoid</td>
                <td>Stroma</td>
              </tr>
              <tr>
                <td>Makes ATP</td>
                <td>Makes glucose</td>
              </tr>
            </tbody>
          </table>
        </div>
      );
    case 'worksheet':
      return (
        <div className="d-page d-work">
          <div className="d-work-head">
            <span>
              Name: <b>{fill.name ?? 'Aarav'}</b>
            </span>
            <span className="d-work-stars">★ ★ ★</span>
          </div>
          <div className="d-work-title">Trace the letters</div>
          {['A a', 'B b', 'C c', 'D d'].map((row) => (
            <div className="d-work-row" key={row}>
              <b>{row}</b>
              {Array.from({ length: 4 }, (_, i) => (
                <span key={i}>{row}</span>
              ))}
            </div>
          ))}
          <div className="d-work-title">Count and write</div>
          <div className="d-work-math">
            {['3 + 2', '4 + 1', '2 + 5'].map((s) => (
              <span key={s}>
                {s} = <i />
              </span>
            ))}
          </div>
          <div className="d-work-dots">
            {Array.from({ length: 5 }, (_, i) => (
              <svg key={i} width="40" height="40" viewBox="0 0 40 40" aria-hidden>
                <circle cx="20" cy="20" r="16" fill="none" stroke="#111" strokeWidth="1.5" strokeDasharray="3 3" />
                <circle cx="14" cy="16" r="2" fill="#111" />
                <circle cx="26" cy="16" r="2" fill="#111" />
                <path d="M13 25 Q20 31 27 25" fill="none" stroke="#111" strokeWidth="1.5" />
              </svg>
            ))}
          </div>
        </div>
      );
    case 'offer':
      return (
        <div className="d-page d-offer">
          <div className="d-offer-top">THIS WEEK ONLY</div>
          <div className="d-offer-item">{fill.item ?? 'Basmati rice 1 kg'}</div>
          <div className="d-offer-price">{fill.price ?? '₹ 129'}</div>
          <div className="d-offer-list">
            {[
              ['Toor dal 1 kg', '₹ 154'],
              ['Sugar 1 kg', '₹ 46'],
              ['Mustard oil 1 L', '₹ 178'],
              ['Atta 5 kg', '₹ 265'],
            ].map(([item, price]) => (
              <span key={item}>
                {item} <b>{price}</b>
              </span>
            ))}
          </div>
          <div className="d-offer-foot">Open 8 am to 10 pm, every day</div>
        </div>
      );
    case 'resume':
      return (
        <div className="d-page d-resume">
          <div className="d-resume-name">PRIYA NAIR</div>
          <div className="d-resume-role">Accounts executive · Kochi</div>
          <div className="d-resume-cols">
            <div>
              <div className="d-resume-h">Experience</div>
              <Bars n={4} gap={7} />
              <div className="d-resume-h">Education</div>
              <Bars n={3} gap={7} />
              <div className="d-resume-h">Projects</div>
              <Bars n={3} gap={7} />
            </div>
            <div>
              <div className="d-resume-h">Skills</div>
              <Bars n={5} widths={[80, 60, 72, 50, 66]} gap={7} />
              <div className="d-resume-h">Languages</div>
              <Bars n={3} widths={[60, 70, 50]} gap={7} />
            </div>
          </div>
        </div>
      );
    case 'stencil':
      return (
        <div className="d-page d-stencil">
          <Mandala />
          <small>Mandala · 12 cm · mirrored for transfer</small>
        </div>
      );
    case 'idphotos':
      return (
        <div className="d-page d-ids">
          {Array.from({ length: 8 }, (_, i) => (
            <div className="d-id" key={i}>
              <svg viewBox="0 0 70 90" aria-hidden>
                <rect width="70" height="90" fill="#fff" stroke="#111" />
                <circle cx="35" cy="34" r="15" fill="#222" />
                <path d="M8 90 C10 62, 60 62, 62 90 Z" fill="#222" />
              </svg>
            </div>
          ))}
          <small>8 passport photos · 35 × 45 mm</small>
        </div>
      );
    case 'meeting':
      return (
        <div className="d-page d-meet">
          <div className="d-meet-office">Office of the Block Development Officer</div>
          <div className="d-meet-title">NOTICE</div>
          <div className="d-meet-meta">
            <span>No. BDO/214/2026</span>
            <span>Date: 22.12.2026</span>
          </div>
          <div className="d-meet-sub">Staff meeting on Saturday</div>
          <p className="d-meet-p">All staff are asked to attend a meeting on Saturday, 27 December 2026 at 11:00 am in the conference hall.</p>
          <div className="d-meet-h">Agenda</div>
          <ol className="d-meet-list">
            <li>Progress of the housing survey</li>
            <li>Camp schedule for January</li>
            <li>Pending certificates and files</li>
          </ol>
          <Bars n={3} widths={[100, 92, 64]} gap={8} />
          <div className="d-meet-sign">
            <i />
            Block Development Officer
          </div>
        </div>
      );
    case 'bill':
      return (
        <div className="d-page d-bill">
          <div className="d-bill-head">
            <b>TAX INVOICE</b>
            <span>No. 0142 · 22.12.2026</span>
          </div>
          <table>
            <tbody>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Amount</th>
              </tr>
              {[
                ['Basmati rice', '2', '258.00'],
                ['Toor dal', '1', '154.00'],
                ['Tea 250 g', '1', '140.00'],
              ].map((r) => (
                <tr key={r[0]}>
                  <td>{r[0]}</td>
                  <td>{r[1]}</td>
                  <td>{r[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="d-bill-total">
            <span>Total incl. GST</span>
            <b>₹ 579.60</b>
          </div>
        </div>
      );
  }
});
