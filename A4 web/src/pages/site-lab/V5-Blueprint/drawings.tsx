/**
 * V5 "Blueprint": the drawn product pieces. An exploded-view of a printer photo with leader-line
 * callouts and a dimension line, the bill that feeds out of the slot, and an annotated GST invoice.
 */
import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

import { Draw, EASE } from './kit';

export type Model = 'a4-lite' | 'a4-hd';

export const PHOTO: Record<Model, { src: string; name: string; family: string; ar: number; slot: { y: number; x0: number; x1: number } }> = {
  'a4-lite': { src: '/printers/a4-lite.webp', name: 'Seznik A4 Lite', family: 'A80 family', ar: 2000 / 459, slot: { y: 0.81, x0: 0.145, x1: 0.855 } },
  'a4-hd': { src: '/printers/a4-hd.webp', name: 'Seznik A4 HD', family: 'TEJ / Y50 family', ar: 2000 / 655, slot: { y: 0.765, x0: 0.117, x1: 0.883 } },
};

export type Callout = {
  n: string;
  title: string;
  sub: string;
  /** Point on the photo, as fractions of the photo box. */
  at: [number, number];
  /** Label anchor in drawing units (0..200 wide, 0..100 tall). */
  label: [number, number];
  side: 'l' | 'r';
  /** Optional elbow points (drawing units) between the photo point and the label. */
  via?: [number, number][];
};

/** Bill rows used by the feed sheet and the invoice. */
const ROWS = [
  { item: 'Basmati rice 5 kg', hsn: '1006', qty: 2, rate: 540, gst: 5 },
  { item: 'Sunflower oil 1 L', hsn: '1512', qty: 3, rate: 160, gst: 5 },
  { item: 'Toor dal 1 kg', hsn: '0713', qty: 2, rate: 148, gst: 0 },
  { item: 'Detergent 2 kg', hsn: '3402', qty: 1, rate: 300, gst: 18 },
];
const inr = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** The top of a GST bill, as it slides out of the printer. Decorative. */
export function FeedBill() {
  return (
    <div className="v5-feedbill">
      <div className="v5-fb-top">
        <b>SHARMA GENERAL STORE</b>
        <span>TAX INVOICE</span>
      </div>
      <div className="v5-fb-meta">
        <span>GSTIN 09ABCDE1234F1Z5</span>
        <span>INV/25-26/104</span>
      </div>
      <div className="v5-fb-rows">
        {ROWS.map((r) => (
          <div key={r.item} className="v5-fb-row">
            <span>{r.item}</span>
            <span>{r.hsn}</span>
            <span>{r.qty}</span>
            <span>{inr(r.qty * r.rate)}</span>
          </div>
        ))}
      </div>
      <div className="v5-fb-total">
        <span>CGST + SGST</span>
        <b>Total ₹2,288.00</b>
      </div>
    </div>
  );
}

/**
 * Exploded view: the printer photo with numbered balloons, leader lines out to labels (wide screens),
 * paper feeding out of the slot and a 216 mm dimension line under the paper. On phones the leader
 * lines hide and the numbered legend below explains each balloon.
 */
