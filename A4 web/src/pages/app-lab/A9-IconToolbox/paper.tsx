/**
 * Real A4 pages, drawn at 595 x 842 (A4 in points) and scaled down. Black only, like a thermal print.
 * Used for the live affidavit preview, the page that feeds out of the printer and template thumbnails.
 */
import { motion } from 'motion/react';
import type { ReactNode } from 'react';

export const A4W = 595;
export const A4H = 842;

export function Paper({ width, children, className, onClick, label }: { width: number; children: ReactNode; className?: string; onClick?: () => void; label?: string }) {
  const s = width / A4W;
  const body = (
    <div className="pg" style={{ transform: `scale(${s})` }}>
      {children}
    </div>
  );
  if (onClick) {
    return (
      <button type="button" className={`pg-wrap pg-btn ${className ?? ''}`} style={{ width, height: width * (A4H / A4W) }} onClick={onClick} aria-label={label}>
        {body}
      </button>
    );
  }
  return (
    <div className={`pg-wrap ${className ?? ''}`} style={{ width, height: width * (A4H / A4W) }} role={label ? 'img' : undefined} aria-label={label}>
      {body}
    </div>
  );
}

/* ------------------------------------------------------------- affidavit */

export type Relation = 'S/o' | 'D/o' | 'W/o';
export interface AffData {
  name: string;
  rel: Relation;
  parent: string;
  age: string;
  address: string;
  since: string;
  purpose: string;
  place: string;
  date: string;
  stampSpace: boolean;
}

export const AFF_DEFAULT: AffData = {
  name: 'Rohit Kumar Sharma',
  rel: 'S/o',
  parent: 'Shri Mahesh Chand Sharma',
  age: '34',
  address: 'H.No. 214, Pocket C-7, Sector 15, Rohini, Delhi 110085',
  since: '2016',
  purpose: 'passport application',
  place: 'Delhi',
  date: '26 December 2026',
  stampSpace: true,
};

/** A filled-in value; flashes green when it changes so you can see where your typing went. */
function V({ v, flash, fallback }: { v: string; flash?: boolean; fallback: string }) {
  const text = v.trim() || fallback;
  if (!flash) return <b className={v.trim() ? '' : 'pg-blank'}>{text}</b>;
  return (
    <motion.b
      key={text}
      className={v.trim() ? '' : 'pg-blank'}
      initial={{ backgroundColor: 'rgba(0, 180, 81, 0.55)' }}
      animate={{ backgroundColor: 'rgba(0, 180, 81, 0)' }}
      transition={{ duration: 1.4, ease: 'easeOut' }}>
      {text}
    </motion.b>
  );
}

export function AffidavitPage({ d, flash = false }: { d: AffData; flash?: boolean }) {
  const rel = d.rel === 'S/o' ? 'son of' : d.rel === 'D/o' ? 'daughter of' : 'wife of';
  return (
    <div className="pg-aff">
      {d.stampSpace ? (
        <div className="pg-stamp">
          <span>Space for e-stamp paper / notary seal</span>
        </div>
      ) : null}
      <h1>AFFIDAVIT</h1>
      <p className="pg-sub">(Proof of residential address)</p>
      <p>
        I, <V v={d.name} flash={flash} fallback="________________" />, {rel} <V v={d.parent} flash={flash} fallback="________________" />, aged about{' '}
        <V v={d.age} flash={flash} fallback="__" /> years, resident of <V v={d.address} flash={flash} fallback="______________________________" />, do hereby solemnly
        affirm and declare as under:
      </p>
      <ol>
        <li>
          That I am a citizen of India and I am residing at the above address since <V v={d.since} flash={flash} fallback="____" /> continuously.
        </li>
        <li>That the above address is my permanent residential address and I have no other residence at present.</li>
        <li>
          That this affidavit is being made for the purpose of <V v={d.purpose} flash={flash} fallback="__________" /> and for any other lawful purpose.
        </li>
        <li>That the photocopies of my identity documents attached herewith are true copies of the originals.</li>
        <li>That the contents of this affidavit are true and correct to the best of my knowledge and belief.</li>
      </ol>
      <div className="pg-sign">
        <div />
        <span>DEPONENT</span>
      </div>
      <h2>VERIFICATION</h2>
      <p>
        Verified at <V v={d.place} flash={flash} fallback="______" /> on <V v={d.date} flash={flash} fallback="__________" /> that the contents of the above affidavit are
        true and correct to the best of my knowledge and belief, and nothing material has been concealed therefrom.
      </p>
      <div className="pg-sign">
        <div />
        <span>DEPONENT</span>
      </div>
      <footer>Made with Seznik A4 · printed without ink</footer>
    </div>
  );
}

