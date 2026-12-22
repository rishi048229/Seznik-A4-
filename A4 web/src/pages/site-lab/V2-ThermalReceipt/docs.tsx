/**
 * Drawn product mock-ups: tiny A4 pages of each kind (SVG, 210 × 297 like the real sheet) and a full GST bill
 * in HTML. Colours come from CSS classes (doc-ink, doc-soft, doc-line, doc-acc) styled by each variation.
 */
import {
  BILL,
  BILL_SUBTOTAL,
  BILL_TAX,
  BILL_TOTAL,
  rupees,
  type DocKind,
} from "./content";

function Lines({
  x,
  y,
  w,
  n,
  gap = 9,
  ragged = true,
  cls = "doc-line",
}: {
  x: number;
  y: number;
  w: number;
  n: number;
  gap?: number;
  ragged?: boolean;
  cls?: string;
}) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <rect
          key={i}
          className={cls}
          x={x}
          y={y + i * gap}
          width={ragged ? w * (i % 4 === 3 ? 0.62 : i % 3 === 1 ? 0.9 : 1) : w}
          height={3.2}
          rx={1.6}
        />
      ))}
    </>
  );
}

function Qr({ x, y, s }: { x: number; y: number; s: number }) {
  const bits = [
    1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0,
    1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1,
  ];
  const c = s / 6;
  return (
    <g>
      {bits.map((b, i) =>
        b ? (
          <rect
            key={i}
            className="doc-ink"
            x={x + (i % 6) * c}
            y={y + Math.floor(i / 6) * c}
            width={c}
            height={c}
          />
        ) : null,
      )}
    </g>
  );
}

