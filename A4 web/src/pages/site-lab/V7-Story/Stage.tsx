/**
 * The V7 story stage: a phone (a shop in Pune), a laptop (an office in Mumbai) and the A4 Lite.
 * Everything here is a pure function of the story time `T`:
 *   T in [-0.8, 0]  chapter 0  a bill is typed on the phone
 *   T in [0.3, 1]   chapter 1  GST totals fill in
 *   T in [1.3, 2]   chapter 2  the bill syncs to the laptop
 *   T in [2.3, 3]   chapter 3  someone in Mumbai presses Send to phone
 *   T in [3.3, 4]   chapter 4  the A4 Lite feeds the page
 *   T in [4.3, 5]   chapter 5  the AI assistant writes a bill from a chat message
 * Static renders (reduced motion, full-page captures) pass T = chapter index, which is that chapter's
 * finished state.
 */
import type { CSSProperties } from 'react';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Local progress of a window that starts at `start` and lasts `len` (story-time units). */
const seg = (T: number, start: number, len: number) => clamp((T - start) / len);
/** Chapter i plays in [i - 0.7, i] and holds until the next one starts. */
const chap = (T: number, i: number) => seg(T, i - 0.7, 0.7);
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const typed = (text: string, t: number) => text.slice(0, Math.round(text.length * clamp(t)));
const inr = (n: number) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inr0 = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });

export const SELLER = { name: 'Gupta General Store', city: 'Pune', gstin: '27ABCPG1234K1Z5' };
const CUSTOMER = 'Ravi Sharma';
const ITEMS = [
  { name: 'Basmati rice 5 kg', qty: 2, rate: 550 },
  { name: 'Toor dal 1 kg', qty: 3, rate: 180 },
  { name: 'Sunflower oil 1 L', qty: 2, rate: 165 },
];
const SUBTOTAL = ITEMS.reduce((s, i) => s + i.qty * i.rate, 0); // 1970
const HALF_GST = SUBTOTAL * 0.025; // 49.25
const TOTAL = SUBTOTAL + 2 * HALF_GST; // 2068.5
const AI_PROMPT = 'Bill Mehta Traders for 10 reams of A4 paper at ₹450 each, 18% GST';
const AI = { customer: 'Mehta Traders', item: 'A4 paper, 1 ream', qty: 10, rate: 450 };
const AI_SUB = AI.qty * AI.rate; // 4500
const AI_TOTAL = AI_SUB * 1.18; // 5310

const CAPTIONS = [
  { v: '3 items', l: 'typed on the phone, offline' },
  { v: inr(TOTAL), l: 'with CGST + SGST at 5%' },
  { v: 'Synced', l: 'phone → Seznik Cloud → laptop' },
  { v: '150 km', l: 'from Mumbai to the shop in Pune' },
  { v: '0 ml ink', l: 'heat prints the page' },
  { v: inr0(AI_TOTAL), l: 'billed from one chat message' },
];

type Pt = [number, number];
const quad = (a: Pt, c: Pt, b: Pt, t: number): Pt => {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
};
/** Phone → cloud → laptop (or back), in stage units (viewBox 0 0 100 105). */
const PHONE_TOP: Pt = [80, 8.5];
const CLOUD: Pt = [65, 3.6];
const LAPTOP_TOP: Pt = [50, 11.5];
function route(t: number, reverse: boolean): Pt {
  const k = reverse ? 1 - t : t;
  return k < 0.5 ? quad(PHONE_TOP, [74, 0.5], CLOUD, k * 2) : quad(CLOUD, [58, 3], LAPTOP_TOP, (k - 0.5) * 2);
}

