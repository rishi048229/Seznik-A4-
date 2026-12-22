/**
 * Mini A4 pages drawn in HTML. They scale with their own width (container query units), so the same page
 * works as a 60 px thumbnail or a 400 px hero. Black on white, the way a thermal printer prints them.
 */
import type { CSSProperties, ReactNode } from 'react';

import './kit.css';

export type DocKind =
  | 'letter'
  | 'notes'
  | 'photo'
  | 'scan'
  | 'worksheet'
  | 'study'
  | 'resume'
  | 'biodata'
  | 'agreement'
  | 'affidavit'
  | 'labels'
  | 'stencil'
  | 'idphotos'
  | 'certificate'
  | 'notice'
  | 'bill'
  | 'poster'
  | 'tables';

export const DOC_LABEL: Record<DocKind, string> = {
  letter: 'Leave letter',
  notes: 'Class notes',
  photo: 'Photo page',
  scan: 'Scanned form',
  worksheet: 'Kids worksheet',
  study: 'Study sheet',
  resume: 'Resume',
  biodata: 'Marriage biodata',
  agreement: 'Rent agreement',
  affidavit: 'Affidavit',
  labels: 'Name labels',
  stencil: 'Tattoo stencil',
  idphotos: 'Passport photos',
  certificate: 'Certificate',
  notice: 'Office notice',
  bill: 'GST bill',
  poster: 'Poster',
  tables: 'Times tables',
};

const W = [96, 88, 93, 71, 90, 84, 97, 62, 89, 78];
/** A run of grey "text" bars. */
export function Lines({ n = 4, from = 0, gap, last = 60 }: { n?: number; from?: number; gap?: number; last?: number }) {
  return (
    <span className="a4k-lines" style={gap ? ({ '--g': `${gap}em` } as CSSProperties) : undefined}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className="a4k-l" style={{ width: `${i === n - 1 ? last : W[(i + from) % W.length]}%` }} />
      ))}
    </span>
  );
}

function Sig({ p = 1, className = '' }: { p?: number; className?: string }) {
  return (
    <svg className={`a4k-sig ${className}`} viewBox="0 0 100 40" aria-hidden>
      <path
        pathLength={1}
        style={{ strokeDasharray: 1, strokeDashoffset: 1 - p }}
        d="M4 30 C 12 6, 22 4, 20 27 S 30 38, 38 18 S 50 6, 49 28 S 62 36, 68 16 S 80 12, 78 28 S 90 30, 97 20"
      />
    </svg>
  );
}

function Stamp({ text = 'VERIFIED', sub = '12 DEC 2026', className = '' }: { text?: string; sub?: string; className?: string }) {
  return (
    <span className={`a4k-stamp ${className}`} aria-hidden>
      <b>{text}</b>
      <small>{sub}</small>
    </span>
  );
}

function Head({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="a4k-dh">
      <b>{children}</b>
      {sub ? <small>{sub}</small> : null}
    </div>
  );
}

const ELEMENTS = ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca'];

