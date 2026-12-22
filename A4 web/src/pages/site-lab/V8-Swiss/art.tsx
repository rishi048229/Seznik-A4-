/**
 * V8 drawings: hard-edged mini A4 pages, the GST invoice, the sync diagram, the AI chat and the MCP
 * log, all in HTML/CSS. Black, white and Seznik green only.
 */
import { motion, useReducedMotion } from 'motion/react';

import { AI_PROVIDERS, type DocKind } from './content';
import { SOFT, stagger, VIEW } from './kit';

const L = ({ w = 100, k = '' }: { w?: number; k?: string }) => <i className={`ln ${k}`} style={{ width: `${w}%` }} />;

/** A small A4 page drawn in CSS. */
export function Page({ kind, className }: { kind: DocKind; className?: string }) {
  return (
    <div className={`v8-pg v8-pg-${kind} ${className ?? ''}`} aria-hidden>
      {kind === 'bill' ? (
        <>
          <L w={56} k="h" />
          <L w={34} />
          <span className="rule" />
          {[78, 64, 70, 58].map((w, i) => (
            <span className="row" key={i}>
              <L w={w} />
              <L w={18} />
            </span>
          ))}
          <span className="rule" />
          <span className="tot">
            <b />
          </span>
          <span className="qr" />
        </>
      ) : null}
      {kind === 'resume' ? (
        <>
          <span className="sq" />
          <L w={60} k="h" />
          <L w={40} />
          <span className="rule" />
          {[90, 84, 92, 70, 88, 76, 82].map((w, i) => (
            <L key={i} w={w} k={i === 3 ? 'g' : ''} />
          ))}
        </>
      ) : null}
      {kind === 'agreement' || kind === 'pdf' ? (
        <>
          <L w={64} k="h c" />
          {[96, 92, 98, 90, 94, 88, 96, 60].map((w, i) => (
            <L key={i} w={w} />
          ))}
          {kind === 'agreement' ? (
            <span className="sig">
              <i />
              <i />
            </span>
          ) : (
            <span className="tagpdf">PDF</span>
          )}
        </>
      ) : null}
      {kind === 'label' ? (
        <span className="grid g2">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className="cell">
              <L w={70} k="h" />
              <span className="bars" />
            </span>
          ))}
        </span>
      ) : null}
      {kind === 'poster' ? (
        <span className="poster">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className={i === 4 ? 'g' : undefined} />
          ))}
          <b>SALE</b>
        </span>
      ) : null}
      {kind === 'worksheet' ? (
        <>
          <L w={50} k="h" />
          <span className="abc">Aa Bb Cc</span>
          <span className="dash" />
          <span className="dash" />
          <span className="sums">
            {['3+4=', '5+2=', '6+1=', '2+7=', '8−3=', '9−4='].map((s) => (
              <span key={s}>{s}</span>
            ))}
          </span>
        </>
      ) : null}
      {kind === 'photo' ? (
        <span className="grid g3">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className="ph" />
          ))}
        </span>
      ) : null}
      {kind === 'biodata' ? (
        <>
          <span className="orn" />
          <L w={52} k="h c" />
          <span className="sq c" />
          {[80, 74, 86, 70, 78, 66].map((w, i) => (
            <span className="row" key={i}>
              <L w={30} />
              <L w={w - 34} />
            </span>
          ))}
        </>
      ) : null}
      {kind === 'tag' ? (
        <span className="grid g2">
          {['₹49', '₹120', '₹35', '₹299', '₹80', '₹15'].map((p) => (
            <span key={p} className="price">
              <small>MRP</small>
              {p}
            </span>
          ))}
        </span>
      ) : null}
      {kind === 'design' ? (
        <span className="design">
          <b>
            Grand
            <br />
            opening
          </b>
          <span className="circ" />
          <span className="blk" />
          <span className="qr" />
        </span>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- invoice */

const ITEMS = [
  { name: 'Basmati rice 5 kg', hsn: '1006', qty: 2, rate: 550 },
  { name: 'Toor dal 1 kg', hsn: '0713', qty: 3, rate: 180 },
  { name: 'Sunflower oil 1 L', hsn: '1512', qty: 2, rate: 165 },
];
const inr = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function Invoice() {
  const reduce = useReducedMotion();
  const sub = ITEMS.reduce((s, it) => s + it.qty * it.rate, 0);
  const half = sub * 0.025;
  const row = { hidden: { opacity: 0, x: -24 }, show: { opacity: 1, x: 0, transition: { duration: 0.6, ease: SOFT } } };
  return (
    <motion.div className="v8-inv" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.12, 0.2)}>
      <motion.header variants={row}>
        <div>
          <b>Gupta General Store</b>
          <span>Pune, Maharashtra · GSTIN 27ABCPG1234K1Z5</span>
        </div>
        <span className="v8-inv-type">Tax invoice</span>
      </motion.header>
      <motion.div className="v8-inv-meta" variants={row}>
        <span>
          <small>Bill to</small>Ravi Sharma
        </span>
        <span>
          <small>No.</small>INV/25-26/104
        </span>
        <span>
          <small>Status</small>
          <em>Paid</em>
        </span>
      </motion.div>
      <div className="v8-inv-table" role="table" aria-label="Bill items">
        <div className="th" role="row">
          <span role="columnheader">Item</span>
          <span role="columnheader">HSN</span>
          <span role="columnheader">Qty</span>
          <span role="columnheader">Amount</span>
        </div>
        {ITEMS.map((it) => (
          <motion.div className="tr" role="row" key={it.name} variants={row}>
            <span role="cell">{it.name}</span>
            <span role="cell">{it.hsn}</span>
            <span role="cell">
              {it.qty} × {it.rate}
            </span>
            <span role="cell">{inr(it.qty * it.rate)}</span>
          </motion.div>
        ))}
      </div>
      <motion.div className="v8-inv-sums" variants={row}>
        <span>
          Subtotal <b>{inr(sub)}</b>
        </span>
        <span>
          CGST 2.5% <b>{inr(half)}</b>
        </span>
        <span>
          SGST 2.5% <b>{inr(half)}</b>
        </span>
      </motion.div>
      <motion.div className="v8-inv-total" variants={row}>
        <span className="qr" aria-hidden />
        <span>
          <small>Total · pay by UPI</small>₹{inr(sub + half * 2)}
        </span>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------- sync map */

export function SyncMap() {
  const docs = [
    { t: 'INV/25-26/104', s: '₹2,068.50' },
    { t: 'Rent agreement', s: 'Draft' },
    { t: 'Shop price tags', s: '12 tags' },
  ];
  return (
    <div className="v8-sync" aria-hidden>
      <div className="v8-sync-dev">
        <span className="cap">Phone · Seznik A4 app</span>
        <ul>
          {docs.map((d) => (
            <li key={d.t}>
              <b>{d.t}</b>
              <span>{d.s}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="v8-sync-wire">
        <i />
        <i />
        <i />
      </div>
      <div className="v8-sync-hub">
        <span className="cap">Your Seznik account</span>
        <b>Cloud</b>
        <span>Synced · just now</span>
      </div>
      <div className="v8-sync-wire rev">
        <i />
        <i />
        <i />
      </div>
      <div className="v8-sync-dev web">
        <span className="cap">Website · Studio</span>
        <ul>
          {docs.map((d) => (
            <li key={d.t}>
              <b>{d.t}</b>
              <span>{d.s}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- AI chat */

export function Chat() {
  const reduce = useReducedMotion();
  const item = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: SOFT } } };
  return (
    <motion.div className="v8-chat" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.35, 0.2)}>
      <div className="v8-chat-top">
        <b>Seznik Assistant</b>
        <span className="v8-chat-prov">
          {AI_PROVIDERS.map((p, i) => (
            <i key={p.id} className={i === 0 ? 'on' : undefined} title={p.name}>
              {p.mark}
            </i>
          ))}
        </span>
      </div>
      <motion.p className="v8-chat-me" variants={item}>
        Make a bill for Patel Dairy: 40 litres of milk at ₹56, no GST.
      </motion.p>
      <motion.span className="v8-chat-tool" variants={item}>
        create_bill → INV/25-26/106
      </motion.span>
      <motion.div className="v8-chat-bill" variants={item}>
        <div>
          <b>Patel Dairy</b>
          <span>INV/25-26/106</span>
        </div>
        <div>
          <span>Milk × 40 L @ ₹56</span>
          <span>₹2,240</span>
        </div>
        <div className="tot">
          <span>Total</span>
          <b>₹2,240</b>
        </div>
        <span className="print">Print</span>
      </motion.div>
      <motion.span className="v8-chat-use" variants={item}>
        Running on your Claude key · 13 of 200 messages this month
      </motion.span>
    </motion.div>
  );
}

export const MCP_TOOLS = ['create_bill', 'update_bill', 'print_document', 'get_print_job', 'printer_status', 'search_documents', 'get_document', 'list_customers'];

export function McpLog() {
  const reduce = useReducedMotion();
  const line = { hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: SOFT } } };
  return (
    <motion.div className="v8-mcp" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.3, 0.2)}>
      <div className="v8-mcp-top">
        <span>Your AI app</span>
        <span>Seznik MCP · connected</span>
      </div>
      <motion.p className="you" variants={line}>
        Make a bill for Mehta Traders, 10 reams of A4 at ₹450, 18% GST, and print it.
      </motion.p>
      <motion.p className="call" variants={line}>
        <b>seznik.create_bill</b> → INV/25-26/105
      </motion.p>
      <motion.p className="call" variants={line}>
        <b>seznik.print_document</b> → sent to your phone
      </motion.p>
      <motion.p className="done" variants={line}>
        Done. ₹5,310 with GST, printing on your A4 Lite.
      </motion.p>
    </motion.div>
  );
}

/* ------------------------------------------------------------- dot square */

/** 8 × 8 heaters in one square millimetre; the hot ones spell an A. */
export function Dots() {
  const reduce = useReducedMotion();
  const art = ['...##...', '..#..#..', '.#....#.', '.#....#.', '.######.', '.#....#.', '.#....#.', '........'];
  return (
    <figure className="v8-dots">
      <div className="v8-dots-grid" role="img" aria-label="8 by 8 heated dots forming the letter A">
        {art.flatMap((row, r) =>
          row.split('').map((c, col) => (
            <motion.span
              key={`${r}-${col}`}
              className={c === '#' ? 'on' : undefined}
              initial={reduce ? false : { scale: 0 }}
              whileInView={{ scale: 1 }}
              viewport={VIEW}
              transition={{ delay: r * 0.05 + col * 0.02, duration: 0.4, ease: SOFT }}
            />
          )),
        )}
      </div>
      <figcaption>
        <b>8 × 8</b> heaters in one square millimetre. Over 1,600 across the page.
      </figcaption>
    </figure>
  );
}
