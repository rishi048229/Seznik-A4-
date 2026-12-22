import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { billHtml } from '@/lib/bills/bill-html';
import { qrSvg } from '@/lib/printables/codes';
import { CUSTOMERS, OPEN_LINES, PROFILE, makeBill } from './data';

export const A4_W = 794;
export const A4_H = 1123;

/** Measures its width and scales a true-size A4 page (794 × 1123) into it. */
export function Scaled({ children, className = '' }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const s = w ? w / A4_W : 0.2;
  return (
    <div ref={box} className={`s10-scaled ${className}`} style={{ height: w ? Math.round(A4_H * s) : undefined }}>
      <div className="s10-scaled-in" style={{ transform: `scale(${s})` }}>
        {children}
      </div>
    </div>
  );
}

/** The real printed HTML in a sandboxed frame (page one). */
export function HtmlPage({ html, title = 'Preview' }: { html: string; title?: string }) {
  const [shown, setShown] = useState(html);
  useEffect(() => {
    const t = setTimeout(() => setShown(html), 140);
    return () => clearTimeout(t);
  }, [html]);
  return <iframe className="s10-frame" title={title} sandbox="allow-same-origin" srcDoc={shown} tabIndex={-1} />;
}

const SAMPLE_INVOICE = () => billHtml(makeBill(OPEN_LINES, 0, '29'), PROFILE, { copies: ['original'] });

export type Kind =
  | 'invoice'
  | 'tags'
  | 'rent'
  | 'salary'
  | 'tracing'
  | 'maths'
  | 'cards'
  | 'resume'
  | 'certificate'
  | 'graph'
  | 'labels'
  | 'standee'
  | 'agreement'
  | 'omr'
  | 'photos'
  | 'notes'
  | 'poster'
  | 'wordsearch'
  | 'colouring'
  | 'chart'
  | 'qpaper';

/** A sample A4 page of each kind, drawn at true size. Wrap it in <Scaled>. */
export function Doc({ kind }: { kind: Kind }) {
  const invoice = useMemo(() => (kind === 'invoice' ? SAMPLE_INVOICE() : ''), [kind]);
  if (kind === 'invoice') return <HtmlPage html={invoice} title="Tax invoice preview" />;
  return <div className={`s10-page s10-d-${kind}`}>{BODY[kind]()}</div>;
}

const TAGS = [
  ['Basmati rice 1 kg', 120, 99],
  ['Toor dal 1 kg', 165, 149],
  ['Sunflower oil 1 L', 189, 169],
  ['Atta 5 kg', 285, 255],
  ['Sugar 1 kg', 52, 48],
  ['Tea 250 g', 140, 125],
  ['Poha 500 g', 60, 52],
  ['Besan 500 g', 75, 68],
] as const;

