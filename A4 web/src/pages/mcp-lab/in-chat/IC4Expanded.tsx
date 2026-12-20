/**
 * Variation 4 · EXPANDED SEZNIK WORKSPACE (MCP App fullscreen / side panel). "Open" on the inline invoice
 * card grows it into a full Seznik editor inside the AI app: editable invoice lines, a live A4 preview,
 * printer and copies, Approve print, then the host's own permission prompt and live print status.
 *   frame=desktop  fullscreen overlay inside the host window
 *   frame=panel    right-side panel next to the chat (the inline card stays in sync)
 *   frame=phone    full-height sheet
 */
import { useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ArrowLeft, Check, ExternalLink, Maximize2, Minimize2, Plus, Printer, Save, Smartphone, Trash2, X } from 'lucide-react';

import './ic4.css';
import { AiMsg, AppEmbed, HostFrame, HostPermission, Md, Thinking, ToolCall, UserMsg, useAfter, useStepper, type Beat, type HostKind, type PermAnswer } from './host';
import { Brand, InvoiceCard, LiveInvoice, Locks, PrintStatus, Stepper, usePrintJob, type CardPhase, type LockState } from './widgets';
import { ARGS, INITIAL_LINES, PHONE_NAME, PRINTERS, RAW, inr, totals, type Block, type IcVariantProps, type Line, type PrinterId } from './model';

const SAY: Block[] = [{ t: 'p', text: '**INV-0042** is ready. Open it to change lines, check the page and print.' }];

//                    0    1     2
const PLAN: Beat[] = [700, 1000, 'child'];

type Mode = 'full' | 'panel' | 'sheet';

export default function IC4Expanded({ frame, reduced, demo }: IcVariantProps) {
  const kind: HostKind = frame === 'phone' ? 'phone' : 'desktop';
  const mode: Mode = frame === 'phone' ? 'sheet' : frame === 'panel' ? 'panel' : 'full';
  const { step, advance, at } = useStepper(PLAN, { reduced, demo });
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>(INITIAL_LINES);
  const [copies, setCopies] = useState(2);
  const [printer, setPrinter] = useState<PrinterId>('hd');
  const [mine, setMine] = useState<LockState>('wait');
  const [answer, setAnswer] = useState<PermAnswer | null>(null);

  const app: LockState = answer === null ? 'wait' : answer === 'deny' ? 'no' : 'ok';
  const both = app === 'ok' && mine === 'ok';
  const job = usePrintJob(both, copies, reduced);
  const phase: CardPhase = mine === 'no' ? 'cancelled' : app === 'no' ? 'blocked' : both ? (job.stage === 3 ? 'done' : 'printing') : 'review';
  const asking = mine === 'ok' && answer === null;

  // The card opens by itself shortly after it appears (this variation is about the expanded view).
  useAfter(at(2) && !open && mine === 'wait', 1800, () => setOpen(true), reduced);
  // Autoplay (gallery): change a quantity, approve, then the host prompt gets "Allow once".
  const [demoEdited, setDemoEdited] = useState(false);
  useAfter(demo && open && !demoEdited, 2200, () => {
    setDemoEdited(true);
    setLines((ls) => ls.map((l) => (l.id === 'l1' ? { ...l, qty: 5 } : l)));
  }, reduced);
  useAfter(demo && open && demoEdited && mine === 'wait', 2600, () => setMine('ok'), reduced);
  useAfter(demo && asking, 2200, () => setAnswer('once'), reduced);

  const ws = (
    <Workspace
      mode={mode}
      lines={lines}
      setLines={setLines}
      copies={copies}
      setCopies={setCopies}
      printer={printer}
      setPrinter={setPrinter}
      phase={phase}
      app={app}
      mine={mine}
      job={job}
      onApprove={() => setMine('ok')}
    />
  );

  const permission = asking && (
    <div className="ic4-hostmodal" data-ic-modal>
      <HostPermission tool="print_document" answer={answer} onAnswer={setAnswer} detail={`Seznik wants to send ${copies} ${copies === 1 ? 'copy' : 'copies'} of INV-0042 to ${PHONE_NAME}. You already approved it in Seznik.`} />
    </div>
  );

  const overlay =
    mode === 'panel' ? (
      permission
    ) : (
      <AnimatePresence>
        {open && (
          <motion.div
            key="ov"
            className={mode === 'sheet' ? 'ic4-sheet' : 'ic4-full'}
            initial={mode === 'sheet' ? { y: '100%' } : { opacity: 0, scale: 0.97 }}
            animate={mode === 'sheet' ? { y: 0 } : { opacity: 1, scale: 1 }}
            exit={mode === 'sheet' ? { y: '100%' } : { opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          >
            <HostAppBar mode={mode} onClose={() => setOpen(false)} />
            <div className="ic4-full-body">{ws}</div>
            {permission}
          </motion.div>
        )}
      </AnimatePresence>
    );

  const panel =
    mode === 'panel' ? (
      <AnimatePresence>
        {open && (
          <motion.aside key="panel" className="ic4-panel" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}>
            <HostAppBar mode="panel" onClose={() => setOpen(false)} />
            <div className="ic4-full-body">{ws}</div>
          </motion.aside>
        )}
      </AnimatePresence>
    ) : undefined;

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
      <div className="ic4-root" data-mode={mode} data-open={open}>
        <HostFrame kind={kind} reduced={reduced} title="Sharma Traders invoice" scrollKey={`${step}-${open}`} overlay={overlay} panel={open ? panel : undefined}>
          <UserMsg>Make a GST invoice for Sharma Traders from this month's bills.</UserMsg>
          {step === 0 && <Thinking />}
          {at(1) && <ToolCall name="create_document" status={at(2) ? 'done' : 'running'} args={ARGS.create} raw={RAW.create} />}
          {at(2) && (
            <>
              <AppEmbed onOpen={() => setOpen(true)}>
                <InvoiceCard
                  lines={lines}
                  copies={copies}
                  setCopies={setCopies}
                  printer={printer}
                  setPrinter={setPrinter}
                  phase={phase}
                  app={app}
                  mine={mine}
                  job={job}
                  onApprove={() => setMine('ok')}
                  onCancel={() => setMine('no')}
                  onOpen={() => setOpen(true)}
                  showLocks={false}
                  appName="AI Chat"
                />
              </AppEmbed>
              <AiMsg>
                <Md blocks={SAY} onDone={() => advance(2)} />
              </AiMsg>
            </>
          )}
        </HostFrame>
      </div>
    </MotionConfig>
  );
}