function Body({ kind }: { kind: DocKind }) {
  switch (kind) {
    case "invoice":
      return (
        <>
          <rect
            className="doc-ink"
            x={18}
            y={18}
            width={74}
            height={9}
            rx={2}
          />
          <rect
            className="doc-acc"
            x={150}
            y={18}
            width={42}
            height={9}
            rx={2}
          />
          <Lines x={18} y={36} w={60} n={3} gap={7} />
          <Lines x={132} y={36} w={60} n={3} gap={7} ragged={false} />
          <rect className="doc-soft" x={18} y={68} width={174} height={10} />
          {Array.from({ length: 7 }, (_, i) => (
            <g key={i}>
              <rect
                className="doc-line"
                x={22}
                y={86 + i * 13}
                width={86}
                height={3.2}
                rx={1.6}
              />
              <rect
                className="doc-line"
                x={124}
                y={86 + i * 13}
                width={16}
                height={3.2}
                rx={1.6}
              />
              <rect
                className="doc-line"
                x={164}
                y={86 + i * 13}
                width={24}
                height={3.2}
                rx={1.6}
              />
              <rect
                className="doc-rule"
                x={18}
                y={93 + i * 13}
                width={174}
                height={0.8}
              />
            </g>
          ))}
          <rect
            className="doc-ink"
            x={120}
            y={186}
            width={72}
            height={14}
            rx={2}
          />
          <Lines x={120} y={208} w={72} n={2} gap={7} ragged={false} />
          <Qr x={18} y={190} s={36} />
          <Lines x={18} y={240} w={100} n={3} gap={7} />
          <rect className="doc-rule" x={140} y={262} width={52} height={0.8} />
        </>
      );
    case "resume":
      return (
        <>
          <circle className="doc-soft" cx={40} cy={42} r={20} />
          <rect
            className="doc-ink"
            x={70}
            y={28}
            width={96}
            height={11}
            rx={2}
          />
          <rect
            className="doc-acc"
            x={70}
            y={46}
            width={58}
            height={5}
            rx={2}
          />
          <Lines x={70} y={57} w={110} n={1} />
          {[80, 140, 200].map((y) => (
            <g key={y}>
              <rect
                className="doc-ink"
                x={18}
                y={y}
                width={46}
                height={5}
                rx={2}
              />
              <rect
                className="doc-rule"
                x={18}
                y={y + 9}
                width={174}
                height={0.8}
              />
              <Lines x={18} y={y + 16} w={174} n={4} gap={8} />
            </g>
          ))}
        </>
      );
    case "agreement":
      return (
        <>
          <rect
            className="doc-ink"
            x={62}
            y={22}
            width={86}
            height={9}
            rx={2}
          />
          <Lines x={18} y={44} w={174} n={9} gap={8} />
          <Lines x={18} y={124} w={174} n={9} gap={8} />
          <rect className="doc-rule" x={18} y={250} width={60} height={0.9} />
          <rect className="doc-rule" x={132} y={250} width={60} height={0.9} />
          <rect
            className="doc-line"
            x={24}
            y={256}
            width={46}
            height={3}
            rx={1.5}
          />
          <rect
            className="doc-line"
            x={138}
            y={256}
            width={46}
            height={3}
            rx={1.5}
          />
          <circle className="doc-acc-stroke" cx={104} cy={240} r={14} />
        </>
      );
    case "label":
      return (
        <>
          {Array.from({ length: 8 }, (_, i) => {
            const x = 14 + (i % 2) * 94;
            const y = 14 + Math.floor(i / 2) * 68;
            return (
              <g key={i}>
                <rect
                  className="doc-frame"
                  x={x}
                  y={y}
                  width={88}
                  height={60}
                  rx={6}
                />
                <rect
                  className="doc-ink"
                  x={x + 8}
                  y={y + 10}
                  width={44}
                  height={6}
                  rx={2}
                />
                <Lines x={x + 8} y={y + 24} w={64} n={3} gap={7} />
                <rect
                  className="doc-acc"
                  x={x + 64}
                  y={y + 44}
                  width={16}
                  height={8}
                  rx={2}
                />
              </g>
            );
          })}
        </>
      );
    case "poster":
      return (
        <>
          <path
            className="doc-ink"
            d="M105 40 L127 102 L192 104 L140 142 L158 206 L105 168 L52 206 L70 142 L18 104 L83 102 Z"
          />
          <circle className="doc-acc" cx={105} cy={126} r={18} />
          <path
            className="doc-cut"
            d="M78 8 V289 M140 8 V289 M8 107 H202 M8 196 H202"
          />
          <rect
            className="doc-ink"
            x={40}
            y={232}
            width={130}
            height={14}
            rx={3}
          />
          <Lines x={60} y={256} w={90} n={2} gap={8} ragged={false} />
        </>
      );
    case "worksheet":
      return (
        <>
          <rect
            className="doc-ink"
            x={18}
            y={18}
            width={80}
            height={8}
            rx={2}
          />
          <rect
            className="doc-acc"
            x={160}
            y={16}
            width={32}
            height={12}
            rx={6}
          />
          {Array.from({ length: 5 }, (_, row) => (
            <g key={row}>
              <rect
                className="doc-rule"
                x={18}
                y={52 + row * 46}
                width={174}
                height={0.8}
              />
              <rect
                className="doc-rule-soft"
                x={18}
                y={68 + row * 46}
                width={174}
                height={0.8}
              />
              <rect
                className="doc-rule"
                x={18}
                y={84 + row * 46}
                width={174}
                height={0.8}
              />
              {Array.from({ length: 6 }, (_, k) => (
                <text
                  key={k}
                  className={k === 0 ? "doc-glyph" : "doc-glyph-trace"}
                  x={24 + k * 29}
                  y={82 + row * 46}
                  fontSize={34}
                >
                  {"AaBbCc"[row % 6]}
                </text>
              ))}
            </g>
          ))}
        </>
      );
    case "photos":
      return (
        <>
          {Array.from({ length: 8 }, (_, i) => {
            const x = 22 + (i % 4) * 44;
            const y = 22 + Math.floor(i / 4) * 56;
            return (
              <g key={i}>
                <rect
                  className="doc-soft"
                  x={x}
                  y={y}
                  width={36}
                  height={46}
                  rx={2}
                />
                <circle className="doc-ink" cx={x + 18} cy={y + 18} r={8} />
                <path
                  className="doc-ink"
                  d={`M${x + 4} ${y + 46} Q${x + 18} ${y + 24} ${x + 32} ${y + 46} Z`}
                />
              </g>
            );
          })}
          <rect
            className="doc-frame"
            x={22}
            y={150}
            width={166}
            height={100}
            rx={8}
          />
          <rect
            className="doc-soft"
            x={32}
            y={162}
            width={40}
            height={50}
            rx={3}
          />
          <Lines x={82} y={166} w={96} n={5} gap={9} />
          <rect
            className="doc-acc"
            x={32}
            y={226}
            width={60}
            height={8}
            rx={2}
          />
        </>
      );
    case "biodata":
      return (
        <>
          <rect
            className="doc-frame"
            x={10}
            y={10}
            width={190}
            height={277}
            rx={4}
          />
          <rect
            className="doc-frame"
            x={16}
            y={16}
            width={178}
            height={265}
            rx={2}
          />
          <circle className="doc-acc" cx={105} cy={34} r={6} />
          <rect
            className="doc-ink"
            x={60}
            y={48}
            width={90}
            height={8}
            rx={2}
          />
          <rect
            className="doc-soft"
            x={140}
            y={70}
            width={44}
            height={56}
            rx={3}
          />
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i}>
              <rect
                className="doc-line"
                x={28}
                y={74 + i * 15}
                width={38}
                height={3.2}
                rx={1.6}
              />
              <rect
                className="doc-ink-soft"
                x={74}
                y={74 + i * 15}
                width={i < 4 ? 56 : 100}
                height={3.2}
                rx={1.6}
              />
            </g>
          ))}
        </>
      );
    case "tags":
      return (
        <>
          {Array.from({ length: 6 }, (_, i) => {
            const x = 16 + (i % 2) * 92;
            const y = 18 + Math.floor(i / 2) * 90;
            return (
              <g key={i}>
                <rect
                  className="doc-frame"
                  x={x}
                  y={y}
                  width={86}
                  height={80}
                  rx={8}
                />
                <circle className="doc-frame" cx={x + 14} cy={y + 14} r={4} />
                <rect
                  className="doc-line"
                  x={x + 12}
                  y={y + 30}
                  width={54}
                  height={3.2}
                  rx={1.6}
                />
                <text className="doc-price" x={x + 12} y={y + 64} fontSize={24}>
                  ₹{[99, 149, 45, 250, 80, 30][i]}
                </text>
              </g>
            );
          })}
        </>
      );
    case "design":
      return (
        <>
          <rect className="doc-acc" x={0} y={0} width={210} height={110} />
          <text
            className="doc-display"
            x={105}
            y={70}
            fontSize={34}
            textAnchor="middle"
          >
            SALE
          </text>
          <circle className="doc-ink" cx={60} cy={170} r={34} />
          <rect
            className="doc-soft"
            x={110}
            y={140}
            width={82}
            height={60}
            rx={6}
          />
          <Qr x={20} y={226} s={48} />
          <Lines x={86} y={232} w={106} n={4} gap={9} />
        </>
      );
    case "pdf":
    default:
      return (
        <>
          <rect
            className="doc-ink"
            x={18}
            y={20}
            width={110}
            height={9}
            rx={2}
          />
          <rect
            className="doc-acc"
            x={18}
            y={34}
            width={36}
            height={5}
            rx={2}
          />
          <Lines x={18} y={52} w={174} n={10} gap={8} />
          <rect
            className="doc-soft"
            x={18}
            y={136}
            width={174}
            height={56}
            rx={4}
          />
          <Lines x={18} y={204} w={174} n={8} gap={8} />
        </>
      );
  }
}