export function XView({
  model,
  callouts,
  feed,
  feedDepth = 1.5,
  onLoad = false,
  box = { left: 18, top: 12, width: 64 },
  label,
}: {
  model: Model;
  callouts: Callout[];
  feed?: ReactNode;
  feedDepth?: number;
  /** Animate on mount (hero) instead of on scroll. */
  onLoad?: boolean;
  box?: { left: number; top: number; width: number };
  label?: string;
}) {
  const reduce = useReducedMotion();
  const info = PHOTO[model];
  const slot = info.slot;
  // Printer box in drawing units (200 x 100).
  const bx = box.left * 2;
  const bw = box.width * 2;
  const by = box.top;
  const bh = bw / info.ar;
  const pt = (c: Callout) => [bx + c.at[0] * bw, by + c.at[1] * bh] as const;
  const anim = onLoad ? { animate: 'out' } : { whileInView: 'out', viewport: { once: true, amount: 0.2 } };

  return (
    <figure className="v5-xv" style={{ ['--ar' as string]: info.ar, ['--feed' as string]: feedDepth }} aria-label={label ?? `${info.name}, drawn with callouts`}>
      <div className="v5-xv-stage">
        <svg className="v5-xv-lines" viewBox="0 0 200 100" aria-hidden>
          {callouts.map((c, i) => {
            const [x, y] = pt(c);
            const pts = [[x, y], ...(c.via ?? []), c.label];
            const d = pts.map((p, k) => `${k ? 'L' : 'M'}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' ');
            return <Draw key={c.n} d={d} className="v5-xv-leader" delay={(onLoad ? 0.9 : 0.2) + i * 0.12} duration={0.9} />;
          })}
        </svg>
        {callouts.map((c, i) => (
          <motion.div
            key={c.n}
            className={`v5-xv-label is-${c.side}`}
            style={{ left: `${c.label[0] / 2}%`, top: `${c.label[1]}%` }}
            initial={reduce ? false : { opacity: 0, x: c.side === 'l' ? 10 : -10 }}
            {...(onLoad ? { animate: { opacity: 1, x: 0 } } : { whileInView: { opacity: 1, x: 0 }, viewport: { once: true, amount: 0.2 } })}
            transition={{ duration: 0.6, delay: (onLoad ? 1.4 : 0.7) + i * 0.12, ease: EASE }}>
            <span className="v5-xv-n">{c.n}</span>
            <span className="v5-xv-t">{c.title}</span>
            <span className="v5-xv-s">{c.sub}</span>
          </motion.div>
        ))}
        <div className="v5-xv-box" style={{ left: `${box.left}%`, top: `${box.top}%`, width: `${box.width}%` }}>
          <img className="v5-xv-img" src={info.src} alt={info.name} draggable={false} />
          {feed ? (
            <motion.div
              className="v5-xv-feed"
              style={{ top: `${slot.y * 100}%`, left: `${slot.x0 * 100}%`, width: `${(slot.x1 - slot.x0) * 100}%`, height: `${feedDepth * 100}%` }}
              initial={reduce ? false : 'in'}
              {...anim}>
              <motion.div className="v5-xv-sheet" variants={{ in: { y: '-100%' }, out: { y: '0%' } }} transition={{ duration: 2.6, delay: onLoad ? 0.6 : 0.2, ease: [0.45, 0, 0.3, 1] }}>
                {feed}
              </motion.div>
            </motion.div>
          ) : null}
          <div
            className="v5-xv-dim"
            style={{ top: `calc(${slot.y * 100}% + ${feed ? feedDepth * 100 : 8}% + 6%)`, left: `${slot.x0 * 100}%`, width: `${(slot.x1 - slot.x0) * 100}%` }}
            aria-hidden>
            <span className="v5-xv-dim-line" />
            <span className="v5-xv-dim-text">216 mm · A4 width</span>
          </div>
          {callouts.map((c) => (
            <span key={c.n} className="v5-xv-dot" style={{ left: `${c.at[0] * 100}%`, top: `${c.at[1] * 100}%` }} aria-hidden>
              <b>{c.n}</b>
            </span>
          ))}
        </div>
      </div>
      {callouts.length ? (
      <figcaption>
        <ol className="v5-xv-legend">
          {callouts.map((c) => (
            <li key={c.n}>
              <span className="v5-xv-n">{c.n}</span>
              <span>
                <b>{c.title}</b> {c.sub}
              </span>
            </li>
          ))}
        </ol>
      </figcaption>
      ) : null}
    </figure>
  );
}

/** Front elevation: the photo with a 216 mm dimension line under the paper slot. */
export function Elev({ model, tag }: { model: Model; tag?: string }) {
  const info = PHOTO[model];
  return (
    <div className={`v5-elev-item is-${model}`}>
      {tag ? <span className="v5-elev-tag">{tag}</span> : null}
      <div className="v5-elev-photo" style={{ aspectRatio: String(info.ar) }}>
        <img src={info.src} alt={info.name} draggable={false} />
        <span className="v5-elev-dim" style={{ left: `${info.slot.x0 * 100}%`, right: `${(1 - info.slot.x1) * 100}%` }} aria-hidden>
          <i />
          <b>216 mm</b>
        </span>
      </div>
    </div>
  );
}

/** An A4 GST invoice drawn on paper, with lettered balloons pointing at the parts that matter. */
export function Invoice() {
  const reduce = useReducedMotion();
  const taxable = ROWS.reduce((s, r) => s + r.qty * r.rate, 0);
  const tax = ROWS.reduce((s, r) => s + (r.qty * r.rate * r.gst) / 100, 0);
  const balloon = (letter: string, cls: string, delay: number) => (
    <motion.span
      className={`v5-inv-b ${cls}`}
      initial={reduce ? false : { scale: 0, opacity: 0 }}
      whileInView={{ scale: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ type: 'spring', stiffness: 320, damping: 18, delay }}
      aria-hidden>
      {letter}
    </motion.span>
  );
  return (
    <div className="v5-inv" aria-label="Example GST tax invoice">
      <div className="v5-inv-head">
        <div>
          <b className="v5-inv-shop">Sharma General Store</b>
          <span>14 Station Road, Lucknow · 98765 43210</span>
          <span className="v5-inv-gstin">GSTIN 09ABCDE1234F1Z5 · State 09</span>
        </div>
        <div className="v5-inv-title">
          <b>TAX INVOICE</b>
          <span>INV/25-26/104</span>
          <span>22 Dec 2026</span>
        </div>
        {balloon('A', 'b-a', 0.3)}
        {balloon('B', 'b-b', 0.4)}
      </div>
      <div className="v5-inv-to">
        <span>Bill to</span>
        <b>Gupta Traders</b>
        <span>GSTIN 09PQRSX6789K1Z2 · same state</span>
      </div>
      <table className="v5-inv-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>HSN</th>
            <th>Qty</th>
            <th>GST</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.item}>
              <td>{r.item}</td>
              <td>{r.hsn}</td>
              <td>{r.qty}</td>
              <td>{r.gst}%</td>
              <td>{inr(r.qty * r.rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {balloon('C', 'b-c', 0.5)}
      <table className="v5-inv-hsn">
        <caption>HSN-wise tax summary</caption>
        <thead>
          <tr>
            <th>HSN</th>
            <th>Taxable</th>
            <th>CGST</th>
            <th>SGST</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.filter((r) => r.gst).map((r) => (
            <tr key={r.hsn}>
              <td>
                {r.hsn} · {r.gst}%
              </td>
              <td>{inr(r.qty * r.rate)}</td>
              <td>{inr((r.qty * r.rate * r.gst) / 200)}</td>
              <td>{inr((r.qty * r.rate * r.gst) / 200)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="v5-inv-bank">
        <span>Bank: State Bank of India · A/c 3021 4455 8812 · IFSC SBIN0001234</span>
        <span>Terms: Goods once sold will not be taken back.</span>
      </div>
      <div className="v5-inv-foot">
        <div className="v5-inv-pay">
          <span className="v5-inv-qr" aria-hidden>
            {Array.from({ length: 49 }, (_, k) => (
              <i key={k} style={{ opacity: [1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 0][k % 21] }} />
            ))}
          </span>
          <span>
            <b>Scan to pay</b>
            <br />
            Any UPI app
          </span>
          {balloon('E', 'b-e', 0.7)}
        </div>
        <div className="v5-inv-totals">
          <span>
            Taxable <b>{inr(taxable)}</b>
          </span>
          <span>
            CGST <b>{inr(tax / 2)}</b>
          </span>
          <span>
            SGST <b>{inr(tax / 2)}</b>
          </span>
          <span className="v5-inv-grand">
            Total <b>{inr(taxable + tax)}</b>
          </span>
          {balloon('D', 'b-d', 0.6)}
        </div>
      </div>
      <div className="v5-inv-words">
        Rupees Two Thousand Two Hundred Eighty Eight Only
        <span className="v5-inv-sign">Authorised signatory</span>
        {balloon('F', 'b-f', 0.8)}
      </div>
    </div>
  );
}

/** Line drawings for the kids, study, labels and canvas tiles. They draw themselves in. */
export function TileArt({ kind }: { kind: 'kids' | 'study' | 'labels' | 'canvas' }) {
  if (kind === 'kids')
    return (
      <svg viewBox="0 0 160 110" className="v5-art" aria-hidden>
        <path d="M10 92H150M10 30H150" className="v5-art-guide" />
        <path d="M10 61H150" className="v5-art-guide is-dash" />
        <Draw d="M34 92L56 30L78 92M42 70H70" className="v5-art-trace" duration={1.6} />
        <Draw d="M98 92V30M98 30C122 30 126 61 98 61C128 61 130 92 98 92" className="v5-art-ink" duration={1.8} delay={0.4} />
        <circle cx="34" cy="92" r="4" className="v5-art-start" />
      </svg>
    );
  if (kind === 'study')
    return (
      <svg viewBox="0 0 160 110" className="v5-art" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => (
          <path key={`v${i}`} d={`M${16 + i * 16} 10V100`} className="v5-art-guide" />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <path key={`h${i}`} d={`M10 ${14 + i * 16}H150`} className="v5-art-guide" />
        ))}
        <path d="M16 55H150M80 10V100" className="v5-art-axis" />
        <Draw d="M16 55C28 20 44 20 56 55S84 90 96 55S124 20 136 55" className="v5-art-ink" duration={1.8} />
      </svg>
    );
  if (kind === 'labels')
    return (
      <svg viewBox="0 0 160 110" className="v5-art" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => {
          const x = 14 + (i % 3) * 46;
          const y = 14 + Math.floor(i / 3) * 44;
          return <Draw key={i} d={`M${x + 6} ${y}H${x + 34}Q${x + 40} ${y} ${x + 40} ${y + 6}V${y + 30}Q${x + 40} ${y + 36} ${x + 34} ${y + 36}H${x + 6}Q${x} ${y + 36} ${x} ${y + 30}V${y + 6}Q${x} ${y} ${x + 6} ${y}Z`} className="v5-art-ink" delay={i * 0.12} duration={0.8} />;
        })}
        {Array.from({ length: 12 }, (_, k) => (
          <path key={k} d={`M${22 + k * 2.2} 34V44`} className="v5-art-bar" style={{ strokeWidth: [1, 0.5, 1.4, 0.6][k % 4] }} />
        ))}
      </svg>
    );
  return (
    <svg viewBox="0 0 160 110" className="v5-art" aria-hidden>
      <rect x="34" y="6" width="92" height="98" className="v5-art-guide" />
      <Draw d="M50 26H110" className="v5-art-ink is-thick" duration={0.7} />
      <Draw d="M60 46h40v32H60z" className="v5-art-ink" delay={0.3} duration={1} />
      <path d="M56 42h48v40H56z" className="v5-art-sel" />
      {[
        [56, 42],
        [104, 42],
        [56, 82],
        [104, 82],
      ].map(([x, y]) => (
        <rect key={`${x}${y}`} x={x - 2.5} y={y - 2.5} width="5" height="5" className="v5-art-handle" />
      ))}
      <path d="M80 42V32" className="v5-art-sel" />
      <circle cx="80" cy="30" r="3" className="v5-art-handle" />
      <Draw d="M50 92H90" className="v5-art-ink" delay={0.6} duration={0.5} />
    </svg>
  );
}