/** The host's own bar around an expanded app (host style, not ours). */
function HostAppBar({ mode, onClose }: { mode: Mode; onClose: () => void }) {
  return (
    <div className="ic4-hostbar">
      {mode === 'sheet' ? <span className="ic4-grab" aria-hidden="true" /> : null}
      <div className="ic4-hostbar-row">
        {mode === 'full' && (
          <button className="ic4-hb" onClick={onClose}>
            <ArrowLeft size={15} /> Back to chat
          </button>
        )}
        <span className="ic4-hostbar-t">
          <b>Seznik</b> · INV-0042 <em>app</em>
        </span>
        <span className="ic-grow" />
        {mode === 'panel' && (
          <button className="ic4-hb ic4-hb-icon" aria-label="Full screen" title="Full screen">
            <Maximize2 size={15} />
          </button>
        )}
        {mode === 'full' && (
          <button className="ic4-hb ic4-hb-icon" aria-label="Exit full screen" title="Exit full screen" onClick={onClose}>
            <Minimize2 size={15} />
          </button>
        )}
        <button className="ic4-hb ic4-hb-icon" aria-label="Close" onClick={onClose}>
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- workspace */

function Workspace(p: {
  mode: Mode;
  lines: Line[];
  setLines: (l: Line[]) => void;
  copies: number;
  setCopies: (n: number) => void;
  printer: PrinterId;
  setPrinter: (p: PrinterId) => void;
  phase: CardPhase;
  app: LockState;
  mine: LockState;
  job: { stage: 0 | 1 | 2 | 3; page: number };
  onApprove: () => void;
}) {
  const t = totals(p.lines);
  const locked = p.phase !== 'review' || p.mine === 'ok';
  const pageW = p.mode === 'full' ? 380 : p.mode === 'panel' ? 260 : 190;
  const upd = (id: string, patch: Partial<Line>) => p.setLines(p.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  let n = p.lines.length;

  return (
    <div className="icw ic4-ws" data-mode={p.mode}>
      <header className="ic4-ws-h">
        <Brand sub="GST invoice" />
        <h2>INV-0042 · Sharma Traders</h2>
        <span className="ic4-saved">
          <Check size={13} /> Saved
        </span>
        <span className="ic-grow" />
        <button className="icw-btn icw-btn-ghost ic4-studio">
          Open in Studio <ExternalLink size={14} />
        </button>
      </header>

      <div className="ic4-grid">
        <section className="ic4-form" aria-label="Invoice details">
          <div className="ic4-row2">
            <label className="icw-field">
              <span>Bill to</span>
              <input defaultValue="Sharma Traders" disabled={locked} />
            </label>
            <label className="icw-field">
              <span>Invoice no.</span>
              <input defaultValue="INV-0042" disabled={locked} />
            </label>
          </div>
          <label className="icw-field">
            <span>Address</span>
            <input defaultValue="14 Lajpat Nagar, New Delhi 110024" disabled={locked} />
          </label>

          <div className="ic4-lines" role="table" aria-label="Invoice lines">
            <div className="ic4-lh" role="row">
              <span>Item</span>
              <span>Qty</span>
              <span>Rate ₹</span>
              <span>Amount</span>
              <span />
            </div>
            <AnimatePresence initial={false}>
              {p.lines.map((l) => (
                <motion.div key={l.id} className="ic4-line" role="row" layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  <input aria-label="Item" value={l.name} placeholder="Item name" onChange={(e) => upd(l.id, { name: e.target.value })} disabled={locked} />
                  <input aria-label="Quantity" type="number" min={0} value={l.qty} onChange={(e) => upd(l.id, { qty: Math.max(0, Number(e.target.value) || 0) })} disabled={locked} />
                  <input aria-label="Rate" type="number" min={0} value={l.rate} onChange={(e) => upd(l.id, { rate: Math.max(0, Number(e.target.value) || 0) })} disabled={locked} />
                  <motion.b key={l.qty * l.rate} initial={{ color: 'var(--green-text)' }} animate={{ color: 'var(--text)' }} transition={{ duration: 1 }}>
                    {inr(l.qty * l.rate)}
                  </motion.b>
                  <button aria-label={`Remove ${l.name || 'line'}`} className="ic4-del" onClick={() => p.setLines(p.lines.filter((x) => x.id !== l.id))} disabled={locked || p.lines.length <= 1}>
                    <Trash2 size={14} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
            <button className="icw-btn icw-btn-ghost ic4-add" onClick={() => p.setLines([...p.lines, { id: `n${++n}-${Date.now()}`, name: '', qty: 1, rate: 0 }])} disabled={locked}>
              <Plus size={14} /> Add line
            </button>
          </div>

          <dl className="ic4-tot">
            <div>
              <dt>Subtotal</dt>
              <dd>₹{inr(t.sub)}</dd>
            </div>
            <div>
              <dt>CGST 9%</dt>
              <dd>₹{inr(t.cgst)}</dd>
            </div>
            <div>
              <dt>SGST 9%</dt>
              <dd>₹{inr(t.sgst)}</dd>
            </div>
            <div data-total="true">
              <dt>Total</dt>
              <motion.dd key={t.total} initial={{ scale: 1.08 }} animate={{ scale: 1 }}>
                ₹{inr(t.total)}
              </motion.dd>
            </div>
          </dl>
        </section>

        <section className="ic4-prev" aria-label="Page preview">
          <div className="ic4-stage">
            <LiveInvoice lines={p.lines} width={pageW} className="ic4-page" />
          </div>
          <span className="ic4-prev-cap">A4 · 1 page · updates as you type</span>
        </section>

        <section className="ic4-print" aria-label="Print">
          <h3>
            <Printer size={16} /> Print
          </h3>
          <div className="ic4-printers" role="radiogroup" aria-label="Printer">
            {(Object.keys(PRINTERS) as PrinterId[]).map((id) => (
              <button key={id} role="radio" aria-checked={p.printer === id} onClick={() => p.setPrinter(id)} disabled={locked}>
                <i />
                <span>
                  <b>{PRINTERS[id]}</b>
                  <em>{id === 'hd' ? 'Ready · 78% · paper loaded' : 'Ready · 64%'}</em>
                </span>
              </button>
            ))}
          </div>
          <div className="ic4-via">
            <Smartphone size={13} /> via {PHONE_NAME} · online
          </div>
          <div className="ic4-copies">
            <span>Copies</span>
            {locked ? <b>{p.copies}</b> : <Stepper value={p.copies} onChange={p.setCopies} label="copies" />}
          </div>
          <div className="ic4-pages">
            {p.copies} × 1 page = {p.copies} {p.copies === 1 ? 'sheet' : 'sheets'}
          </div>

          {p.phase === 'review' && (
            <>
              <Locks app={p.app} mine={p.mine} appName="AI Chat" />
              <button className="icw-btn icw-btn-primary ic4-go" onClick={p.onApprove} disabled={p.mine === 'ok'}>
                <Check size={16} /> {p.mine === 'ok' ? 'Approved · waiting for AI Chat' : `Approve print · ₹${inr(t.total)}`}
              </button>
              <button className="icw-btn icw-btn-ghost ic4-save">
                <Save size={14} /> Save without printing
              </button>
            </>
          )}
          {(p.phase === 'printing' || p.phase === 'done') && (
            <motion.div className="ic4-after" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <Locks app="ok" mine="ok" appName="AI Chat" />
              <PrintStatus stage={p.job.stage} page={p.job.page} total={p.copies} copies={p.copies} printer={p.printer} />
            </motion.div>
          )}
          {p.phase === 'blocked' && (
            <div className="icw-note icw-note-bad">
              <X size={14} /> AI Chat did not allow print_document. Nothing printed.
            </div>
          )}
          {p.phase === 'cancelled' && (
            <div className="icw-note">
              <X size={14} /> Print cancelled · saved
            </div>
          )}
        </section>
      </div>
      {p.mode === 'sheet' && p.phase === 'review' && p.mine !== 'ok' && (
        <div className="ic4-sticky">
          <span>
            <b>₹{inr(t.total)}</b>
            <em>
              {p.copies} × {PRINTERS[p.printer]}
            </em>
          </span>
          <button className="icw-btn icw-btn-primary" onClick={p.onApprove}>
            <Check size={15} /> Approve print
          </button>
        </div>
      )}
    </div>
  );
}
