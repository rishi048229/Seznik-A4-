/**
 * V6 "Bazaar Bright": illustrations built in HTML/CSS/SVG around the real printer photos:
 * the printer with a page sliding out, the shop counter scene, bills, mini printouts and tiles.
 */
import { Laptop as LaptopIcon, Printer, Smartphone } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo, type ReactNode } from 'react';

import { BILL, BILL_ROWS, inr } from './data';
import { Hi } from './kit';

const VIEW = { once: true, amount: 0.2 } as const;

export const PHOTO = {
  lite: { src: '/printers/a4-lite.webp', alt: 'Seznik A4 Lite thermal printer in charcoal', ar: 2000 / 459, slot: { y: 0.81, x0: 0.145, x1: 0.855 } },
  hd: { src: '/printers/a4-hd.webp', alt: 'Seznik A4 HD thermal printer in white', ar: 2000 / 655, slot: { y: 0.765, x0: 0.117, x1: 0.883 } },
} as const;

/** A printer photo with an A4 page sliding out of its slot. `show` is how much of the page height is visible. */
export function PrinterFeed({
  kind,
  children,
  show = 0.6,
  onLoad,
  delay = 0.4,
  className,
  reserve = true,
}: {
  kind: 'lite' | 'hd';
  children: ReactNode;
  show?: number;
  onLoad?: boolean;
  delay?: number;
  className?: string;
  reserve?: boolean;
}) {
  const p = PHOTO[kind];
  const reduce = useReducedMotion();
  const fw = p.slot.x1 - p.slot.x0;
  const below = fw * show * (297 / 210) - (1 - p.slot.y) / p.ar;
  const anim = onLoad ? { animate: 'out' } : { whileInView: 'out', viewport: VIEW };
  return (
    <div className={`v6-pf${className ? ' ' + className : ''}`} style={reserve ? { marginBottom: `${Math.max(0, below) * 100}%` } : undefined}>
      <img src={p.src} alt={p.alt} width={2000} height={Math.round(2000 / p.ar)} loading="lazy" decoding="async" />
      <motion.div
        className="v6-pf-feed"
        style={{ top: `${p.slot.y * 100}%`, left: `${p.slot.x0 * 100}%`, width: `${fw * 100}%`, aspectRatio: `210 / ${297 * show}` }}
        initial={reduce ? false : 'in'}
        {...anim}>
        <motion.div className="v6-pf-sheet" variants={{ in: { y: '-100%' }, out: { y: '0%' } }} transition={{ duration: 2.6, delay, ease: [0.45, 0, 0.3, 1] }}>
          {children}
        </motion.div>
      </motion.div>
    </div>
  );
}

/** A pseudo UPI QR: finder squares plus a fixed pattern. Decorative only. */
export function Qr({ className }: { className?: string }) {
  const cells = useMemo(() => {
    const out: [number, number][] = [];
    let s = 7;
    for (let y = 0; y < 21; y++)
      for (let x = 0; x < 21; x++) {
        const finder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
        if (finder) continue;
        s = (s * 9301 + 49297) % 233280;
        if (s / 233280 > 0.52) out.push([x, y]);
      }
    return out;
  }, []);
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="7" height="7" fill="currentColor" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" fill="currentColor" />
    </g>
  );
  return (
    <svg className={className ? `v6-qr ${className}` : 'v6-qr'} viewBox="0 0 21 21" shapeRendering="crispEdges" aria-hidden>
      <rect width="21" height="21" fill="#fff" />
      {finder(0, 0)}
      {finder(14, 0)}
      {finder(0, 14)}
      {cells.map(([x, y]) => (
        <rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />
      ))}
    </svg>
  );
}

/** The bill that slides out of the printer in the hero, sized with container units. */
export function FeedBill() {
  return (
    <div className="v6-fb">
      <div className="v6-fb-top">
        <b>SHARMA GENERAL STORE</b>
        <Hi>शर्मा जनरल स्टोर</Hi>
        <small>Indore, Madhya Pradesh · GSTIN 23ABCDE1234F1Z5</small>
      </div>
      <div className="v6-fb-meta">
        <span>TAX INVOICE</span>
        <span>{BILL.no}</span>
      </div>
      <div className="v6-fb-rows">
        {BILL_ROWS.map((r) => (
          <div key={r.name}>
            <span>{r.name}</span>
            <span>
              {r.qty} × {r.rate}
            </span>
            <b>{inr(r.qty * r.rate)}</b>
          </div>
        ))}
      </div>
      <div className="v6-fb-tax">
        <span>CGST {inr(66)}</span>
        <span>SGST {inr(66)}</span>
      </div>
      <div className="v6-fb-total">
        <span>Total</span>
        <b>{inr(BILL.total, true)}</b>
      </div>
      <div className="v6-fb-foot">
        <Qr />
        <span>
          Scan to pay with any UPI app
          <br />
          <i>Rupees Two Thousand Two Hundred Eighty Eight Only</i>
        </span>
      </div>
    </div>
  );
}

