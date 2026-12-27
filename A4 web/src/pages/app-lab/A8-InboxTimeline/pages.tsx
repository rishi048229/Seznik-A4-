/**
 * Real A4 pages (794 x 1123 CSS px, the A4 page at 96 dpi), scaled down to any width.
 * Black only, like the thermal print. Used for the stack, the drawer, previews and the print feed.
 */
import type { CSSProperties, ReactNode } from 'react';

export type PageKind =
  | 'affidavit'
  | 'worksheet'
  | 'receipt'
  | 'certificate'
  | 'cornell'
  | 'tracing'
  | 'agreement'
  | 'rti'
  | 'register'
  | 'salary'
  | 'blank';

export interface AffidavitData {
  name: string;
  relation: 'S/o' | 'D/o' | 'W/o';
  father: string;
  age: string;
  address: string;
  since: string;
  purpose: string;
  place: string;
  date: string;
}

export const SAMPLE_AFFIDAVIT: AffidavitData = {
  name: 'Ramesh Kumar Sharma',
  relation: 'S/o',
  father: 'Suresh Chand Sharma',
  age: '42',
  address: 'House No. 14, Gali No. 3, Laxmi Nagar, Delhi 110092',
  since: 'March 2016',
  purpose: 'bank KYC',
  place: 'Delhi',
  date: '26 December 2026',
};

export const PAGE_W = 794;
export const PAGE_H = 1123;

/** Where each affidavit field sits on the page (y in page px), for zooming the preview to it. */
export const FIELD_Y: Record<keyof AffidavitData, number> = {
  name: 300,
  relation: 300,
  father: 330,
  age: 330,
  address: 360,
  since: 520,
  purpose: 590,
  place: 900,
  date: 900,
};

function F({ k, hi, children }: { k: keyof AffidavitData; hi?: keyof AffidavitData | null; children: ReactNode }) {
  return <b className={`a8-pg-fill${hi === k ? ' hi' : ''}`}>{children}</b>;
}

function Affidavit({ d, hi }: { d: AffidavitData; hi?: keyof AffidavitData | null }) {
  const blank = (v: string, w = 160) => (v.trim() ? v : <span className="a8-pg-blank" style={{ width: w }} />);
  return (
    <>
      <div className="a8-pg-stampnote">Print on non-judicial stamp paper of the value your state requires</div>
      <h1 className="a8-pg-h1">AFFIDAVIT</h1>
      <p className="a8-pg-sub">(Proof of residential address)</p>
      <p className="a8-pg-p">
        I, <F k="name" hi={hi}>{blank(d.name, 240)}</F>, {d.relation} Shri <F k="father" hi={hi}>{blank(d.father, 220)}</F>, aged about{' '}
        <F k="age" hi={hi}>{blank(d.age, 40)}</F> years, resident of <F k="address" hi={hi}>{blank(d.address, 320)}</F>, do hereby solemnly
        affirm and declare as under:
      </p>
      <ol className="a8-pg-ol">
        <li>That I am a citizen of India and the deponent of this affidavit, and I know the facts stated below.</li>
        <li>
          That I have been living at the above address since <F k="since" hi={hi}>{blank(d.since, 120)}</F>, and it is my permanent address.
        </li>
        <li>
          That this affidavit is made for <F k="purpose" hi={hi}>{blank(d.purpose, 160)}</F>, as proof of my residential address.
        </li>
        <li>That I have no other residential address at present.</li>
        <li>That the statements made above are true to the best of my knowledge and belief, and nothing has been concealed.</li>
      </ol>
      <div className="a8-pg-sign">DEPONENT</div>
      <h2 className="a8-pg-h2">VERIFICATION</h2>
      <p className="a8-pg-p">
        Verified at <F k="place" hi={hi}>{blank(d.place, 100)}</F> on this <F k="date" hi={hi}>{blank(d.date, 160)}</F> that the contents of
        the above affidavit are true and correct to my knowledge and belief, and nothing material has been concealed therefrom.
      </p>
      <div className="a8-pg-sign">DEPONENT</div>
    </>
  );
}