export function Stage({ T, label }: { T: number; label?: string }) {
  const t0 = chap(T, 0);
  const t1 = chap(T, 1);
  const t2 = chap(T, 2);
  const t3 = chap(T, 3);
  const t4 = chap(T, 4);
  const t5 = chap(T, 5);
  const active = clamp(Math.round(T + 0.15), 0, 5);

  // Chat takes over the phone in chapter 5, after the print job of chapter 4.
  const phoneMode: 'bill' | 'printing' | 'chat' = T > 4.38 ? 'chat' : T > 3.3 ? 'printing' : 'bill';
  const laptopMode: 'studio' | 'ai' = T > 4.38 ? 'ai' : 'studio';

  // Packets: sync up (chapter 2), print job down (chapter 3).
  const syncT = seg(T, 1.3, 0.42);
  const jobT = seg(T, 2.62, 0.3);
  const cities = seg(T, 2.3, 0.25);

  // Paper 1 feeds in chapter 4; in chapter 5 it is taken away and paper 2 feeds after Print is tapped.
  const feed1 = ease(seg(T, 3.4, 0.6));
  const away1 = seg(T, 4.6, 0.12);
  const feed2 = ease(seg(T, 4.73, 0.17));
  const printing = (T > 3.35 && T < 4.1) || (T > 4.72 && T <= 5.2);

  const focus = (name: 'phone' | 'laptop' | 'printer') => {
    const map: Record<number, string[]> = { 0: ['phone'], 1: ['phone'], 2: ['phone', 'laptop'], 3: ['laptop', 'phone'], 4: ['printer', 'phone'], 5: ['phone', 'printer'] };
    return map[active].includes(name) ? 'is-focus' : '';
  };

  return (
    <div className="v7-stage" aria-hidden>
      <div className="v7-stage-inner">
        <div className="v7-stage-grid" />
        <svg className="v7-stage-svg" viewBox="0 0 100 105" preserveAspectRatio="none">
          <path
            d={`M ${PHONE_TOP[0]} ${PHONE_TOP[1]} Q 74 0.5 ${CLOUD[0]} ${CLOUD[1]} Q 58 3 ${LAPTOP_TOP[0]} ${LAPTOP_TOP[1]}`}
            className="v7-route"
            style={{ opacity: T > 1.2 ? 1 : 0 }}
          />
        </svg>

        {/* cloud badge */}
        <div className="v7-cloud" style={{ left: `${CLOUD[0]}%`, top: `${(CLOUD[1] / 105) * 100}%`, opacity: clamp((T - 1.15) * 4), transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * clamp((T - 1.15) * 4)})` }}>
          <CloudIcon />
          <span>Seznik Cloud</span>
        </div>

        {/* packets */}
        {syncT > 0 && syncT < 1 ? <Packet at={route(syncT, false)} tone="up" /> : null}
        {jobT > 0 && jobT < 1 ? <Packet at={route(jobT, true)} tone="down" /> : null}

        {/* city labels */}
        <span className="v7-city v7-city-laptop" style={{ opacity: cities, transform: `translateY(${(1 - cities) * 6}px)` }}>
          <i /> Mumbai · accounts
        </span>
        <span className="v7-city v7-city-phone" style={{ opacity: cities, transform: `translateY(${(1 - cities) * 6}px)` }}>
          <i /> Pune · the shop
        </span>
        <div className="v7-capt" key={active}>
          <b>{CAPTIONS[active].v}</b>
          <span>{CAPTIONS[active].l}</span>
        </div>

        {/* LAPTOP */}
        <div className={`v7-laptop ${focus('laptop')}`}>
          <div className="v7-laptop-screen">
            <div className="v7-browser-bar">
              <i />
              <i />
              <i />
              <span>seznik · {laptopMode === 'ai' ? 'Your AI' : 'Studio · Bills'}</span>
            </div>
            {laptopMode === 'studio' ? <LaptopStudio t2={t2} t3={t3} T={T} /> : <LaptopAi t5={t5} />}
          </div>
          <div className="v7-laptop-base" />
        </div>

        {/* PRINTER */}
        <div className={`v7-printer ${focus('printer')} ${printing ? 'is-printing' : ''}`}>
          <div className="v7-feed">
            <div className="v7-ghost" style={{ opacity: feed1 > 0 ? 0 : 1 }}>
              <span>A4 · 216 mm</span>
            </div>
            <div className="v7-sheet" style={{ clipPath: `inset(0 0 ${(1 - feed1) * 100}% 0)`, transform: `translateY(${(feed1 - 1) * 6 + away1 * 8}%)`, opacity: 1 - away1 }}>
              <PrintedBill />
            </div>
            <div className="v7-sheet" style={{ clipPath: `inset(0 0 ${(1 - feed2) * 100}% 0)`, transform: `translateY(${(feed2 - 1) * 6}%)`, opacity: feed2 > 0 ? 1 : 0 }}>
              <PrintedBill ai />
            </div>
          </div>
          <img src="/printers/a4-lite.webp" alt="" className="v7-printer-img" draggable={false} />
          <span className="v7-printer-led" />
          <span className="v7-printer-tag">A4 Lite</span>
        </div>

        {/* PHONE */}
        <div className={`v7-phone ${focus('phone')}`}>
          <div className="v7-phone-screen">
            <div className="v7-phone-status">
              <span>10:24</span>
              <span className="v7-phone-notch" />
              <span>●●● 86%</span>
            </div>
            {phoneMode === 'bill' ? <PhoneBill t0={t0} t1={t1} t2={t2} /> : null}
            {phoneMode === 'printing' ? <PhonePrinting t4={t4} T={T} /> : null}
            {phoneMode === 'chat' ? <PhoneChat t5={t5} /> : null}
            {/* incoming print job (chapter 3) */}
            <div className="v7-notif" style={{ opacity: phoneMode === 'bill' ? seg(T, 2.86, 0.1) : 0, transform: `translateY(${(1 - seg(T, 2.86, 0.1)) * -14}px)` }}>
              <b>Print job from Mumbai</b>
              <span>INV/25-26/104 · 1 page · tap to print</span>
            </div>
          </div>
        </div>

        {label ? <span className="v7-stage-label">{label}</span> : null}
      </div>
    </div>
  );
}

function Packet({ at, tone }: { at: Pt; tone: 'up' | 'down' }) {
  return (
    <span className={`v7-packet ${tone}`} style={{ left: `${at[0]}%`, top: `${(at[1] / 105) * 100}%` }}>
      <span className="v7-packet-doc" />
    </span>
  );
}

function CloudIcon() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
    </svg>
  );
}

/* ---------------------------------------------------------------- phone screens */

function PhoneBill({ t0, t1, t2 }: { t0: number; t1: number; t2: number }) {
  const cust = seg(t0, 0, 0.22);
  const rows = ITEMS.map((_, i) => seg(t0, 0.22 + i * 0.26, 0.26));
  const totalsIn = (k: number) => seg(t1, k * 0.16, 0.3);
  const count = ease(seg(t1, 0.35, 0.6));
  const saved = t1 >= 1;
  const synced = t2 >= 0.8;
  return (
    <div className="v7-app">
      <div className="v7-app-head">
        <b>New GST bill</b>
        <span>INV/25-26/104</span>
      </div>
      <div className="v7-field">
        <small>Bill to</small>
        <span>
          {typed(CUSTOMER, cust)}
          {cust > 0 && cust < 1 ? <i className="v7-caret" /> : null}
        </span>
      </div>
      <div className="v7-items">
        {ITEMS.map((item, i) => {
          const r = rows[i];
          if (r <= 0) return <div key={item.name} className="v7-item ghost" />;
          return (
            <div key={item.name} className="v7-item">
              <span className="v7-item-name">
                {typed(item.name, r * 1.25)}
                {r > 0 && r < 0.8 ? <i className="v7-caret" /> : null}
              </span>
              <span className="v7-item-qty" style={{ opacity: seg(r, 0.75, 0.25) }}>
                {item.qty} × {inr0(item.rate)} · 5%
              </span>
              <b style={{ opacity: seg(r, 0.85, 0.15) }}>{inr0(item.qty * item.rate)}</b>
            </div>
          );
        })}
      </div>
      <div className="v7-totals" style={{ opacity: t1 > 0 ? 1 : 0.35 }}>
        <div style={{ opacity: totalsIn(0) }}>
          <span>Taxable value</span>
          <b>{inr(SUBTOTAL)}</b>
        </div>
        <div style={{ opacity: totalsIn(1) }}>
          <span>CGST 2.5%</span>
          <b>{inr(HALF_GST)}</b>
        </div>
        <div style={{ opacity: totalsIn(2) }}>
          <span>SGST 2.5%</span>
          <b>{inr(HALF_GST)}</b>
        </div>
        <div className="v7-total-row">
          <span>Total</span>
          <b>{inr(TOTAL * count)}</b>
        </div>
      </div>
      <div className={`v7-app-btn ${saved ? 'done' : ''}`}>{synced ? '✓ Saved · synced' : saved ? '✓ Saved' : 'Save bill'}</div>
    </div>
  );
}

function PhonePrinting({ t4, T }: { t4: number; T: number }) {
  const prog = seg(T, 3.4, 0.6);
  return (
    <div className="v7-app v7-app-print">
      <div className="v7-app-head">
        <b>Print queue</b>
        <span>A4 Lite · connected</span>
      </div>
      <div className="v7-job">
        <div className="v7-job-thumb">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div>
          <b>INV/25-26/104</b>
          <small>From Mumbai · 1 page</small>
          <div className="v7-bar">
            <i style={{ width: `${prog * 100}%` }} />
          </div>
          <small className="v7-job-state">{prog >= 1 ? '✓ Printed' : prog > 0 ? `Printing… ${Math.round(prog * 100)}%` : 'Waiting for printer'}</small>
        </div>
      </div>
      <div className="v7-bt" style={{ opacity: 0.5 + 0.5 * t4 }}>
        <span className="v7-bt-dot" /> Bluetooth · Seznik A4 Lite
      </div>
      <div className="v7-noink">No ink used</div>
    </div>
  );
}

function PhoneChat({ t5 }: { t5: number }) {
  const typing = seg(t5, 0.12, 0.18);
  const sent = t5 > 0.31;
  const thinking = t5 > 0.31 && t5 < 0.4;
  const tool = seg(t5, 0.4, 0.05);
  const card = seg(t5, 0.45, 0.07);
  const pressed = t5 > 0.56 && t5 < 0.62;
  const printingNow = t5 >= 0.62;
  return (
    <div className="v7-app v7-chat">
      <div className="v7-app-head">
        <b>Assistant</b>
        <span className="v7-chat-on">
          <i>C</i> on your Claude key
        </span>
      </div>
      <div className="v7-chat-body">
        {sent ? <div className="v7-bubble me">{AI_PROMPT}</div> : null}
        {thinking ? (
          <div className="v7-bubble ai v7-dots">
            <i />
            <i />
            <i />
          </div>
        ) : null}
        {tool > 0 ? (
          <div className="v7-tool" style={{ opacity: tool }}>
            ✓ Created INV/25-26/105
          </div>
        ) : null}
        {card > 0 ? (
          <div className="v7-billcard" style={{ opacity: card, transform: `translateY(${(1 - card) * 8}px)` }}>
            <div className="v7-billcard-head">
              <b>{AI.customer}</b>
              <span>INV/25-26/105</span>
            </div>
            <div className="v7-billcard-row">
              <span>A4 paper × {AI.qty}</span>
              <span>{inr0(AI_SUB)}</span>
            </div>
            <div className="v7-billcard-row">
              <span>GST 18%</span>
              <span>{inr0(AI_SUB * 0.18)}</span>
            </div>
            <div className="v7-billcard-row total">
              <span>Total</span>
              <b>{inr0(AI_TOTAL)}</b>
            </div>
            <span className={`v7-billcard-btn ${pressed ? 'pressed' : ''} ${printingNow ? 'done' : ''}`}>{printingNow ? '✓ Sent to printer' : 'Print'}</span>
          </div>
        ) : null}
      </div>
      <div className="v7-chat-input">
        <span>
          {sent ? 'Ask for a bill, a label…' : typed(AI_PROMPT, typing)}
          {!sent && typing > 0 ? <i className="v7-caret" /> : null}
        </span>
        <b>↑</b>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- laptop screens */

function LaptopStudio({ t2, t3, T }: { t2: number; t3: number; T: number }) {
  const row = seg(t2, 0.55, 0.25);
  const preview = seg(t2, 0.7, 0.3);
  // cursor path: from lower right to the Send to phone button
  const move = ease(seg(t3, 0.05, 0.4));
  const press = t3 > 0.45 && t3 < 0.56;
  const sent = t3 >= 0.56;
  const cursor: CSSProperties = {
    left: `${88 - move * 16}%`,
    top: `${92 - move * 14}%`,
    opacity: T > 2.25 && T < 4.2 ? 1 : 0,
    transform: press ? 'scale(0.85)' : undefined,
  };
  return (
    <div className="v7-studio">
      <div className="v7-studio-side">
        <b>S</b>
        <i className="on" />
        <i />
        <i />
        <i />
      </div>
      <div className="v7-studio-list">
        <div className="v7-studio-h">Bills</div>
        <div className="v7-studio-row new" style={{ opacity: row, transform: `translateY(${(1 - row) * -10}px)`, maxHeight: row > 0 ? undefined : 0 }}>
          <b>INV/25-26/104</b>
          <span>Ravi Sharma · ₹2,068.50</span>
          <em>{T > 2.4 ? 'Synced' : 'Just now'}</em>
        </div>
        <div className="v7-studio-row">
          <b>INV/25-26/103</b>
          <span>Anita Desai · ₹840.00</span>
        </div>
        <div className="v7-studio-row">
          <b>INV/25-26/102</b>
          <span>Patel Dairy · ₹3,150.00</span>
        </div>
        <div className="v7-studio-row">
          <b>INV/25-26/101</b>
          <span>K. Iyer · ₹415.00</span>
        </div>
      </div>
      <div className="v7-studio-preview">
        <div className="v7-mini-a4" style={{ opacity: 0.25 + preview * 0.75 }}>
          <span className="h" />
          <span />
          <span />
          <span className="s" />
          <span />
          <span className="t" />
        </div>
        <span className={`v7-send ${press ? 'pressed' : ''} ${sent ? 'sent' : ''}`} style={{ opacity: 0.35 + preview * 0.65 }}>
          {sent ? '✓ Sent to phone' : 'Send to phone'}
        </span>
      </div>
      <span className="v7-cursor" style={cursor}>
        <svg viewBox="0 0 16 20" width="100%" height="100%">
          <path d="M1 1 L1 16 L5 12 L8 19 L11 18 L8 11 L14 11 Z" fill="#0d1a13" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      </span>
    </div>
  );
}

function LaptopAi({ t5 }: { t5: number }) {
  const rows = [seg(t5, 0, 0.15), seg(t5, 0.08, 0.15), seg(t5, 0.16, 0.15)];
  return (
    <div className="v7-ai-panel">
      <div className="v7-ai-h">
        <b>Your AI, your key</b>
        <span>Seznik has no AI key of its own</span>
      </div>
      {[
        { m: 'C', n: 'Claude', s: 'Connected · sk-ant-…abcd', on: true },
        { m: 'G', n: 'Gemini', s: 'Add a key', on: false },
        { m: 'O', n: 'ChatGPT', s: 'Add a key', on: false },
      ].map((p, i) => (
        <div key={p.n} className={`v7-ai-row ${p.on ? 'on' : ''}`} style={{ opacity: rows[i] }}>
          <i>{p.m}</i>
          <b>{p.n}</b>
          <span>{p.s}</span>
        </div>
      ))}
      <div className="v7-ai-usage">
        <span>Plus · this month</span>
        <div className="v7-bar">
          <i style={{ width: `${6 + t5 * 1}%` }} />
        </div>
        <span>{12 + (t5 > 0.31 ? 1 : 0)} of 200 messages</span>
      </div>
      <div className="v7-ai-mcp">
        <b>Seznik MCP</b>
        <span>Claude · ChatGPT · Cursor can make and print bills</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- printed page */

function PrintedBill({ ai = false }: { ai?: boolean }) {
  const rows = ai ? [{ name: 'A4 paper, 1 ream', qty: AI.qty, rate: AI.rate }] : ITEMS;
  const sub = ai ? AI_SUB : SUBTOTAL;
  const half = ai ? AI_SUB * 0.09 : HALF_GST;
  const total = ai ? AI_TOTAL : TOTAL;
  return (
    <div className="v7-print">
      <div className="v7-print-head">
        <b>{SELLER.name.toUpperCase()}</b>
        <span>
          {SELLER.city} · GSTIN {SELLER.gstin}
        </span>
      </div>
      <div className="v7-print-title">TAX INVOICE</div>
      <div className="v7-print-meta">
        <span>{ai ? 'INV/25-26/105' : 'INV/25-26/104'}</span>
        <span>Bill to: {ai ? AI.customer : CUSTOMER}</span>
      </div>
      <div className="v7-print-table">
        <div className="th">
          <span>Item</span>
          <span>Qty</span>
          <span>Rate</span>
          <span>Amount</span>
        </div>
        {rows.map((r) => (
          <div key={r.name}>
            <span>{r.name}</span>
            <span>{r.qty}</span>
            <span>{inr0(r.rate)}</span>
            <span>{inr0(r.qty * r.rate)}</span>
          </div>
        ))}
      </div>
      <div className="v7-print-sum">
        <div>
          <span>Taxable</span>
          <span>{inr(sub)}</span>
        </div>
        <div>
          <span>CGST {ai ? '9%' : '2.5%'}</span>
          <span>{inr(half)}</span>
        </div>
        <div>
          <span>SGST {ai ? '9%' : '2.5%'}</span>
          <span>{inr(half)}</span>
        </div>
        <div className="grand">
          <span>Total</span>
          <span>{inr(total)}</span>
        </div>
      </div>
      <div className="v7-print-qr">
        <i />
        <span>Pay by UPI</span>
      </div>
    </div>
  );
}
