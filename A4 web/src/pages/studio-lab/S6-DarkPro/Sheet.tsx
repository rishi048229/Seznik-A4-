import type { JSX } from 'react';

import type { SheetKind } from './data';

/**
 * A small but faithful drawing of a printed A4 sheet. Everything inside is sized in `cqw`
 * (the sheet is a size container), so one drawing works from a 60 px thumbnail to a 260 px card.
 */
const L = ({ w, h, dark }: { w: number; h?: number; dark?: boolean }) => (
  <i className={`ms-l${dark ? ' dk' : ''}`} style={{ width: `${w}%`, height: h ? `${h}cqw` : undefined }} />
);

function Invoice() {
  return (
    <>
      <div className="ms-row ms-between">
        <div className="ms-col">
          <b className="ms-biz">Kulkarni Stationers</b>
          <L w={70} />
          <L w={52} />
        </div>
        <span className="ms-chip">TAX INVOICE</span>
      </div>
      <div className="ms-box ms-row">
        <div className="ms-col ms-grow">
          <small>Bill to</small>
          <b className="ms-t">Deshpande Book Depot</b>
          <L w={80} />
          <L w={56} />
        </div>
        <div className="ms-col ms-grow">
          <small>KS/25-26/087</small>
          <L w={60} />
          <L w={44} />
        </div>
      </div>
      <div className="ms-table">
        <div className="ms-tr ms-th">
          <i />
          <i />
          <i />
          <i />
        </div>
        {[78, 64, 52, 70].map((w, i) => (
          <div className="ms-tr" key={i}>
            <L w={w} />
            <L w={40} />
            <L w={56} />
            <L w={64} />
          </div>
        ))}
      </div>
      <div className="ms-row ms-between ms-end">
        <span className="ms-qr" />
        <div className="ms-col ms-sum">
          <L w={100} />
          <L w={100} />
          <L w={100} />
          <span className="ms-total">₹16,563</span>
        </div>
      </div>
      <div className="ms-foot">
        <L w={46} />
        <span className="ms-sig">Authorised signatory</span>
      </div>
    </>
  );
}

function Receipt() {
  return (
    <>
      {['April', 'May', 'June'].map((m) => (
        <div className="ms-rcpt" key={m}>
          <div className="ms-row ms-between">
            <b className="ms-t">RENT RECEIPT</b>
            <small>{m} 2025</small>
          </div>
          <L w={92} />
          <L w={84} />
          <div className="ms-row ms-between ms-end">
            <span className="ms-amt">₹18,000</span>
            <span className="ms-stamp">Revenue stamp</span>
          </div>
        </div>
      ))}
    </>
  );
}

function Worksheet() {
  const rows = ['A a', 'B b', 'C c', 'D d', 'E e', 'F f'];
  return (
    <>
      <div className="ms-row ms-between">
        <b className="ms-t">Trace the letters</b>
        <small>Name: Ishaan</small>
      </div>
      {rows.map((r, i) => (
        <div className="ms-trace" key={r}>
          <b>{r}</b>
          <span>{`${r}  ${r}  ${r}`}</span>
          {i === 0 ? <em className="ms-star">★</em> : null}
        </div>
      ))}
    </>
  );
}

function Resume() {
  return (
    <>
      <b className="ms-name">Aditi Kulkarni</b>
      <small>Office manager · Pune · aditi.k@mail.in</small>
      <i className="ms-rule" />
      <div className="ms-row ms-gap">
        <div className="ms-col" style={{ width: '34%' }}>
          <small className="ms-h">SKILLS</small>
          <L w={90} />
          <L w={70} />
          <L w={80} />
          <small className="ms-h">EDUCATION</small>
          <L w={92} />
          <L w={66} />
        </div>
        <div className="ms-col ms-grow">
          <small className="ms-h">EXPERIENCE</small>
          <L w={60} dark />
          <L w={96} />
          <L w={88} />
          <L w={92} />
          <L w={55} dark />
          <L w={94} />
          <L w={80} />
          <L w={86} />
        </div>
      </div>
    </>
  );
}