/* ------------------------------------------------------- template pages */

export function RentReceiptPage() {
  return (
    <div className="pg-rr">
      {[0, 1].map((k) => (
        <div className="pg-rr-slip" key={k}>
          <div className="pg-rr-head">
            <strong>RENT RECEIPT</strong>
            <span>No. {k ? '0124' : '0123'}</span>
          </div>
          <p>
            Received with thanks from <b>Ankit Verma</b> the sum of <b>₹ 14,500</b> (Rupees Fourteen Thousand Five Hundred only) towards rent of{' '}
            <b>Flat 3B, Shanti Apartments, Indiranagar, Bengaluru</b> for the month of <b>{k ? 'December' : 'November'} 2026</b>.
          </p>
          <div className="pg-rr-row">
            <span>Paid by: UPI</span>
            <span>Date: {k ? '05/12/2026' : '05/11/2026'}</span>
          </div>
          <div className="pg-rr-foot">
            <div className="pg-rr-rev">Revenue stamp</div>
            <div className="pg-rr-sig">
              <div />
              Landlord: S. Ramaswamy
              <br />
              PAN: ABCPR1234K
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function CertificatePage() {
  return (
    <div className="pg-cert">
      <div className="pg-cert-in">
        <span className="pg-cert-k">Government Senior Secondary School, Jaipur</span>
        <h1>Certificate of Merit</h1>
        <p>This is proudly presented to</p>
        <h2>Ananya Gupta</h2>
        <p>of Class VIII-B for securing First Position in the District Science Olympiad, 2026.</p>
        <div className="pg-cert-seal">★</div>
        <div className="pg-cert-sigs">
          <span>Class Teacher</span>
          <span>Principal</span>
        </div>
      </div>
    </div>
  );
}

export function WorksheetPage() {
  const rows = ['24 + 18 =', '56 − 29 =', '7 × 8 =', '63 ÷ 9 =', '125 + 375 =', '9 × 12 =', '300 − 147 =', '81 ÷ 3 ='];
  return (
    <div className="pg-ws">
      <div className="pg-ws-top">
        <span>Name: ____________</span>
        <span>Class: 4</span>
        <span>Date: ________</span>
      </div>
      <h1>Maths Practice · Sheet 12</h1>
      <div className="pg-ws-grid">
        {rows.map((r, i) => (
          <div key={r}>
            <i>{i + 1}.</i> {r} <u />
          </div>
        ))}
      </div>
      <h2>Word problem</h2>
      <p>Riya has 48 mangoes. She gives 15 to her friend and buys 22 more. How many mangoes does she have now?</p>
      <div className="pg-ws-box" />
      <div className="pg-ws-stars">☆ ☆ ☆</div>
    </div>
  );
}

export function TracingPage() {
  return (
    <div className="pg-tr">
      <h1>Trace the letters</h1>
      {['A', 'B', 'C', 'क', 'ख'].map((l) => (
        <div className="pg-tr-row" key={l}>
          <b>{l}</b>
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
      ))}
    </div>
  );
}

export function TimetablePage() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const subj = ['Maths', 'English', 'Science', 'Hindi', 'SST', 'Comp.', 'Art', 'PT'];
  return (
    <div className="pg-tt">
      <h1>Class 7-A · Timetable</h1>
      <table>
        <thead>
          <tr>
            <th />
            {[1, 2, 3, 4, 5, 6].map((p) => (
              <th key={p}>P{p}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((d, i) => (
            <tr key={d}>
              <th>{d}</th>
              {[0, 1, 2, 3, 4, 5].map((p) => (
                <td key={p}>{subj[(i * 3 + p * 5) % subj.length]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>Lunch break 11:40 – 12:10 · Assembly 7:50</p>
    </div>
  );
}

export function VisitingCardsPage() {
  return (
    <div className="pg-vc">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i}>
          <strong>Adv. Meera Iyer</strong>
          <span>Advocate, High Court of Madras</span>
          <small>Ch. 14, Law Chambers, Chennai</small>
          <small>+91 98400 12345</small>
        </div>
      ))}
    </div>
  );
}

export function LabelsPage() {
  const names = ['Priya Nair', 'Arjun Mehta', 'S. Khan', 'Divya Rao', 'K. Patel', 'Neha Joshi', 'R. Singh', 'Amit Das', 'L. Thomas', 'V. Reddy', 'M. Ali', 'T. Bose'];
  return (
    <div className="pg-lb">
      {names.map((n, i) => (
        <div key={n}>
          <strong>{n}</strong>
          <span>{12 + i}, MG Road, Pune 4110{10 + i}</span>
        </div>
      ))}
    </div>
  );
}

export function NocPage() {
  return (
    <div className="pg-aff pg-noc">
      <p className="pg-noc-r">Date: 22/12/2026</p>
      <p>To,
        <br />The Passport Officer,
        <br />Regional Passport Office, Lucknow</p>
      <h2>NO OBJECTION CERTIFICATE</h2>
      <p>
        This is to certify that <b>Mr. Vikas Tiwari</b>, Employee ID <b>EMP-2291</b>, is working with us as <b>Senior Accountant</b> since March 2019. We have no
        objection to his applying for an Indian passport.
      </p>
      <p>He is not involved in any disciplinary proceedings in this office.</p>
      <div className="pg-sign">
        <div />
        <span>For Avadh Traders Pvt. Ltd. · HR Manager</span>
      </div>
    </div>
  );
}

export function ColouringPage() {
  return (
    <div className="pg-col">
      <h1>Colour the elephant</h1>
      <svg viewBox="0 0 200 160" aria-hidden>
        <g fill="none" stroke="#000" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M40 110 C30 70 60 40 100 42 C140 40 165 62 160 100 L160 128 L142 128 L140 110 L80 110 L78 128 L60 128 L58 110 Z" />
          <path d="M150 70 C175 72 182 96 176 118 C174 126 166 126 166 118 C168 104 166 92 156 88" />
          <path d="M68 58 C52 50 44 70 54 84 C62 94 76 88 78 76" />
          <circle cx="136" cy="66" r="3" fill="#000" />
          <path d="M20 140 L190 140" />
          <path d="M30 36 l8 8 M38 36 l-8 8 M170 30 a8 8 0 1 0 0.1 0" />
        </g>
      </svg>
    </div>
  );
}

export const TEMPLATE_PAGES: { id: string; name: string; section: string; plus?: boolean; Page: () => ReactNode }[] = [
  { id: 'rent', name: 'Rent receipt', section: 'Office', Page: RentReceiptPage },
  { id: 'cert', name: 'Merit certificate', section: 'Office', plus: true, Page: CertificatePage },
  { id: 'ws', name: 'Maths worksheet', section: 'Study', Page: WorksheetPage },
  { id: 'trace', name: 'Letter tracing', section: 'Kids', Page: TracingPage },
  { id: 'tt', name: 'Class timetable', section: 'Study', Page: TimetablePage },
  { id: 'vc', name: 'Visiting cards', section: 'Office', plus: true, Page: VisitingCardsPage },
  { id: 'noc', name: 'NOC letter', section: 'Legal', Page: NocPage },
  { id: 'lb', name: 'Address labels', section: 'Labels', Page: LabelsPage },
  { id: 'col', name: 'Colouring page', section: 'Kids', plus: true, Page: ColouringPage },
];