/** Hero: the counter at Sharma General Store, with the A4 Lite printing a GST bill. */
export function ShopScene() {
  const reduce = useReducedMotion();
  return (
    <div className="v6-scene">
      <div className="v6-scene-wall" aria-hidden>
        <div className="v6-shelf">
          {['jar is-a', 'jar is-b', 'box is-c', 'jar is-d', 'box is-e', 'jar is-a', 'box is-c', 'jar is-b'].map((c, i) => (
            <span key={i} className={`v6-good ${c}`} />
          ))}
        </div>
        <div className="v6-shelf is-low">
          {['box is-e', 'jar is-d', 'box is-c', 'jar is-a', 'box is-e', 'jar is-b', 'jar is-d'].map((c, i) => (
            <span key={i} className={`v6-good ${c}`} />
          ))}
        </div>
      </div>
      <div className="v6-awning" aria-hidden />
      <motion.div
        className="v6-sign"
        initial={reduce ? false : { rotate: -6, y: -30, opacity: 0 }}
        animate={{ rotate: 0, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 9, delay: 0.3 }}>
        <Hi>शर्मा जनरल स्टोर</Hi>
        <span>Sharma General Store</span>
      </motion.div>
      <div className="v6-counter" aria-hidden />
      <div className="v6-scene-printer">
        <PrinterFeed kind="lite" onLoad show={0.74} delay={1} reserve={false}>
          <FeedBill />
        </PrinterFeed>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ mini printouts for the day story */

export function MiniSheet({ kind }: { kind: 'tags' | 'bill' | 'worksheet' | 'poster' | 'send' }) {
  if (kind === 'tags')
    return (
      <div className="v6-mini is-tags" aria-hidden>
        {[
          ['₹45', 'MRP ₹50'],
          ['₹99', '10% off'],
          ['₹180', 'MRP ₹200'],
          ['₹32', 'MRP ₹35'],
          ['₹249', '2 for ₹450'],
          ['₹60', 'MRP ₹65'],
        ].map(([a, b], i) => (
          <span key={i}>
            <b>{a}</b>
            <small>{b}</small>
            <i />
          </span>
        ))}
      </div>
    );
  if (kind === 'bill')
    return (
      <div className="v6-mini is-bill" aria-hidden>
        <b>TAX INVOICE</b>
        {[70, 55, 62, 48].map((w, i) => (
          <span key={i} className="v6-mini-line">
            <i style={{ width: `${w}%` }} />
            <i />
          </span>
        ))}
        <span className="v6-mini-total">
          <em>Total</em>
          <b>{inr(BILL.total)}</b>
        </span>
        <Qr className="is-mini" />
      </div>
    );
  if (kind === 'worksheet')
    return (
      <div className="v6-mini is-work" aria-hidden>
        <b>Practice · Class 1</b>
        <span className="v6-mini-trace">A A A A</span>
        <span className="v6-mini-trace is-dash">a a a a</span>
        <span className="v6-mini-sum">2 + 3 = ___</span>
        <span className="v6-mini-sum">4 + 1 = ___</span>
      </div>
    );
  if (kind === 'poster')
    return (
      <div className="v6-mini is-poster" aria-hidden>
        <span>
          <b>DIWALI</b>
        </span>
        <span>
          <b>SALE</b>
        </span>
        <span>
          <b>20%</b>
        </span>
        <span>
          <b>OFF</b>
        </span>
      </div>
    );
  return (
    <div className="v6-mini is-send" aria-hidden>
      <div className="v6-send-row">
        <span className="v6-send-dev">
          <LaptopIcon size={18} />
        </span>
        <span className="v6-send-path" />
        <span className="v6-send-dev">
          <Smartphone size={18} />
        </span>
        <span className="v6-send-path" />
        <span className="v6-send-dev is-print">
          <Printer size={18} />
        </span>
      </div>
      <small>3 bills in the queue</small>
      <small>They print when the shop phone connects</small>
    </div>
  );
}

/** Tile art for Kids, Study, Labels and Canvas. */
export function TileArt({ kind }: { kind: 'kids' | 'study' | 'labels' | 'canvas' }) {
  if (kind === 'kids')
    return (
      <svg className="v6-tart" viewBox="0 0 200 130" aria-hidden>
        <rect x="18" y="10" width="164" height="110" rx="10" fill="#fff" />
        <path d="M40 92 L58 36 L76 92 M47 72 H69" fill="none" stroke="#f4b4cc" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M40 92 L58 36 L76 92 M47 72 H69" fill="none" stroke="#d63a7a" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" />
        <circle cx="128" cy="62" r="24" fill="#ffc93c" />
        <circle cx="120" cy="57" r="3" fill="#2b1b0e" />
        <circle cx="136" cy="57" r="3" fill="#2b1b0e" />
        <path d="M118 70 Q128 79 138 70" fill="none" stroke="#2b1b0e" strokeWidth="3" strokeLinecap="round" />
        <path d="M100 100 H160" stroke="#f4b4cc" strokeWidth="3" strokeDasharray="4 5" />
      </svg>
    );
  if (kind === 'study')
    return (
      <svg className="v6-tart" viewBox="0 0 200 130" aria-hidden>
        <rect x="18" y="10" width="164" height="110" rx="10" fill="#fff" />
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M30 ${28 + i * 13} H170`} stroke="#bcd7ef" strokeWidth="1.5" />
        ))}
        <path d="M44 14 V116" stroke="#e66" strokeWidth="1.5" />
        <path d="M58 92 C 80 20, 100 20, 116 60 S 150 100, 166 40" fill="none" stroke="#2c7bbf" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="116" cy="60" r="5" fill="#2c7bbf" />
      </svg>
    );
  if (kind === 'labels')
    return (
      <svg className="v6-tart" viewBox="0 0 200 130" aria-hidden>
        <rect x="18" y="10" width="164" height="110" rx="10" fill="#fff" />
        {[0, 1, 2].map((c) =>
          [0, 1].map((r) => (
            <g key={`${c}${r}`}>
              <rect x={30 + c * 50} y={22 + r * 48} width="42" height="38" rx="6" fill="#fff6e5" stroke="#c88a00" strokeWidth="1.5" />
              <rect x={36 + c * 50} y={29 + r * 48} width="22" height="4" rx="2" fill="#2b1b0e" />
              {Array.from({ length: 9 }, (_, k) => (
                <rect key={k} x={36 + c * 50 + k * 3.4} y={39 + r * 48} width={k % 3 === 0 ? 2 : 1} height="14" fill="#2b1b0e" />
              ))}
            </g>
          )),
        )}
      </svg>
    );
  return (
    <svg className="v6-tart" viewBox="0 0 200 130" aria-hidden>
      <rect x="18" y="10" width="164" height="110" rx="10" fill="#fff" />
      <rect x="40" y="26" width="70" height="52" rx="6" fill="#d7efe3" />
      <circle cx="62" cy="46" r="9" fill="#ffc93c" />
      <path d="M44 74 L66 56 L80 66 L92 54 L108 74 Z" fill="#0f4c3a" />
      <rect x="38" y="24" width="74" height="56" rx="6" fill="none" stroke="#2e8b57" strokeWidth="1.5" strokeDasharray="4 3" />
      {[
        [38, 24],
        [112, 24],
        [38, 80],
        [112, 80],
      ].map(([x, y]) => (
        <rect key={`${x}${y}`} x={x - 3.5} y={y - 3.5} width="7" height="7" fill="#fff" stroke="#2e8b57" strokeWidth="1.5" />
      ))}
      <rect x="122" y="30" width="44" height="8" rx="3" fill="#2b1b0e" />
      <rect x="122" y="44" width="34" height="5" rx="2" fill="#c9b9a6" />
      <rect x="122" y="54" width="40" height="5" rx="2" fill="#c9b9a6" />
      <rect x="40" y="92" width="120" height="14" rx="7" fill="#f2841b" />
    </svg>
  );
}

/** A small phone frame. */
export function Phone({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={`v6-phone${className ? ' ' + className : ''}`}>
      <span className="v6-phone-notch" aria-hidden />
      <div className="v6-phone-screen">{children}</div>
    </div>
  );
}

/** A small laptop frame. */
export function Laptop({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={`v6-laptop${className ? ' ' + className : ''}`}>
      <div className="v6-laptop-screen">{children}</div>
      <span className="v6-laptop-base" aria-hidden />
    </div>
  );
}

/** A short list of saved bills, the same on phone and laptop in the cloud section. */
export function BillList({ compact }: { compact?: boolean }) {
  const rows = [
    ['Ramesh Traders', '₹2,288', 'Paid'],
    ['Gupta Medical', '₹1,140', 'Part-paid'],
    ['Walk-in', '₹365', 'Paid'],
    ['Verma Tailors', '₹4,500', 'Unpaid'],
  ];
  return (
    <div className={`v6-bl${compact ? ' is-compact' : ''}`}>
      <b className="v6-bl-h">Bills</b>
      {rows.map(([n, a, s]) => (
        <div key={n} className="v6-bl-row">
          <span>{n}</span>
          <b>{a}</b>
          <em className={`is-${s.toLowerCase().replace('-', '')}`}>{s}</em>
        </div>
      ))}
    </div>
  );
}
