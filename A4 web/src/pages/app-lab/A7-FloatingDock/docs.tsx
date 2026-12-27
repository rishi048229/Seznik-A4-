/**
 * Real A4 page previews for the A7 prototype: the address proof affidavit (live, field by field) and small
 * thumbnails of other Seznik pages. Pages are laid out at 595 x 842 (A4 in points) and scaled down, so a
 * thumbnail is the actual page, not a drawing of one. Black ink only, like the thermal printer.
 */
import { motion } from 'motion/react';
import type { ReactNode } from 'react';

import './docs.css';

export type Rel = 'S/o' | 'D/o' | 'W/o';
export type LiveAs = 'Owner' | 'Tenant' | 'With family';
export interface Aff {
  name: string;
  rel: Rel;
  parent: string;
  age: string;
  address: string;
  since: string;
  as: LiveAs;
  previous: string;
  purpose: string;
  place: string;
  date: string;
}
export type AffKey = keyof Aff;

export const AFF_SAMPLE: Aff = {
  name: 'Rahul Yadav',
  rel: 'S/o',
  parent: 'Shyam Lal Yadav',
  age: '32',
  address: 'House no. 118, Ward no. 7, Civil Lines, Jhansi, Uttar Pradesh 284001',
  since: 'March 2019',
  as: 'Tenant',
  previous: '',
  purpose: 'updating my address in my Aadhaar card',
  place: 'Jhansi',
  date: '26/12/2026',
};

/** A4 sheet scaled to `width` CSS px. */
export function Sheet({ width, children, className = '' }: { width: number; children: ReactNode; className?: string }) {
  const s = width / 595;
  return (
    <div className={`d-sheet ${className}`} style={{ width, height: Math.round(842 * s) }}>
      <div className="d-paper" style={{ transform: `scale(${s})` }}>
        {children}
      </div>
    </div>
  );
}

const AS_TEXT: Record<LiveAs, string> = { Owner: 'as the owner of the said premises', Tenant: 'as a tenant', 'With family': 'along with my family' };

function F({ k, v, focus, live, blank = 90, text, onPick }: { k: AffKey; v: Aff; focus?: AffKey | null; live?: boolean; blank?: number; text?: string; onPick?: (k: AffKey) => void }) {
  const val = text ?? v[k];
  const cls = `d-f${focus === k ? ' d-on' : ''}${val ? '' : ' d-empty'}${onPick ? ' d-pick' : ''}`;
  return (
    <span className={cls} onClick={onPick ? () => onPick(k) : undefined} style={val ? undefined : { width: blank }}>
      {live && val ? <motion.span key={val} className="d-flash" initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 1.1 }} /> : null}
      {val || '\u00a0'}
    </span>
  );
}