const BODY: Record<DocKind, () => ReactNode> = {
  letter: () => (
    <>
      <p className="a4k-r a4k-xs">12 December 2026</p>
      <p className="a4k-xs a4k-mt">To,</p>
      <p className="a4k-xs">The Principal,</p>
      <Lines n={2} last={48} />
      <p className="a4k-xs a4k-mt">
        <b>Subject: Leave for two days</b>
      </p>
      <p className="a4k-xs a4k-mt">Respected Sir/Madam,</p>
      <Lines n={6} from={2} />
      <Lines n={3} from={5} last={44} />
      <p className="a4k-xs a4k-mt">Yours faithfully,</p>
      <Sig className="a4k-sig-sm" />
      <Lines n={1} last={30} />
    </>
  ),
  notes: () => (
    <>
      <p className="a4k-h1">Physics · Ch. 4</p>
      <p className="a4k-h2">Laws of motion</p>
      <ul className="a4k-ul">
        <li>
          <Lines n={1} last={84} />
        </li>
        <li>
          <Lines n={1} last={70} />
        </li>
        <li>
          <Lines n={1} last={90} />
        </li>
      </ul>
      <p className="a4k-code">F = m × a</p>
      <p className="a4k-h2">Revise before Monday</p>
      <ul className="a4k-check">
        <li className="on">
          <Lines n={1} last={64} />
        </li>
        <li className="on">
          <Lines n={1} last={52} />
        </li>
        <li>
          <Lines n={1} last={72} />
        </li>
      </ul>
      <blockquote className="a4k-quote">
        <Lines n={2} last={70} />
      </blockquote>
    </>
  ),
  photo: () => (
    <>
      <div className="a4k-photo" aria-hidden>
        <i className="sun" />
        <i className="m1" />
        <i className="m2" />
      </div>
      <p className="a4k-c a4k-xs a4k-mt">
        <b>Annual day, 2026</b>
      </p>
      <Lines n={2} last={50} />
    </>
  ),
  scan: () => (
    <>
      <Head sub="Please fill in capital letters">APPLICATION FORM</Head>
      <div className="a4k-form">
        <div className="a4k-form-rows">
          {['Name', 'Father’s name', 'Date of birth', 'Address', 'Mobile'].map((label) => (
            <div key={label} className="a4k-field">
              <small>{label}</small>
              <span className="hand" />
            </div>
          ))}
        </div>
        <div className="a4k-form-photo" aria-hidden>
          <i />
        </div>
      </div>
      <Lines n={3} from={3} />
      <div className="a4k-signrow">
        <span>
          <Sig className="a4k-sig-sm" />
          <small>Signature</small>
        </span>
      </div>
    </>
  ),
  worksheet: () => (
    <>
      <p className="a4k-h1 a4k-c">Trace &amp; count</p>
      <p className="a4k-c a4k-xs">Name: ________ Class: ___</p>
      <div className="a4k-trace" aria-hidden>
        {['A', 'a', 'B', 'b', 'C', 'c'].map((ch, i) => (
          <span key={i}>{ch}</span>
        ))}
      </div>
      <div className="a4k-count" aria-hidden>
        {[3, 5, 2].map((n, row) => (
          <div key={row}>
            <span>
              {Array.from({ length: n }, (_, i) => (
                <i key={i} className={`s${row}`} />
              ))}
            </span>
            <b />
          </div>
        ))}
      </div>
      <div className="a4k-trace a4k-trace-n" aria-hidden>
        {['1', '2', '3', '4', '5'].map((ch) => (
          <span key={ch}>{ch}</span>
        ))}
      </div>
    </>
  ),
  study: () => (
    <>
      <p className="a4k-h1">Chemistry quick sheet</p>
      <p className="a4k-xs">First 20 elements</p>
      <div className="a4k-ptable" aria-hidden>
        {ELEMENTS.map((el, i) => (
          <span key={el}>
            <small>{i + 1}</small>
            {el}
          </span>
        ))}
      </div>
      <p className="a4k-h2">Formulas</p>
      <p className="a4k-code">PV = nRT</p>
      <p className="a4k-code">n = m / M</p>
      <Lines n={3} />
    </>
  ),
  resume: () => (
    <>
      <div className="a4k-cv-top">
        <i className="a4k-avatar" aria-hidden />
        <div>
          <p className="a4k-h1">Priya Verma</p>
          <p className="a4k-xs">B.Com · Accounts assistant</p>
        </div>
      </div>
      <p className="a4k-h2 a4k-rule">Experience</p>
      <Lines n={3} />
      <Lines n={2} from={4} last={54} />
      <p className="a4k-h2 a4k-rule">Education</p>
      <Lines n={2} from={1} />
      <p className="a4k-h2 a4k-rule">Skills</p>
      <div className="a4k-pills" aria-hidden>
        <i>Tally</i>
        <i>GST</i>
        <i>Excel</i>
        <i>Hindi</i>
      </div>
    </>
  ),
  biodata: () => (
    <>
      <p className="a4k-c a4k-xs">|| Shree Ganeshaya Namah ||</p>
      <p className="a4k-h1 a4k-c">Biodata</p>
      <div className="a4k-bio">
        <div className="a4k-kv">
          {['Name', 'Date of birth', 'Height', 'Education', 'Occupation', 'Father', 'Mother', 'Native place'].map((k, i) => (
            <p key={k}>
              <small>{k}</small>
              <i className="a4k-l" style={{ width: `${W[i] - 20}%` }} />
            </p>
          ))}
        </div>
        <div className="a4k-form-photo" aria-hidden>
          <i />
        </div>
      </div>
      <Lines n={2} />
    </>
  ),
  agreement: () => (
    <>
      <p className="a4k-h1 a4k-c a4k-caps">Rent agreement</p>
      <p className="a4k-xs a4k-c">This agreement is made on 12 December 2026</p>
      <Lines n={4} />
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="a4k-clause">
          <b>{n}.</b>
          <Lines n={2} from={n} last={n % 2 ? 66 : 80} />
        </div>
      ))}
      <div className="a4k-signrow">
        <span>
          <i className="a4k-sl" />
          <small>Landlord</small>
        </span>
        <span>
          <i className="a4k-sl" />
          <small>Tenant</small>
        </span>
      </div>
    </>
  ),
  affidavit: () => (
    <>
      <p className="a4k-h1 a4k-c a4k-caps">Affidavit</p>
      <p className="a4k-xs">I, ________, son/daughter of ________, aged __ years, do hereby solemnly affirm:</p>
      {[1, 2, 3].map((n) => (
        <div key={n} className="a4k-clause">
          <b>{n}.</b>
          <Lines n={2} from={n + 2} last={72} />
        </div>
      ))}
      <p className="a4k-r a4k-xs a4k-mt">
        <b>DEPONENT</b>
      </p>
      <p className="a4k-h2 a4k-c">Verification</p>
      <Lines n={3} from={2} />
    </>
  ),
  labels: () => (
    <div className="a4k-labels" aria-hidden>
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i}>
          <b>{i % 2 ? 'Riya' : 'Riya S.'}</b>
          <small>Class 4 · B</small>
        </span>
      ))}
    </div>
  ),
  stencil: () => (
    <>
      <div className="a4k-stencil-top">
        <small>STENCIL · 1:1</small>
        <small>MIRRORED</small>
      </div>
      <svg className="a4k-mandala" viewBox="-50 -50 100 100" aria-hidden>
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse key={`a${i}`} cx="0" cy="-26" rx="7" ry="17" transform={`rotate(${i * 30})`} />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse key={`b${i}`} cx="0" cy="-15" rx="4" ry="9" transform={`rotate(${i * 30 + 15})`} />
        ))}
        <circle r="10" />
        <circle r="6" />
        <circle r="44" className="thin" />
        {Array.from({ length: 24 }, (_, i) => (
          <circle key={`c${i}`} cx="0" cy="-47" r="1.3" transform={`rotate(${i * 15})`} />
        ))}
      </svg>
      <p className="a4k-c a4k-xs">Mandala · 9 cm</p>
    </>
  ),
  idphotos: () => (
    <>
      <div className="a4k-ids" aria-hidden>
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i}>
            <i />
          </span>
        ))}
      </div>
      <p className="a4k-c a4k-xs a4k-mt">8 × passport size · 35 × 45 mm</p>
    </>
  ),
  certificate: () => (
    <div className="a4k-cert">
      <p className="a4k-caps a4k-xs a4k-c">Certificate of</p>
      <p className="a4k-h1 a4k-c">Appreciation</p>
      <p className="a4k-xs a4k-c">is presented to</p>
      <p className="a4k-script a4k-c">Aditya Rao</p>
      <Lines n={2} last={70} />
      <div className="a4k-signrow">
        <span>
          <Sig className="a4k-sig-sm" />
          <small>Principal</small>
        </span>
        <span className="a4k-seal" aria-hidden />
        <span>
          <Sig className="a4k-sig-sm" />
          <small>Class teacher</small>
        </span>
      </div>
    </div>
  ),
  notice: () => (
    <>
      <div className="a4k-emblem" aria-hidden>
        <i />
      </div>
      <p className="a4k-h1 a4k-c a4k-caps">Office notice</p>
      <div className="a4k-meta">
        <small>No. 112/Admin/2026</small>
        <small>Date: 12.12.2026</small>
      </div>
      <Lines n={5} />
      <Lines n={4} from={3} />
      <p className="a4k-xs a4k-mt">By order,</p>
      <div className="a4k-signrow a4k-signrow-r">
        <Stamp text="SEAL" sub="ADMIN" className="a4k-stamp-ink" />
        <span>
          <Sig className="a4k-sig-sm" />
          <small>Head of office</small>
        </span>
      </div>
    </>
  ),
  bill: () => (
    <>
      <p className="a4k-h1 a4k-c">Sharma General Store</p>
      <p className="a4k-xs a4k-c">GSTIN 09ABCDE1234F1Z5</p>
      <p className="a4k-caps a4k-xs a4k-c a4k-mt">
        <b>Tax invoice</b>
      </p>
      <div className="a4k-table" aria-hidden>
        {[
          ['Item', 'Qty', 'Amt'],
          ['Basmati rice 5 kg', '1', '640'],
          ['Toor dal 1 kg', '2', '320'],
          ['Sugar 1 kg', '3', '135'],
          ['Tea 250 g', '1', '160'],
        ].map((row, i) => (
          <div key={i} className={i === 0 ? 'th' : ''}>
            {row.map((c, j) => (
              <span key={j}>{c}</span>
            ))}
          </div>
        ))}
      </div>
      <div className="a4k-total">
        <span>GST 5%</span>
        <b>₹ 62.75</b>
      </div>
      <div className="a4k-total big">
        <span>Total</span>
        <b>₹ 1,317.75</b>
      </div>
    </>
  ),
  poster: () => (
    <div className="a4k-poster">
      <p className="a4k-caps a4k-xs">Class 8 presents</p>
      <p className="a4k-big">SCIENCE FAIR</p>
      <div className="a4k-poster-art" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <p className="a4k-h2">Sat 20 Dec · 10 am</p>
      <p className="a4k-xs">School hall · everyone welcome</p>
    </div>
  ),
  tables: () => (
    <>
      <p className="a4k-h1 a4k-c">Times tables</p>
      <div className="a4k-tt" aria-hidden>
        {[2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <span key={n}>
            <b>{n}</b>
            {[1, 2, 3, 4, 5].map((m) => (
              <small key={m}>
                {n}×{m}={n * m}
              </small>
            ))}
          </span>
        ))}
      </div>
    </>
  ),
};