/** A small QR-like mark (decorative). */
export function QrMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 36 36"
      aria-hidden
      focusable="false"
    >
      <Qr x={0} y={0} s={36} />
    </svg>
  );
}

export function MiniDoc({
  kind,
  className,
}: {
  kind: DocKind;
  className?: string;
}) {
  return (
    <svg
      className={`doc-mini ${className ?? ""}`}
      viewBox="0 0 210 297"
      aria-hidden
      focusable="false"
    >
      <rect className="doc-paper" x={0} y={0} width={210} height={297} />
      <Body kind={kind} />
    </svg>
  );
}

/** A full GST tax invoice laid out like the app's bill. Sized with container units, so it scales with its box. */
export function BillSheet({ className }: { className?: string }) {
  return (
    <div
      className={`doc-bill ${className ?? ""}`}
      aria-label={`Sample GST bill ${BILL.no}`}
      role="img"
    >
      <div className="doc-bill-in">
        <div className="doc-bill-top">
          <div>
            <b className="doc-bill-shop">{BILL.shop}</b>
            <span>Chandni Chowk, Delhi 110006</span>
            <span>GSTIN {BILL.gstin}</span>
          </div>
          <div className="doc-bill-title">
            <b>Tax invoice</b>
            <span>{BILL.no}</span>
            <span>{BILL.date}</span>
          </div>
        </div>
        <div className="doc-bill-to">
          <small>Bill to</small>
          <b>{BILL.customer}</b>
          <span>Karol Bagh, Delhi</span>
        </div>
        <table className="doc-bill-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>HSN</th>
              <th>Qty</th>
              <th>Rate</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {BILL.items.map((item) => (
              <tr key={item.name}>
                <td>{item.name}</td>
                <td>{item.hsn}</td>
                <td>{item.qty}</td>
                <td>{rupees(item.rate)}</td>
                <td>{rupees(item.qty * item.rate, true)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="doc-bill-foot">
          <div className="doc-bill-qr">
            <svg viewBox="0 0 36 36" aria-hidden>
              <Qr x={0} y={0} s={36} />
            </svg>
            <span>Scan to pay with UPI</span>
          </div>
          <dl className="doc-bill-sums">
            <div>
              <dt>Subtotal</dt>
              <dd>{rupees(BILL_SUBTOTAL, true)}</dd>
            </div>
            <div>
              <dt>CGST 9%</dt>
              <dd>{rupees(BILL_TAX, true)}</dd>
            </div>
            <div>
              <dt>SGST 9%</dt>
              <dd>{rupees(BILL_TAX, true)}</dd>
            </div>
            <div className="doc-bill-total">
              <dt>Total</dt>
              <dd>{rupees(BILL_TOTAL, true)}</dd>
            </div>
          </dl>
        </div>
        <p className="doc-bill-words">
          Rupees one thousand one hundred twenty-one only
        </p>
        <div className="doc-bill-sign">
          <span />
          <small>Authorised signatory</small>
        </div>
      </div>
    </div>
  );
}