export function AffidavitPage({ v, focus, live, onPick }: { v: Aff; focus?: AffKey | null; live?: boolean; onPick?: (k: AffKey) => void }) {
  const p = { v, focus, live, onPick };
  return (
    <div className="d-aff">
      <div className="d-stampbox">Space for e-stamp paper</div>
      <h1 className="d-title">AFFIDAVIT FOR ADDRESS PROOF</h1>
      <p>
        I, <F k="name" {...p} blank={140} />, aged about <F k="age" {...p} blank={36} /> years, <F k="rel" {...p} blank={30} /> <F k="parent" {...p} blank={140} />, do hereby solemnly affirm and declare as under:
      </p>
      <ol className="d-clauses">
        <li>
          That I am presently residing at <F k="address" {...p} blank={260} /> <F k="as" {...p} text={AS_TEXT[v.as]} />, since <F k="since" {...p} blank={90} />.
        </li>
        {v.previous ? (
          <li>
            That before this, I was residing at <F k="previous" {...p} />.
          </li>
        ) : null}
        <li>That the above address is my correct and current residential address, and all communication may be sent to me at this address.</li>
        <li>
          That this affidavit is being made for the purpose of <F k="purpose" {...p} blank={200} /> and for no other purpose.
        </li>
        <li>That the above statements are true and correct to the best of my knowledge and belief.</li>
      </ol>
      <div className="d-sign">
        <div className="d-sigline" />
        <b>DEPONENT</b>
        <span>
          (<F k="name" {...p} blank={120} />)
        </span>
      </div>
      <h2 className="d-h2">VERIFICATION</h2>
      <p>
        Verified at <F k="place" {...p} blank={90} /> on this <F k="date" {...p} blank={90} /> that the contents of the above affidavit are true and correct to the best of my knowledge and belief, and that nothing material has been concealed therefrom.
      </p>
      <div className="d-sign">
        <div className="d-sigline" />
        <b>DEPONENT</b>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ other pages, as thumbnails */

export type DocKind =
  | 'affidavit' | 'legal' | 'rent' | 'receipt' | 'salary' | 'certificate' | 'visiting' | 'letterhead' | 'register'
  | 'worksheet' | 'timetable' | 'revision' | 'planner' | 'lined' | 'grid' | 'cornell'
  | 'tracing' | 'colouring' | 'chart' | 'stickers' | 'labels' | 'stencil' | 'idphotos' | 'twoup';

const LEGAL_TITLES: Record<string, [string, string]> = {
  'Name change': ['AFFIDAVIT FOR CHANGE OF NAME', 'That I was earlier known as Pooja Verma and have changed my name to Pooja Agarwal after my marriage.'],
  'Gap year': ['AFFIDAVIT FOR GAP IN STUDIES', 'That I could not continue my studies from June 2024 to May 2025 because I was preparing for competitive exams.'],
  'Lost document': ['AFFIDAVIT FOR LOSS OF DOCUMENT', 'That my original Class 10 marksheet, Roll no. 2318841, was lost while travelling from Agra to Delhi.'],
  Income: ['AFFIDAVIT OF ANNUAL INCOME', 'That the total annual income of my family from all sources is ₹1,80,000 (Rupees one lakh eighty thousand only).'],
  Undertaking: ['UNDERTAKING', 'I hereby undertake that I shall abide by all the rules of the institution and shall not indulge in any act of indiscipline.'],
  NOC: ['NO OBJECTION CERTIFICATE', 'I, Ram Prakash Gupta, owner of the premises, have no objection to my tenant using this address for an electricity connection.'],
  'Power of attorney': ['SPECIAL POWER OF ATTORNEY', 'I appoint my brother Vikas Sharma as my lawful attorney to appear before the Sub-Registrar, Lucknow on my behalf.'],
  RTI: ['APPLICATION UNDER RTI ACT, 2005', 'To, The Public Information Officer, Nagar Nigam, Kanpur. Please provide the status of my water connection application.'],
  'Police complaint': ['COMPLAINT TO THE SHO', 'To, The Station House Officer, Police Station Kotwali, Varanasi. Subject: Theft of my mobile phone on 24/12/2026.'],
};

const P = ({ children }: { children: ReactNode }) => <p className="d-p">{children}</p>;
const filler =
  'That the facts stated above are true to my knowledge and nothing material has been concealed. I make this statement on oath for the purpose mentioned above and for no other purpose.';

export function MiniDoc({ kind, width, name = '' }: { kind: DocKind; width: number; name?: string }) {
  return (
    <Sheet width={width} className="d-mini">
      <DocBody kind={kind} name={name} />
    </Sheet>
  );
}

function DocBody({ kind, name }: { kind: DocKind; name: string }) {
  switch (kind) {
    case 'affidavit':
      return <AffidavitPage v={AFF_SAMPLE} />;
    case 'legal': {
      const [title, first] = LEGAL_TITLES[name] ?? LEGAL_TITLES['Name change'];
      return (
        <div className="d-aff">
          <div className="d-stampbox">Space for e-stamp paper</div>
          <h1 className="d-title">{title}</h1>
          <P>{first}</P>
          <ol className="d-clauses">
            <li>{filler}</li>
            <li>That I am a citizen of India and a permanent resident of the address given above.</li>
            <li>{filler}</li>
          </ol>
          <div className="d-sign"><div className="d-sigline" /><b>DEPONENT</b></div>
        </div>
      );
    }
    case 'rent':
      return (
        <div className="d-aff">
          <div className="d-stampbox">Space for e-stamp paper</div>
          <h1 className="d-title">RENT AGREEMENT</h1>
          <P>This Rent Agreement is made at Lucknow on 1st January 2027 between Ram Prakash Gupta (Owner) and Rohit Kumar (Tenant).</P>
          <ol className="d-clauses">
            <li>That the monthly rent is ₹12,000 (Rupees twelve thousand only), payable on or before the 5th of every month.</li>
            <li>That the tenant has paid a security deposit of ₹24,000, refundable at the end of the tenancy.</li>
            <li>That this agreement is for 11 months, from 01/01/2027 to 30/11/2027.</li>
            <li>That either party may end this agreement by giving one month's notice in writing.</li>
          </ol>
          <div className="d-two"><div className="d-sign"><div className="d-sigline" /><b>OWNER</b></div><div className="d-sign"><div className="d-sigline" /><b>TENANT</b></div></div>
        </div>
      );
    case 'receipt':
      return (
        <div className="d-receipts">
          {['November 2026', 'December 2026'].map((m) => (
            <div className="d-receipt" key={m}>
              <div className="d-rhead"><b>RENT RECEIPT</b><span>No. {m.startsWith('N') ? '011' : '012'}</span></div>
              <P>Received with thanks from <b>Rohit Kumar</b> the sum of <b>₹12,000</b> (Rupees twelve thousand only) towards rent for <b>{m}</b> for the premises at B-14, Gomti Nagar, Lucknow.</P>
              <div className="d-rfoot"><span>Date: 05/{m.startsWith('N') ? '11' : '12'}/2026</span><span className="d-revenue">Revenue<br />stamp</span><span>Ram Prakash Gupta<br />(Owner)</span></div>
            </div>
          ))}
        </div>
      );
    case 'salary':
      return (
        <div className="d-doc">
          <div className="d-lh"><b>SHARMA &amp; SONS TRADERS</b><span>Sadar Bazar, Agra · GSTIN 09AABCS1429B1Z5</span></div>
          <h1 className="d-title">SALARY SLIP · NOVEMBER 2026</h1>
          <table className="d-table">
            <tbody>
              <tr><td>Employee</td><td>Suresh Kumar</td><td>Days worked</td><td>26</td></tr>
              <tr><th colSpan={2}>Earnings</th><th colSpan={2}>Deductions</th></tr>
              <tr><td>Basic</td><td>₹14,000</td><td>PF</td><td>₹1,680</td></tr>
              <tr><td>HRA</td><td>₹4,200</td><td>ESI</td><td>₹137</td></tr>
              <tr><td>Travel</td><td>₹1,600</td><td>Advance</td><td>₹1,000</td></tr>
              <tr><th>Total</th><th>₹19,800</th><th>Net pay</th><th>₹16,983</th></tr>
            </tbody>
          </table>
          <div className="d-two"><div className="d-sign"><div className="d-sigline" /><b>EMPLOYEE</b></div><div className="d-sign"><div className="d-sigline" /><b>FOR THE EMPLOYER</b></div></div>
        </div>
      );
    case 'certificate':
      return (
        <div className="d-cert">
          <div className="d-cert-in">
            <span className="d-cert-k">CERTIFICATE</span>
            <span className="d-cert-s">OF APPRECIATION</span>
            <span className="d-cert-p">This is proudly presented to</span>
            <span className="d-cert-n">Aarav Singh</span>
            <span className="d-cert-p">for winning first prize in the inter-school drawing competition, December 2026.</span>
            <div className="d-two"><div className="d-sign"><div className="d-sigline" /><b>CLASS TEACHER</b></div><div className="d-sign"><div className="d-sigline" /><b>PRINCIPAL</b></div></div>
          </div>
        </div>
      );
    case 'visiting':
      return (
        <div className="d-cards">
          {Array.from({ length: 10 }, (_, i) => (
            <div className="d-card" key={i}><b>Adv. Anjali Verma</b><span>Civil &amp; Family Matters</span><span>Chamber 14, District Court, Jhansi</span><span>+91 98390 24410</span></div>
          ))}
        </div>
      );
    case 'letterhead':
      return (
        <div className="d-doc">
          <div className="d-lh big"><b>VERMA LAW CHAMBERS</b><span>Chamber 14, District Court Compound, Jhansi 284001 · +91 98390 24410</span></div>
          <P>Ref. no. VLC/2026/118 &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Date: 26/12/2026</P>
          <P>To, The Branch Manager, State Bank of India, Sipri Bazar, Jhansi.</P>
          <P>Subject: Legal notice regarding loan account no. 3981 0042 117.</P>
          <P>{filler}</P>
        </div>
      );
    case 'register':
      return (
        <div className="d-doc">
          <h1 className="d-title">{name === 'Visitor register' ? 'VISITOR REGISTER' : 'ATTENDANCE REGISTER · DECEMBER 2026'}</h1>
          <div className="d-gridtable">
            {Array.from({ length: 18 }, (_, r) => (
              <div className="d-gr" key={r}>
                {Array.from({ length: 8 }, (_, c) => (
                  <span key={c}>{r === 0 ? ['S.No', 'Name', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][c] : c === 0 ? r : c === 1 ? ['Ravi', 'Sunita', 'Imran', 'Kavya', 'Deepak', 'Neha', 'Arjun', 'Pooja', 'Manoj'][r % 9] : ''}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
      );
    case 'worksheet':
      return (
        <div className="d-doc">
          <div className="d-ws-head"><b>Times Tables</b><span>Class 3 · Name: ____________ · Date: ______</span></div>
          <div className="d-ws">
            {Array.from({ length: 24 }, (_, i) => {
              const a = 2 + (i % 9);
              const b = 1 + ((i * 7) % 10);
              return <span key={i}>{a} × {b} = ______</span>;
            })}
          </div>
          <div className="d-ws-foot">Well done! ★ Colour a star for every 5 right answers.</div>
        </div>
      );
    case 'timetable':
      return (
        <div className="d-doc">
          <h1 className="d-title">CLASS TIMETABLE · VII B</h1>
          <div className="d-tt">
            {['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, r) => (
              <div className="d-gr" key={r}>
                {['', '8:00', '8:45', '9:30', '10:30', '11:15', '12:00'].map((t, c) => (
                  <span key={c}>{r === 0 ? t : c === 0 ? d : ['Maths', 'Hindi', 'Science', 'English', 'SST', 'Sanskrit', 'Art', 'PT'][(r * 3 + c) % 8]}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
      );
    case 'revision':
    case 'planner':
      return (
        <div className="d-doc">
          <h1 className="d-title">{kind === 'planner' ? 'EXAM PLANNER · BOARDS 2027' : 'REVISION SHEET · SCIENCE CH. 4'}</h1>
          {['Key words', 'Formulas', 'Questions I got wrong', 'Revise again on'].map((h) => (
            <div className="d-box" key={h}><b>{h}</b><div className="d-lines" /></div>
          ))}
        </div>
      );
    case 'lined':
      return <div className="d-ruled" />;
    case 'grid':
      return <div className="d-squares" />;
    case 'cornell':
      return (
        <div className="d-cornell">
          <div className="d-c-top">Topic: Photosynthesis · Date: 26/12</div>
          <div className="d-c-cue">Cues</div>
          <div className="d-c-notes d-ruled" />
          <div className="d-c-sum">Summary</div>
        </div>
      );
    case 'tracing':
      return (
        <div className="d-doc">
          <div className="d-ws-head"><b>Trace the letters</b><span>Name: ____________</span></div>
          {['A a', 'B b', 'C c', 'D d'].map((l) => (
            <div className="d-trace" key={l}>
              {Array.from({ length: 4 }, (_, i) => <span key={i} className={i === 0 ? 'solid' : ''}>{l}</span>)}
            </div>
          ))}
        </div>
      );
    case 'colouring':
      return (
        <div className="d-colour">
          <svg viewBox="0 0 200 260" fill="none" stroke="#111" strokeWidth="2.4" strokeLinejoin="round">
            <circle cx="100" cy="70" r="34" />
            <path d="M100 18v12M100 110v12M48 70h12M140 70h12M64 34l8 8M128 98l8 8M64 106l8-8M128 42l8-8" />
            <path d="M30 230c20-50 50-70 70-70s50 20 70 70z" />
            <path d="M60 230c8-20 20-30 40-30s32 10 40 30" />
            <path d="M90 180c4 6 16 6 20 0" />
          </svg>
          <span>Colour the sun and the hill</span>
        </div>
      );
    case 'chart':
      return (
        <div className="d-doc">
          <h1 className="d-title">MY GOOD HABITS CHART</h1>
          <div className="d-gridtable chart">
            {['', 'Brush', 'Read', 'Water', 'Help', 'Sleep'].map((h, r) => (
              <div className="d-gr" key={r}>{['', 'M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, c) => <span key={c}>{r === 0 ? d : c === 0 ? h : (r + c) % 3 === 0 ? '★' : ''}</span>)}</div>
            ))}
          </div>
        </div>
      );
    case 'stickers':
    case 'labels':
      return (
        <div className={`d-labels${kind === 'stickers' ? ' round' : ''}`}>
          {Array.from({ length: kind === 'stickers' ? 20 : 14 }, (_, i) => (
            <div key={i}>{kind === 'stickers' ? ['★', 'Good job', '☺', 'Super', '✓'][i % 5] : <><b>Mrs. Kavita Rao</b><span>12, MG Road, Indore 452001</span></>}</div>
          ))}
        </div>
      );
    case 'stencil':
      return (
        <div className="d-colour">
          <svg viewBox="0 0 200 260" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M100 30c30 30 50 60 50 90a50 50 0 0 1-100 0c0-30 20-60 50-90z" />
            <path d="M100 80c14 16 22 30 22 44a22 22 0 0 1-44 0c0-14 8-28 22-44z" />
            <path d="M40 210c40-20 80-20 120 0M55 235c30-14 60-14 90 0" />
          </svg>
          <span>Stencil · mirror on</span>
        </div>
      );
    case 'idphotos':
      return (
        <div className="d-idp">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i}><svg viewBox="0 0 35 45"><circle cx="17.5" cy="17" r="8" fill="#555" /><path d="M3 45c2-12 8-16 14.5-16S30 33 32 45z" fill="#555" /></svg></div>
          ))}
        </div>
      );
    case 'twoup':
      return (
        <div className="d-twoup">
          {[0, 1].map((i) => (
            <div key={i}><b>Page {i + 1}</b><div className="d-lines" /></div>
          ))}
        </div>
      );
  }
}