const BODY: Record<Exclude<Kind, 'invoice'>, () => ReactNode> = {
  tags: () => (
    <div className="s10-tags">
      {Array.from({ length: 24 }, (_, i) => {
        const [name, mrp, price] = TAGS[i % TAGS.length];
        return (
          <div key={i} className="s10-tag">
            <small>{name}</small>
            <s>MRP ₹{mrp}</s>
            <b>₹{price}</b>
            <em>{Math.round(((mrp - price) / mrp) * 100)}% OFF</em>
            <i className="s10-barcode" />
          </div>
        );
      })}
    </div>
  ),
  rent: () => (
    <>
      {['April', 'May', 'June'].map((m) => (
        <div key={m} className="s10-rent">
          <header>
            <b>RENT RECEIPT</b>
            <span>No. {m === 'April' ? 41 : m === 'May' ? 42 : 43} · {m} 2026</span>
          </header>
          <p>
            Received with thanks from <u>Ankit Verma</u> the sum of <u>₹18,000</u> (Rupees Eighteen Thousand Only) by UPI towards rent of <u>Flat 302, Shanti Apartments, Kothrud, Pune 411038</u> for the month of <u>{m} 2026</u>.
          </p>
          <footer>
            <span>Landlord: Suresh Kulkarni · PAN ABKPK4410L</span>
            <i>Revenue stamp</i>
            <span className="s10-sig">Signature</span>
          </footer>
        </div>
      ))}
    </>
  ),
  salary: () => (
    <div className="s10-salary">
      <h1>Sharma Traders</h1>
      <p className="s10-c">Salary slip for November 2026</p>
      <div className="s10-kv">
        <span>Employee</span>
        <b>Vikas Pawar</b>
        <span>Designation</span>
        <b>Store assistant</b>
        <span>Days paid</span>
        <b>30</b>
        <span>Bank A/c</span>
        <b>XXXX4410</b>
      </div>
      <table>
        <thead>
          <tr>
            <th>Earnings</th>
            <th>₹</th>
            <th>Deductions</th>
            <th>₹</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Basic</td>
            <td>14,000</td>
            <td>PF</td>
            <td>1,680</td>
          </tr>
          <tr>
            <td>HRA</td>
            <td>5,600</td>
            <td>ESI</td>
            <td>165</td>
          </tr>
          <tr>
            <td>Conveyance</td>
            <td>1,600</td>
            <td>Professional tax</td>
            <td>200</td>
          </tr>
          <tr>
            <th>Gross</th>
            <th>21,200</th>
            <th>Total</th>
            <th>2,045</th>
          </tr>
        </tbody>
      </table>
      <p className="s10-net">
        Net pay <b>₹19,155</b>
        <br />
        <small>Rupees Nineteen Thousand One Hundred Fifty Five Only</small>
      </p>
    </div>
  ),
  tracing: () => (
    <div className="s10-trace">
      <header>
        <b>Trace the letters</b>
        <span>Name: Aarav ________ Date: ________</span>
      </header>
      {['A', 'B', 'C', 'D', 'E', 'F'].map((l) => (
        <div key={l} className="s10-trace-row">
          <b>{l}</b>
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
      ))}
    </div>
  ),
  maths: () => (
    <div className="s10-maths">
      <header>
        <div>
          <b>Addition · 2 digits</b>
          <span>Class 2 · Sheet 4</span>
        </div>
        <span>Name ____________ Score ___ / 30</span>
      </header>
      <div className="s10-sums">
        {Array.from({ length: 30 }, (_, i) => {
          const a = 12 + ((i * 37) % 77);
          const b = 10 + ((i * 53) % 19);
          return (
            <div key={i}>
              <small>{i + 1}.</small>
              <span>{a}</span>
              <span>+ {b}</span>
              <i />
            </div>
          );
        })}
      </div>
    </div>
  ),
  cards: () => (
    <div className="s10-cards">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="s10-vcard">
          <i />
          <b>Rohit Sharma</b>
          <small>Proprietor</small>
          <strong>Sharma Traders</strong>
          <span>+91 98220 41736</span>
          <span>rohit@sharmatraders.in</span>
          <span>Laxmi Road, Pune</span>
        </div>
      ))}
    </div>
  ),
  resume: () => (
    <div className="s10-resume">
      <header>
        <span className="s10-photo" />
        <div>
          <h1>Priya Deshpande</h1>
          <p>Accounts executive · Pune · +91 99700 12458 · priya.d@mail.in</p>
        </div>
      </header>
      {['Profile', 'Experience', 'Education', 'Skills'].map((h, i) => (
        <section key={h}>
          <h2>{h}</h2>
          {i === 1 ? (
            <>
              <p>
                <b>Accounts executive, Kale Logistics</b> · 2022 to now
              </p>
              <Lines n={3} />
              <p>
                <b>Billing assistant, Om Sai Distributors</b> · 2019 to 2022
              </p>
              <Lines n={2} />
            </>
          ) : i === 3 ? (
            <p className="s10-skills">Tally Prime · GST returns · Excel · Hindi · Marathi · English</p>
          ) : (
            <Lines n={i === 0 ? 3 : 2} />
          )}
        </section>
      ))}
    </div>
  ),
  certificate: () => (
    <div className="s10-cert">
      <div>
        <small>Seznik Public School, Pune</small>
        <h1>Certificate of Appreciation</h1>
        <p>is proudly presented to</p>
        <b>Ananya Joshi</b>
        <p>for winning first place in the Inter-school Science Quiz, December 2026.</p>
        <footer>
          <span>Class teacher</span>
          <i />
          <span>Principal</span>
        </footer>
      </div>
    </div>
  ),
  graph: () => <div className="s10-graph" />,
  labels: () => (
    <div className="s10-labels">
      {Array.from({ length: 21 }, (_, i) => (
        <div key={i}>
          <b>{['Mrs. Kavita Rao', 'Mr. Imran Shaikh', 'Dr. Meera Iyer'][i % 3]}</b>
          <span>{['B-14, Sahakar Nagar, Pune 411009', '7, MG Road, Nashik 422001', '21 Baner Road, Pune 411045'][i % 3]}</span>
        </div>
      ))}
    </div>
  ),
  standee: () => (
    <div className="s10-standee">
      <small>Sharma Traders</small>
      <h1>Scan &amp; pay</h1>
      <p>Any UPI app</p>
      <div className="s10-qr" dangerouslySetInnerHTML={{ __html: qrSvg('upi://pay?pa=sharmatraders@okaxis&pn=Sharma%20Traders&cu=INR', 420) }} />
      <b>sharmatraders@okaxis</b>
      <span>Please show the payment screen at the counter</span>
    </div>
  ),
  agreement: () => (
    <div className="s10-agree">
      <div className="s10-stamp">Space for stamp paper</div>
      <h1>RENT AGREEMENT</h1>
      <p>
        This agreement is made at Pune on 1 January 2027 between <b>Mr. Suresh Kulkarni</b>, the Licensor, and <b>Mr. Ankit Verma</b>, the Licensee, for Flat 302, Shanti Apartments, Kothrud, Pune.
      </p>
      <Lines n={5} />
      <h2>1. Period</h2>
      <Lines n={3} />
      <h2>2. Rent and deposit</h2>
      <Lines n={4} />
      <footer>
        <span>Licensor</span>
        <span>Licensee</span>
        <span>Witness</span>
      </footer>
    </div>
  ),
  omr: () => (
    <div className="s10-omr">
      <header>
        <b>OMR answer sheet · Unit test 3</b>
        <span>Roll no. ▢▢▢▢ · Set A</span>
      </header>
      <div className="s10-omr-grid">
        {Array.from({ length: 40 }, (_, i) => (
          <div key={i}>
            <small>{i + 1}</small>
            {['A', 'B', 'C', 'D'].map((o, j) => (
              <span key={o} className={(i * 7 + 3) % 4 === j && i < 12 ? 'on' : ''}>
                {o}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  ),
  photos: () => (
    <div className="s10-photos">
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i}>
          <i />
          <span />
        </div>
      ))}
    </div>
  ),
  notes: () => (
    <div className="s10-notes">
      <h1>Shop opening hours</h1>
      <p>Monday to Saturday, 9:30 am to 8:30 pm. Sunday closed. For orders, call or WhatsApp +91 98220 41736.</p>
      <Lines n={10} />
      <div className="s10-qr s10-qr-sm" dangerouslySetInnerHTML={{ __html: qrSvg('https://wa.me/919822041736', 160) }} />
    </div>
  ),
  poster: () => (
    <div className="s10-poster">
      <small>Sharma Traders</small>
      <b>SALE</b>
      <strong>50% OFF</strong>
      <p>On all LED lights · till 31 December</p>
    </div>
  ),
  wordsearch: () => (
    <div className="s10-ws">
      <header>
        <b>Word search · Fruits</b>
        <span>Find: MANGO · APPLE · GRAPES · PAPAYA · GUAVA · BANANA</span>
      </header>
      <div className="s10-ws-grid">
        {'MANGOXPLKQAPPLEZRTBGRAPESWUYPAPAYAHJGUAVAOIKBANANAMLQWERTYUIOPLKJHGFDSAZXCVBNMQWERTYUIOPASDFG'
          .slice(0, 100)
          .split('')
          .map((c, i) => (
            <span key={i}>{c}</span>
          ))}
      </div>
    </div>
  ),
  colouring: () => (
    <div className="s10-colour">
      <svg viewBox="0 0 400 400" aria-hidden>
        <circle cx="200" cy="170" r="110" fill="none" stroke="#111" strokeWidth="5" />
        <circle cx="160" cy="150" r="14" fill="none" stroke="#111" strokeWidth="5" />
        <circle cx="240" cy="150" r="14" fill="none" stroke="#111" strokeWidth="5" />
        <path d="M150 205 Q200 250 250 205" fill="none" stroke="#111" strokeWidth="5" strokeLinecap="round" />
        <path d="M120 300 L90 380 M280 300 L310 380 M110 90 L70 40 M290 90 L330 40" stroke="#111" strokeWidth="5" strokeLinecap="round" />
        <path d="M60 60 l12 24 26 4 -19 18 5 26 -24 -12 -24 12 5 -26 -19 -18 26 -4z" fill="none" stroke="#111" strokeWidth="4" />
      </svg>
      <p>Colour me in!</p>
    </div>
  ),
  chart: () => (
    <div className="s10-chart">
      <h1>Aarav’s reward chart</h1>
      <table>
        <thead>
          <tr>
            <th />
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <th key={d}>{d}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {['Brush teeth', 'Make bed', 'Homework', 'Read 15 min', 'Water plants', 'Tidy toys'].map((t, r) => (
            <tr key={t}>
              <th>{t}</th>
              {Array.from({ length: 7 }, (_, c) => (
                <td key={c}>{(r + c) % 3 === 0 && c < 3 ? '★' : ''}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ),
  qpaper: () => (
    <div className="s10-qp">
      <header>
        <b>Unit Test 3 · Science</b>
        <span>Class 7 · Time 1 hour · Marks 40</span>
      </header>
      {['Name the process by which plants make food.', 'Draw a labelled diagram of the human heart.', 'Why do we see lightning before thunder?', 'Write two differences between acids and bases.', 'What is a food chain? Give one example.'].map((q, i) => (
        <div key={q}>
          <p>
            <b>Q{i + 1}.</b> {q} <em>({i % 2 ? 5 : 3})</em>
          </p>
          <Lines n={i % 2 ? 4 : 2} />
        </div>
      ))}
    </div>
  ),
};

function Lines({ n }: { n: number }) {
  return (
    <div className="s10-lines">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} style={{ width: i === n - 1 ? '62%' : undefined }} />
      ))}
    </div>
  );
}

/** Tool key (from the studio's tool list) to the kind of page it makes. */
export const TOOL_KIND: Record<string, Kind> = {
  whatsapp: 'notes',
  scan: 'agreement',
  extract: 'notes',
  web: 'notes',
  poster: 'poster',
  collage: 'photos',
  label: 'labels',
  canvas: 'poster',
  text: 'notes',
  bills: 'invoice',
  shop: 'tags',
  office: 'rent',
  card: 'cards',
  rent: 'rent',
  salary: 'salary',
  map: 'graph',
  templates: 'certificate',
  biodata: 'resume',
  resume: 'resume',
  cards: 'certificate',
  id: 'photos',
  'rent-agreement': 'agreement',
  affidavit: 'agreement',
  noc: 'agreement',
  vehicle: 'agreement',
  loan: 'agreement',
  receipt: 'rent',
  leave: 'agreement',
  'all-agreements': 'agreement',
  kids: 'tracing',
  trace: 'tracing',
  maze: 'wordsearch',
  wordsearch: 'wordsearch',
  colour: 'colouring',
  stickers: 'labels',
  party: 'certificate',
  chores: 'chart',
  study: 'maths',
  maths: 'maths',
  paper: 'graph',
  qpaper: 'qpaper',
  omr: 'omr',
  timetable: 'chart',
  flash: 'cards',
  periodic: 'chart',
  cert: 'certificate',
  kcert: 'certificate',
  tattoo: 'colouring',
  document: 'notes',
};

export const CUSTOMER_NAMES = CUSTOMERS.map((c) => c.name);