function Worksheet() {
  const qs = ['3/4 + 1/8 =', '5/6 − 1/3 =', '2/5 × 10 =', '7/9 ÷ 7 =', 'Simplify 18/24', 'Which is bigger: 3/5 or 4/7?', '1 1/2 + 2 3/4 =', 'Write 0.75 as a fraction'];
  return (
    <>
      <div className="a8-pg-row">
        <span>Class 7 · Mathematics</span>
        <span>Worksheet 12</span>
      </div>
      <h1 className="a8-pg-h1 left">Fractions: add, subtract, multiply</h1>
      <div className="a8-pg-row lines">
        <span>Name ____________________</span>
        <span>Roll no. ______</span>
        <span>Date ________</span>
      </div>
      <div className="a8-pg-qs">
        {qs.map((q, i) => (
          <div key={q} className="a8-pg-q">
            <span className="n">{i + 1}.</span> {q}
            <div className="box" />
          </div>
        ))}
      </div>
      <div className="a8-pg-note">Show your working in the box. Each question carries 2 marks.</div>
    </>
  );
}

function Receipt() {
  return (
    <>
      <h1 className="a8-pg-h1">RENT RECEIPT</h1>
      <div className="a8-pg-row">
        <span>Receipt no. 012</span>
        <span>Date: 01 December 2026</span>
      </div>
      <p className="a8-pg-p big">
        Received with thanks from <b>Mr. Anil Mehta</b> the sum of <b>₹ 18,000</b> (Rupees Eighteen Thousand only) by UPI towards the rent of{' '}
        <b>December 2026</b> for the premises at <b>Flat 302, Shanti Apartments, Sector 9, Dwarka, New Delhi 110077</b>.
      </p>
      <div className="a8-pg-table">
        {[
          ['Monthly rent', '₹ 18,000'],
          ['Maintenance', 'Included'],
          ['Paid by', 'UPI · Ref 4417 2290 1186'],
          ['Landlord PAN', 'AKXPS 4421 L'],
        ].map(([a, b]) => (
          <div key={a}>
            <span>{a}</span>
            <span>{b}</span>
          </div>
        ))}
      </div>
      <div className="a8-pg-stampbox">Revenue stamp</div>
      <div className="a8-pg-sign">Kamla Devi (Landlord)</div>
    </>
  );
}

function Certificate() {
  return (
    <div className="a8-pg-cert">
      <div className="a8-pg-cert-in">
        <div className="a8-pg-cert-school">Government Senior Secondary School, Rohini</div>
        <h1>Certificate of Appreciation</h1>
        <p>This certificate is proudly presented to</p>
        <div className="a8-pg-cert-name">Priya Verma</div>
        <p>of Class 9-B, for securing first position in the Inter-School Science Quiz held on 14 November 2026.</p>
        <div className="a8-pg-cert-signs">
          <span>Class Teacher</span>
          <span className="seal">★</span>
          <span>Principal</span>
        </div>
      </div>
    </div>
  );
}

