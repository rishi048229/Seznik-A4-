import { ArrowDownRight, ArrowRight, ArrowUpRight, Bell, Briefcase, Cloud, Download, FileSpreadsheet, FileText, Laugh, MessageSquareText, Printer, QrCode, Receipt, School, Send, Sparkles, Store, Tags, User } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';

import { formatDate } from '@/lib/bills/gst';

import type { StudioPage } from '../types';
import { BILLS, BILL_STATUS, DAYS, DAYS_IN_MONTH, DUE, ESTIMATES, GST, LAST_TUESDAY, MONTH_BILLS, MONTH_TOTAL, NOV_SAME_PERIOD, TODAY, TOP_CUSTOMERS, TYPE_LABEL, WEEKS, billTotal } from './data';
import { EASE, Num, PrinterPanel, Sparkline, Status, inr, short, useWidth, type Tone } from './parts';

const pct = (a: number, b: number) => ((a - b) / b) * 100;

function Card({ title, sub, right, children, className = '', i = 0 }: { title: string; sub?: string; right?: ReactNode; children: ReactNode; className?: string; i?: number }) {
  return (
    <motion.section className={`s4-card ${className}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.04 * i, ease: EASE }}>
      <header className="s4-card-h">
        <div className="s4-grow">
          <h2>{title}</h2>
          {sub ? <p>{sub}</p> : null}
        </div>
        {right}
      </header>
      {children}
    </motion.section>
  );
}

function Delta({ v, label }: { v: number; label: string }) {
  const up = v >= 0;
  return (
    <span className={`s4-delta ${up ? 'is-up' : 'is-down'}`}>
      {up ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
      {Math.abs(v).toFixed(1)}% <span>{label}</span>
    </span>
  );
}

export function HomeScreen({ onNavigate }: { onNavigate: (p: StudioPage) => void }) {
  const toCollect = DUE.reduce((a, d) => a + d.amount, 0);
  const overdue = DUE.filter((d) => d.days > 15).length;
  const net = GST.total - GST.itc;

  return (
    <div className="s4-dash">
      {/* KPIs */}
      <div className="s4-kpis">
        <motion.div className="s4-kpi is-main" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
          <span className="s4-kpi-l">Today’s sales</span>
          <b className="s4-kpi-v">
            <Num value={TODAY.value} format={(v) => inr(Math.round(v))} />
          </b>
          <span className="s4-kpi-foot">
            <Delta v={pct(TODAY.value, LAST_TUESDAY.value)} label="vs last Tue" />
            <span className="s4-muted">{TODAY.bills} bills</span>
          </span>
          <Sparkline id="today" data={[4200, 9800, 14100, 18600, 22900, 27300, 31900, 35200, 38420]} w={112} h={40} color="#ffffff" />
        </motion.div>
        <motion.div className="s4-kpi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05, ease: EASE }}>
          <span className="s4-kpi-l">December so far</span>
          <b className="s4-kpi-v">
            <Num value={MONTH_TOTAL} format={(v) => inr(Math.round(v))} />
          </b>
          <span className="s4-kpi-foot">
            <Delta v={pct(MONTH_TOTAL, NOV_SAME_PERIOD)} label="vs Nov 1–22" />
            <span className="s4-muted">{MONTH_BILLS} bills</span>
          </span>
          <Sparkline id="month" data={WEEKS} w={112} h={40} />
        </motion.div>
        <motion.div className="s4-kpi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1, ease: EASE }}>
          <span className="s4-kpi-l">GST payable · Dec</span>
          <b className="s4-kpi-v">
            <Num value={net} format={(v) => inr(Math.round(v))} />
          </b>
          <span className="s4-kpi-foot">
            <span className="s4-muted">After ₹61,840 input credit</span>
          </span>
          <span className="s4-kpi-chip">GSTR-3B · 20 Jan</span>
        </motion.div>
        <motion.div className="s4-kpi" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15, ease: EASE }}>
          <span className="s4-kpi-l">To collect</span>
          <b className="s4-kpi-v">
            <Num value={toCollect} format={(v) => inr(Math.round(v))} />
          </b>
          <span className="s4-kpi-foot">
            <span className="s4-muted">{DUE.length} bills ·</span>
            <span className="s4-overdue">{overdue} over 15 days</span>
          </span>
          <span className="s4-kpi-chip is-warn">Oldest 32 days</span>
        </motion.div>
      </div>

      <div className="s4-grid">
        <Card i={1} className="s4-span8" title="Sales" sub={`December 2026 · ${inr(MONTH_TOTAL)} in ${DAYS.length} days`} right={null}>
          <SalesChart />
        </Card>

        <Card
          i={2}
          className="s4-span4"
          title="GST summary"
          sub="Output tax on December bills"
          right={
            <button type="button" className="s4-ibtn" aria-label="Download GSTR-1 summary">
              <Download size={16} />
            </button>
          }>
          <GstBlock />
        </Card>

        <Card
          i={3}
          className="s4-span8"
          title="Recent bills"
          sub="Synced from this browser and your phone"
          right={
            <button type="button" className="s4-link" onClick={() => onNavigate('bills')}>
              All bills <ArrowRight size={15} />
            </button>
          }>
          <RecentBills onOpen={() => onNavigate('bills')} />
        </Card>

        <div className="s4-span4 s4-stack">
          <Card i={4} title="Printer" right={<span className="s4-muted s4-small">Web Bluetooth</span>}>
            <PrinterPanel />
          </Card>
          <Card i={5} title="Quick print">
            <div className="s4-quick">
              {(
                [
                  ['New bill', Receipt, 'bills'],
                  ['Estimate', FileText, 'bills'],
                  ['Price tags', Tags, 'create'],
                  ['UPI standee', QrCode, 'create'],
                  ['Shop signs', Store, 'create'],
                  ['Print a file', Printer, 'create'],
                ] as const
              ).map(([l, Icon, to], i) => (
                <motion.button key={l} type="button" className={`s4-q${i === 0 ? ' is-pri' : ''}`} whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} onClick={() => onNavigate(to)}>
                  <Icon size={18} />
                  <span>{l}</span>
                </motion.button>
              ))}
            </div>
          </Card>
        </div>

        <Card i={6} className="s4-span4" title="Money in" sub="Unpaid bills and open estimates" right={null}>
          <MoneyIn />
        </Card>

        <Card i={7} className="s4-span4" title="Top parties" sub="December · by billed value">
          <TopParties />
        </Card>

        <Card i={8} className="s4-span4 s4-askcard" title="Ask your books" sub="Seznik Assistant · on your Claude key" right={<Sparkles size={18} className="s4-spark-ic" />}>
          <div className="s4-chat">
            <p className="s4-q-bubble">How much GST do I pay this month?</p>
            <p className="s4-a-bubble">
              Output tax is <b>{inr(GST.total)}</b> on {MONTH_BILLS} bills. With <b>{inr(GST.itc)}</b> input credit, you pay about <b>{inr(net)}</b> by 20 Jan.
            </p>
          </div>
          <label className="s4-askbox">
            <MessageSquareText size={16} />
            <input placeholder="Ask: who owes me the most?" />
            <button type="button" aria-label="Send">
              <Send size={14} />
            </button>
          </label>
          <div className="s4-sugs">
            {['Bill Gupta Electricals for 20 LED bulbs', 'Remind everyone over 15 days', 'Sales this week vs last'].map((s) => (
              <button key={s} type="button">
                {s}
              </button>
            ))}
          </div>
        </Card>

        <section className="s4-span12 s4-more">
          <div className="s4-more-h">
            <h2>More from your A4</h2>
            <span className="s4-muted">Office, home and school, on the same printer</span>
          </div>
          <div className="s4-more-row">
            {(
              [
                ['Office forms', 'Rent receipts, salary slips, cards', Briefcase, '3 this month'],
                ['Personal', 'Resume, biodata, ID photos', User, '2 this month'],
                ['Kids', 'Tracing, mazes, colouring', Laugh, '11 sheets this week'],
                ['Study', 'Maths, OMR, graph paper', School, '146 sheets'],
              ] as const
            ).map(([t, d, Icon, m]) => (
              <button key={t} type="button" className="s4-more-i" onClick={() => onNavigate('create')}>
                <span className="s4-more-ic">
                  <Icon size={18} />
                </span>
                <span className="s4-grow">
                  <b>{t}</b>
                  <small>{d}</small>
                </span>
                <em>{m}</em>
              </button>
            ))}
            <button type="button" className="s4-more-i is-plan" onClick={() => onNavigate('me')}>
              <span className="s4-more-ic">
                <Cloud size={18} />
              </span>
              <span className="s4-grow">
                <b>Plus · 3.1 of 10 GB</b>
                <span className="s4-bar">
                  <motion.i initial={{ width: 0 }} animate={{ width: '31%' }} transition={{ duration: 0.9, ease: EASE }} />
                </span>
              </span>
              <em>Renews 14 Jan</em>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ sales chart */

type BarItem = { key: string; label: string; value: number; sub: string; axis?: string; future?: boolean; now?: boolean; dim?: boolean };

function SalesChart() {
  const [mode, setMode] = useState<'daily' | 'weekly'>('daily');
  const items: BarItem[] =
    mode === 'daily'
      ? Array.from({ length: DAYS_IN_MONTH }, (_, i) => {
          const d = DAYS[i];
          if (!d) return { key: `f${i}`, label: `${i + 1} Dec`, value: 0, sub: '', future: true, axis: [24, 30].includes(i) ? String(i + 1) : undefined };
          return {
            key: `d${i}`,
            label: d.label,
            value: d.value,
            sub: `${d.bills} bills${d.sunday ? ' · Sunday, half day' : ''}`,
            axis: i === 0 || (i + 1) % 5 === 0 ? String(i + 1) : undefined,
            now: i === DAYS.length - 1,
            dim: d.sunday,
          };
        })
      : WEEKS.map((v, i) => ({
          key: `w${i}`,
          label: i === WEEKS.length - 1 ? 'This week (so far)' : `Week of ${['20 Oct', '27 Oct', '3 Nov', '10 Nov', '17 Nov', '24 Nov', '1 Dec', '8 Dec', '15 Dec', '22 Dec'][i]}`,
          value: v,
          sub: `${Math.round(v / 2700)} bills`,
          axis: ['20 Oct', '27', '3 Nov', '10', '17', '24', '1 Dec', '8', '15', '22'][i],
          now: i === WEEKS.length - 1,
        }));
  const real = items.filter((d) => !d.future);
  const avg = real.reduce((a, b) => a + b.value, 0) / real.length;
  const best = real.reduce((a, b) => (b.value > a.value ? b : a), real[0]);

  return (
    <div className="s4-sales">
      <div className="s4-sales-top">
        <dl className="s4-sales-stats">
          <div>
            <dt>{mode === 'daily' ? 'Average day' : 'Average week'}</dt>
            <dd>{inr(Math.round(avg))}</dd>
          </div>
          <div>
            <dt>Best {mode === 'daily' ? 'day' : 'week'}</dt>
            <dd>
              {inr(best.value)} <small>{best.label}</small>
            </dd>
          </div>
          <div>
            <dt>Month target</dt>
            <dd>
              <span className="s4-target">
                <motion.i initial={{ width: 0 }} animate={{ width: `${Math.min(100, (MONTH_TOTAL / 1000000) * 100)}%` }} transition={{ duration: 1, ease: EASE }} />
              </span>
              <small>{Math.round((MONTH_TOTAL / 1000000) * 100)}% of ₹10 L</small>
            </dd>
          </div>
        </dl>
        <div className="s4-seg" role="group" aria-label="Chart period">
          {(['daily', 'weekly'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} className={mode === m ? 'is-on' : ''} onClick={() => setMode(m)}>
              {m === 'daily' ? 'Daily' : 'Weekly'}
            </button>
          ))}
        </div>
      </div>
      <Bars key={mode} items={items} avg={avg} />
      <table className="s4-sr">
        <caption>Sales by {mode === 'daily' ? 'day' : 'week'}</caption>
        <tbody>
          {real.map((d) => (
            <tr key={d.key}>
              <th>{d.label}</th>
              <td>{inr(d.value)}</td>
              <td>{d.sub}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function niceScale(v: number) {
  const step = v > 150000 ? 50000 : 20000;
  return { step, max: Math.ceil((v * 1.05) / step) * step };
}

function Bars({ items, avg }: { items: BarItem[]; avg: number }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const H = 276;
  const pad = { l: 46, r: 8, t: 14, b: 26 };
  const W = Math.max(width, 280);
  const { step, max } = niceScale(Math.max(...items.map((d) => d.value)));
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  const slot = (W - pad.l - pad.r) / items.length;
  const bw = Math.max(4, Math.min(28, slot * 0.62));
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const base = y(0);
  const hi = hover != null ? items[hover] : null;

  const barPath = (x: number, top: number) => {
    const h = base - top;
    const r = Math.min(4, h, bw / 2);
    return `M${x},${base} L${x},${top + r} Q${x},${top} ${x + r},${top} L${x + bw - r},${top} Q${x + bw},${top} ${x + bw},${top + r} L${x + bw},${base} Z`;
  };

  return (
    <div className="s4-bars" ref={ref} onMouseLeave={() => setHover(null)}>
      {width > 0 ? (
        <svg width={W} height={H} role="img" aria-label="Sales bar chart">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className={t === 0 ? 's4-axis' : 's4-gridl'} />
              <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="s4-tick">
                {t === 0 ? '₹0' : short(t)}
              </text>
            </g>
          ))}
          {items.map((d, i) => {
            const x = pad.l + i * slot + (slot - bw) / 2;
            return (
              <g key={d.key}>
                {d.future ? (
                  <rect x={x} y={base - 3} width={bw} height={3} rx={1.5} className="s4-bar-future" />
                ) : (
                  <motion.path
                    d={barPath(x, y(d.value))}
                    className={`s4-bar${d.now ? ' is-now' : ''}${d.dim ? ' is-dim' : ''}${hover != null && hover !== i ? ' is-faded' : ''}`}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
                    transition={{ duration: 0.55, delay: 0.1 + i * 0.018, ease: EASE }}
                  />
                )}
                {d.axis ? (
                  <text x={pad.l + i * slot + slot / 2} y={H - 8} textAnchor="middle" className={`s4-tick${d.now ? ' is-now' : ''}`}>
                    {d.axis}
                  </text>
                ) : null}
                {d.now ? (
                  <text x={pad.l + i * slot + slot / 2} y={y(d.value) - 7} textAnchor="middle" className="s4-now-l">
                    Today
                  </text>
                ) : null}
                {!d.future ? (
                  <rect
                    x={pad.l + i * slot}
                    y={pad.t}
                    width={slot}
                    height={base - pad.t}
                    fill="transparent"
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    tabIndex={-1}
                  />
                ) : null}
              </g>
            );
          })}
          <line x1={pad.l} x2={W - pad.r} y1={y(avg)} y2={y(avg)} className="s4-avg" />
          <text x={W - pad.r - 2} y={y(avg) - 6} textAnchor="end" className="s4-avg-l">
            Avg {short(Math.round(avg))}
          </text>
        </svg>
      ) : null}
      <AnimatePresence>
        {hi && hover != null ? (
          <motion.div
            className="s4-tip"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            style={{ left: Math.min(Math.max(pad.l + hover * slot + slot / 2, 80), W - 80), top: Math.max(y(hi.value) - 62, 0) }}>
            <small>{hi.label}</small>
            <b>{inr(hi.value)}</b>
            <small>{hi.sub}</small>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------- GST */

function GstBlock() {
  const parts = [
    { k: 'CGST', v: GST.cgst, c: 'var(--c1)' },
    { k: 'SGST', v: GST.sgst, c: 'var(--c2)' },
    { k: 'IGST', v: GST.igst, c: 'var(--c3)' },
  ];
  return (
    <div className="s4-gst">
      <div className="s4-gst-total">
        <small>Output tax</small>
        <b>
          <Num value={GST.total} format={(v) => inr(Math.round(v))} />
        </b>
        <small>on {inr(GST.taxable)} taxable value</small>
      </div>
      <div className="s4-gst-bar" role="img" aria-label={parts.map((p) => `${p.k} ${inr(p.v)}`).join(', ')}>
        {parts.map((p, i) => (
          <motion.i key={p.k} style={{ background: p.c }} initial={{ flexGrow: 0.0001 }} animate={{ flexGrow: p.v }} transition={{ duration: 0.8, delay: 0.2 + i * 0.08, ease: EASE }} />
        ))}
      </div>
      <dl className="s4-gst-dl">
        {parts.map((p) => (
          <div key={p.k}>
            <dt>
              <i style={{ background: p.c }} />
              {p.k}
              <small>{p.k === 'IGST' ? 'Other states' : 'Within Maharashtra'}</small>
            </dt>
            <dd>{inr(p.v)}</dd>
          </div>
        ))}
        <div className="s4-gst-itc">
          <dt>Less input credit</dt>
          <dd>− {inr(GST.itc)}</dd>
        </div>
        <div className="s4-gst-net">
          <dt>Net payable</dt>
          <dd>{inr(GST.total - GST.itc)}</dd>
        </div>
      </dl>
      <div className="s4-gst-due">
        <span>
          <FileSpreadsheet size={14} /> GSTR-1 by <b>11 Jan</b>
        </span>
        <span>
          <Receipt size={14} /> GSTR-3B by <b>20 Jan</b>
        </span>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- recent bills */

function RecentBills({ onOpen }: { onOpen: () => void }) {
  const rows = BILLS.slice(0, 7);
  return (
    <div className="s4-table-wrap">
      <table className="s4-table">
        <thead>
          <tr>
            <th>Bill</th>
            <th>Party</th>
            <th className="s4-hide-s">Type</th>
            <th className="s4-hide-s">Date</th>
            <th className="r">Amount</th>
            <th>Status</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {rows.map((b, i) => {
            const st: { label: string; tone: Tone } = b.type === 'estimate' ? { label: 'Open', tone: 'muted' } : { label: BILL_STATUS[b.status].label, tone: b.status === 'paid' ? 'good' : b.status === 'partial' ? 'info' : 'warn' };
            return (
              <motion.tr key={b.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.04 }} onClick={onOpen}>
                <td className="mono s4-strong">{b.number}</td>
                <td>
                  <span className="s4-party">{b.customer.name}</span>
                  <small className="s4-cell-sub">{b.customer.gstin ? b.customer.gstin : 'Unregistered'}</small>
                </td>
                <td className="s4-hide-s">{TYPE_LABEL[b.type]}</td>
                <td className="s4-hide-s s4-nowrap">{formatDate(b.date).replace(/ 2026$/, '')}</td>
                <td className="r mono s4-strong">{inr(billTotal(b))}</td>
                <td>
                  <Status tone={st.tone}>{st.label}</Status>
                </td>
                <td className="r">
                  <button type="button" className="s4-ibtn is-row" aria-label={`Print ${b.number}`} onClick={(e) => e.stopPropagation()}>
                    <Printer size={15} />
                  </button>
                </td>
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------------------------------------------------------- money in */

function MoneyIn() {
  const [tab, setTab] = useState<'due' | 'est'>('due');
  const [sent, setSent] = useState<string[]>([]);
  return (
    <div className="s4-money">
      <div className="s4-seg is-full" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'due'} className={tab === 'due' ? 'is-on' : ''} onClick={() => setTab('due')}>
          Unpaid <span>{DUE.length}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === 'est'} className={tab === 'est' ? 'is-on' : ''} onClick={() => setTab('est')}>
          Open estimates <span>{ESTIMATES.length}</span>
        </button>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.ul key={tab} className="s4-mlist" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.18 }}>
          {tab === 'due'
            ? DUE.map((d) => (
                <li key={d.id}>
                  <span className="s4-grow">
                    <b>{d.name}</b>
                    <small>{d.ref}</small>
                  </span>
                  <span className="s4-mlist-r">
                    <b className="mono">{inr(d.amount)}</b>
                    {d.days > 15 ? <Status tone="bad">{d.days} days</Status> : d.days > 0 ? <Status tone="warn">{d.days} days</Status> : <Status tone="muted">Today</Status>}
                  </span>
                  <button
                    type="button"
                    className={`s4-remind${sent.includes(d.id) ? ' is-sent' : ''}`}
                    aria-label={`Send a payment reminder to ${d.name}`}
                    onClick={() => setSent((s) => (s.includes(d.id) ? s : [...s, d.id]))}>
                    <Bell size={14} />
                  </button>
                </li>
              ))
            : ESTIMATES.map((e) => (
                <li key={e.id}>
                  <span className="s4-grow">
                    <b>{e.name}</b>
                    <small>
                      {e.ref} · {e.note}
                    </small>
                  </span>
                  <span className="s4-mlist-r">
                    <b className="mono">{inr(e.amount)}</b>
                    <Status tone={e.age > 10 ? 'warn' : 'muted'}>{e.age}d old</Status>
                  </span>
                  <button type="button" className="s4-remind is-conv" aria-label={`Turn ${e.ref} into a bill`}>
                    <Receipt size={14} />
                  </button>
                </li>
              ))}
        </motion.ul>
      </AnimatePresence>
    </div>
  );
}

function TopParties() {
  const max = TOP_CUSTOMERS[0].value;
  return (
    <ol className="s4-top5">
      {TOP_CUSTOMERS.map((c, i) => (
        <li key={c.name}>
          <span className="s4-rank">{i + 1}</span>
          <span className="s4-grow">
            <span className="s4-top5-t">
              <b>{c.name}</b>
              <b className="mono">{short(c.value)}</b>
            </span>
            <span className="s4-hbar">
              <motion.i initial={{ width: 0 }} animate={{ width: `${(c.value / max) * 100}%` }} transition={{ duration: 0.8, delay: 0.2 + i * 0.07, ease: EASE }} />
            </span>
            <small>
              {c.city} · {c.bills} bills
            </small>
          </span>
        </li>
      ))}
    </ol>
  );
}