function PriceTags() {
  const tags = ['₹99', '₹249', '₹45', '₹180', '₹60', '₹399', '₹120', '₹75', '₹520'];
  return (
    <div className="ms-tags">
      {tags.map((t, i) => (
        <div className="ms-tagc" key={i}>
          <small>{i % 3 === 0 ? 'DIWALI OFFER' : 'BEST PRICE'}</small>
          <b>{t}</b>
          <s>MRP ₹{Math.round(Number(t.slice(1)) * 1.25)}</s>
          <span className="ms-bar" />
        </div>
      ))}
    </div>
  );
}

function Certificate() {
  return (
    <div className="ms-cert">
      <small className="ms-h">KULKARNI STATIONERS · PUNE</small>
      <b className="ms-serif">Certificate</b>
      <small>of appreciation</small>
      <span className="ms-script">Sunil Pawar</span>
      <L w={80} />
      <L w={64} />
      <div className="ms-row ms-between" style={{ width: '100%', marginTop: 'auto' }}>
        <span className="ms-sig">Date</span>
        <span className="ms-seal">★</span>
        <span className="ms-sig">Proprietor</span>
      </div>
    </div>
  );
}

function Maths() {
  const sums = ['24 + 13', '45 + 32', '17 + 26', '58 + 21', '36 + 47', '63 + 18', '29 + 44', '72 + 15', '38 + 39', '51 + 27', '16 + 68', '44 + 45'];
  return (
    <>
      <div className="ms-row ms-between">
        <b className="ms-t">Addition · Set 4</b>
        <small>Class 3</small>
      </div>
      <div className="ms-sums">
        {sums.map((s) => (
          <span key={s}>
            {s} = <i />
          </span>
        ))}
      </div>
    </>
  );
}

function Upi() {
  return (
    <div className="ms-upi">
      <b className="ms-biz">Kulkarni Stationers</b>
      <small>Scan &amp; pay with any UPI app</small>
      <span className="ms-qr big" />
      <small className="ms-mono">kulkarnistationers@okhdfc</small>
      <span className="ms-chip">NO CASH? NO PROBLEM</span>
    </div>
  );
}

function Labels() {
  return (
    <div className="ms-labels">
      {Array.from({ length: 21 }, (_, i) => (
        <span key={i}>
          <L w={70} />
          <L w={46} />
        </span>
      ))}
    </div>
  );
}

function Biodata() {
  return (
    <>
      <small className="ms-center">|| श्री गणेशाय नमः ||</small>
      <b className="ms-serif ms-center">Biodata</b>
      <div className="ms-row ms-gap">
        <div className="ms-col ms-grow">
          {[70, 58, 82, 64, 76, 50, 68, 72].map((w, i) => (
            <L key={i} w={w} />
          ))}
        </div>
        <span className="ms-photo" />
      </div>
    </>
  );
}

function Graph() {
  return <div className="ms-graph" />;
}

function Salary() {
  return (
    <>
      <b className="ms-t">Salary slip · November 2025</b>
      <div className="ms-table">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div className={`ms-tr${i === 0 ? ' ms-th' : ''}`} key={i}>
            {i === 0 ? (
              <>
                <i />
                <i />
              </>
            ) : (
              <>
                <L w={70} />
                <L w={40} />
              </>
            )}
          </div>
        ))}
      </div>
      <span className="ms-total">Net pay ₹24,600</span>
    </>
  );
}

const DRAW: Record<SheetKind, () => JSX.Element> = {
  invoice: Invoice,
  receipt: Receipt,
  worksheet: Worksheet,
  resume: Resume,
  pricetags: PriceTags,
  certificate: Certificate,
  labels: Labels,
  maths: Maths,
  biodata: Biodata,
  upi: Upi,
  salary: Salary,
  graph: Graph,
};

/** `size` (px) draws a crisp thumbnail: the sheet is laid out at 200 px and scaled down, so tiny text never hits the browser's minimum font size. */
export function MiniSheet({ kind, className = '', size }: { kind: SheetKind; className?: string; size?: number }) {
  const Draw = DRAW[kind];
  const sheet = (
    <div className={`s6-ms ms-k-${kind} ${size ? '' : className}`} aria-hidden="true" style={size ? { width: 200, transform: `scale(${size / 200})`, transformOrigin: '0 0' } : undefined}>
      <div className="ms-in">
        <Draw />
      </div>
    </div>
  );
  if (!size) return sheet;
  return (
    <span className={`s6-thumb ${className}`} style={{ width: size, height: Math.round((size * 297) / 210) }} aria-hidden="true">
      {sheet}
    </span>
  );
}