function Cornell() {
  return (
    <div className="a8-pg-cornell">
      <div className="top">
        <span>Topic: The French Revolution</span>
        <span>History · 9 Dec</span>
      </div>
      <div className="mid">
        <div className="cue">
          <b>Cues</b>
          <span>1789?</span>
          <span>Estates</span>
          <span>Bastille</span>
        </div>
        <div className="notes">
          {Array.from({ length: 22 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      </div>
      <div className="sum">
        <b>Summary</b>
      </div>
    </div>
  );
}

function Tracing() {
  const rows = ['A a', 'B b', 'C c', 'क', 'ख', '1 2 3'];
  return (
    <>
      <div className="a8-pg-row">
        <span>Trace and write</span>
        <span>Name ____________</span>
      </div>
      <div className="a8-pg-trace">
        {rows.map((r) => (
          <div key={r}>
            <b>{r}</b>
            <span>{`${r}  ${r}  ${r}  ${r}`}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function Agreement() {
  return (
    <>
      <h1 className="a8-pg-h1">RENT AGREEMENT</h1>
      <p className="a8-pg-p">
        This rent agreement is made at New Delhi on this 1st day of January 2027 between <b>Smt. Kamla Devi</b>, W/o Late Shri Om Prakash,
        R/o B-41, Janakpuri, New Delhi (the Landlord), and <b>Mr. Anil Mehta</b>, S/o Shri Rajiv Mehta (the Tenant).
      </p>
      <ol className="a8-pg-ol">
        <li>That the monthly rent is ₹ 18,000, payable on or before the 5th of every month.</li>
        <li>That the tenancy is for 11 months, starting 1 January 2027.</li>
        <li>That the Tenant has paid a security deposit of ₹ 36,000, refundable at the end of the tenancy.</li>
        <li>That electricity and water bills will be paid by the Tenant as per the meter readings.</li>
        <li>That either party may end this agreement by giving one month&apos;s notice in writing.</li>
        <li>That the Tenant shall not sublet the premises or use them for any unlawful purpose.</li>
      </ol>
      <div className="a8-pg-row sign">
        <span>Landlord</span>
        <span>Tenant</span>
      </div>
      <div className="a8-pg-row sign">
        <span>Witness 1</span>
        <span>Witness 2</span>
      </div>
    </>
  );
}

function Rti() {
  return (
    <>
      <p className="a8-pg-p">
        To,
        <br />
        The Public Information Officer,
        <br />
        Municipal Corporation of Delhi, Shahdara South Zone
      </p>
      <h2 className="a8-pg-h2 left">Subject: Application under Section 6(1) of the RTI Act, 2005</h2>
      <p className="a8-pg-p">Sir / Madam, please provide the following information:</p>
      <ol className="a8-pg-ol">
        <li>The status of my complaint no. 2026/SH/4471 about the broken drain in Gali No. 3, Laxmi Nagar.</li>
        <li>The name of the officer who is handling the complaint.</li>
        <li>Certified copies of the inspection report, if any.</li>
      </ol>
      <p className="a8-pg-p">I have paid the fee of ₹ 10 by Indian Postal Order no. 47F 228190.</p>
      <div className="a8-pg-sign">Ramesh Kumar Sharma</div>
    </>
  );
}

function Register() {
  const names = ['Aarav Singh', 'Diya Patel', 'Ishaan Gupta', 'Kavya Nair', 'Mohit Yadav', 'Neha Joshi', 'Rohan Das', 'Sana Khan', 'Tanvi Rao', 'Vikram Jain'];
  return (
    <>
      <h1 className="a8-pg-h1">ATTENDANCE REGISTER</h1>
      <div className="a8-pg-row">
        <span>Class 7-A · December 2026</span>
        <span>Teacher: Mrs. S. Bhatt</span>
      </div>
      <div className="a8-pg-reg">
        {names.map((n, i) => (
          <div key={n}>
            <span>{i + 1}</span>
            <span>{n}</span>
            {Array.from({ length: 12 }, (_, j) => (
              <i key={j}>{(i * 7 + j) % 11 === 0 ? 'A' : 'P'}</i>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function Salary() {
  return (
    <>
      <h1 className="a8-pg-h1">SALARY SLIP · NOVEMBER 2026</h1>
      <div className="a8-pg-row">
        <span>Sharma &amp; Associates, Advocates</span>
        <span>Emp. no. 07</span>
      </div>
      <div className="a8-pg-table">
        {[
          ['Name', 'Sunita Rawat'],
          ['Designation', 'Office Assistant'],
          ['Basic', '₹ 16,000'],
          ['HRA', '₹ 4,000'],
          ['Conveyance', '₹ 1,600'],
          ['PF deduction', '− ₹ 1,920'],
          ['Net pay', '₹ 19,680'],
        ].map(([a, b]) => (
          <div key={a}>
            <span>{a}</span>
            <span>{b}</span>
          </div>
        ))}
      </div>
      <div className="a8-pg-sign">Authorised signatory</div>
    </>
  );
}

export function PageBody({ kind, data = SAMPLE_AFFIDAVIT, hi, style }: { kind: PageKind; data?: AffidavitData; hi?: keyof AffidavitData | null; style?: CSSProperties }) {
  let body: ReactNode = null;
  if (kind === 'affidavit') body = <Affidavit d={data} hi={hi} />;
  else if (kind === 'worksheet') body = <Worksheet />;
  else if (kind === 'receipt') body = <Receipt />;
  else if (kind === 'certificate') body = <Certificate />;
  else if (kind === 'cornell') body = <Cornell />;
  else if (kind === 'tracing') body = <Tracing />;
  else if (kind === 'agreement') body = <Agreement />;
  else if (kind === 'rti') body = <Rti />;
  else if (kind === 'register') body = <Register />;
  else if (kind === 'salary') body = <Salary />;
  return (
    <div className={`a8-pg${kind === 'certificate' ? ' cert' : ''}`} style={style}>
      {body}
    </div>
  );
}

/** An A4 page scaled to `width` CSS px. */
export function A4Page({ kind, width, data, hi, className }: { kind: PageKind; width: number; data?: AffidavitData; hi?: keyof AffidavitData | null; className?: string }) {
  const s = width / PAGE_W;
  return (
    <div className={`a8-pg-frame ${className ?? ''}`} style={{ width, height: Math.round(width * (PAGE_H / PAGE_W)) }}>
      <PageBody kind={kind} data={data} hi={hi} style={{ transform: `scale(${s})` }} />
    </div>
  );
}