export interface DocEdits {
  /** Highlight sweep, 0..1. */
  hi?: number;
  /** Signature drawn, 0..1. */
  sig?: number;
  /** Stamp shown, 0..1 (thumps in near 1). */
  stamp?: number;
  /** Typed text box, 0..1. */
  text?: number;
}

/** One A4 page. `edits` overlays PDF-editor marks (highlight, signature, stamp, a text box). */
export function Doc({
  kind,
  className = '',
  style,
  edits,
  children,
  label,
}: {
  kind: DocKind;
  className?: string;
  style?: CSSProperties;
  edits?: DocEdits;
  children?: ReactNode;
  label?: string;
}) {
  return (
    <div className={`a4k a4k-doc k-${kind} ${className}`} style={style} role="img" aria-label={label ?? DOC_LABEL[kind]}>
      <div className="a4k-doc-in">{BODY[kind]()}</div>
      {edits ? (
        <div className="a4k-edits" aria-hidden>
          <i className="a4k-hi" style={{ transform: `scaleX(${edits.hi ?? 0})` }} />
          {edits.text !== undefined ? (
            <span className="a4k-tbox" style={{ opacity: edits.text > 0 ? 1 : 0 }}>
              {'Verified copy'.slice(0, Math.round(13 * edits.text))}
            </span>
          ) : null}
          <Sig p={edits.sig ?? 0} className="a4k-sig-edit" />
          <Stamp className={`a4k-stamp-edit ${(edits.stamp ?? 0) > 0 ? 'on' : ''}`} />
        </div>
      ) : null}
      {children}
    </div>
  );
}
