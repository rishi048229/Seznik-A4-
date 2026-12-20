/**
 * MCP lab V2: DESK. A paper metaphor.
 *   - the chat is a ruled notepad; tool results become real A4 sheets that drop onto a stack on the desk
 *   - the print approval is a yellow slip clipped to the top sheet; once approved it becomes a print ticket,
 *     and a PRINTED stamp lands on the sheet
 *   - connected AIs are index cards in a card file; the activity log is a ruled ledger
 * Paper stays paper-coloured in dark mode; only the desk gets dark.
 */
import { useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ArrowUp, Check, Copy, LoaderCircle, Minus, Plus, Printer, RotateCw, Smartphone } from 'lucide-react';

import './v2.css';
import { A4Page, Mono, StatusText, SuggestIcon, ToolIcon, useCopy, useMcpDemo, useNarrow, useStickToBottom, type ChatItem, type McpDemo } from './kit';
import { ACTOR_NAMES, MCP_URL, PERMS, PHONE_NAME, PRINTERS, PRINTER_STATUS, PRINT_STAGES, SUGGESTIONS, type McpVariantProps, type PrinterId } from './shared';

const TILT = [-3.5, 2.8, -1.6, 4.2, -2.4];
const NOTE_TINTS = ['#fff1a8', '#ffd9cc', '#d6f2df', '#dbeeff', '#ece4ff', '#fff1a8'];

export default function V2Desk({ dark, reducedMotion, seed }: McpVariantProps) {
  const demo = useMcpDemo({ seed, reduced: reducedMotion });
  const narrow = useNarrow(980);
  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'}>
      <div className="m2-root" data-dark={dark}>
        <header className="m2-top">
          <div className="m2-brand">
            <span className="m2-logo">S</span>
            <div>
              <b>Seznik Assistant</b>
              <span>Your desk · connected to Claude, Gemini, Cursor</span>
            </div>
          </div>
          <div className="m2-top-r">
            <span className="m2-chip">
              <i /> {PRINTER_STATUS.printer} via {PHONE_NAME} · {PRINTER_STATUS.battery}%
            </span>
          </div>
        </header>
        <div className="m2-layout">
          <Notepad demo={demo} />
          <Desk demo={demo} narrow={narrow} />
          <aside className="m2-right">
            <CardFile demo={demo} />
            <Ledger demo={demo} />
          </aside>
        </div>
        <AnimatePresence>
          {demo.notice && (
            <motion.div className="m2-toast" role="status" initial={{ opacity: 0, y: 14, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: -1 }} exit={{ opacity: 0, y: 14 }}>
              {demo.notice}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

/* ------------------------------------------------------------------ notepad */

function Notepad({ demo }: { demo: McpDemo }) {
  const { items, thinking, busy, send } = demo.chat;
  const ref = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState('');
  useStickToBottom(ref, items.map((i) => (i.kind === 'assistant' ? i.shown : i.kind === 'print' ? i.stage * 10 + i.page : i.kind === 'approval' ? i.state : i.id)).join() + thinking);
  const submit = (t: string) => {
    if (busy || !t.trim()) return;
    send(t);
    setDraft('');
  };
  return (
    <section className="m2-pad" aria-label="Chat">
      <div className="m2-pad-rings" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div className="m2-pad-paper">
        <div className="m2-pad-h">
          <b>Notes with your assistant</b>
          <span>19 Dec</span>
        </div>
        <div className="m2-pad-scroll" ref={ref}>
          {items.length === 0 ? (
            <div className="m2-notes">
              <p className="m2-hand">Ask for a page. It lands on your desk, and nothing prints until you say so.</p>
              <div className="m2-notes-grid">
                {SUGGESTIONS.map((s, i) => (
                  <motion.button
                    key={s.id}
                    className="m2-note"
                    style={{ background: NOTE_TINTS[i], rotate: TILT[i % TILT.length] / 2 }}
                    onClick={() => submit(s.prompt)}
                    initial={{ opacity: 0, y: -16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.06 * i, type: 'spring', stiffness: 260, damping: 20 }}
                    whileHover={{ rotate: 0, y: -2 }}
                  >
                    <SuggestIcon icon={s.icon} size={15} />
                    <b>{s.label}</b>
                    <span>{s.prompt}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          ) : (
            <div className="m2-lines">
              {items.map((it) => (
                <motion.div key={it.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
                  <PadItem it={it} demo={demo} />
                </motion.div>
              ))}
              {thinking && (
                <div className="m2-think" aria-label="Assistant is writing">
                  <span>writing</span>
                  <i />
                  <i />
                  <i />
                </div>
              )}
            </div>
          )}
        </div>
        <form
          className="m2-write"
          onSubmit={(e) => {
            e.preventDefault();
            submit(draft);
          }}
        >
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a request…" aria-label="Message" />
          <button type="submit" aria-label="Send" disabled={busy || !draft.trim()}>
            {busy ? <LoaderCircle size={17} className="m2-spin" /> : <ArrowUp size={17} />}
          </button>
        </form>
      </div>
    </section>
  );
}

function PadItem({ it, demo }: { it: ChatItem; demo: McpDemo }) {
  switch (it.kind) {
    case 'user':
      return (
        <p className="m2-me">
          <span>{it.text}</span>
        </p>
      );
    case 'assistant':
      return (
        <p className="m2-ai">
          {it.text.slice(0, it.shown)}
          {it.shown < it.text.length && <i className="m2-caret" />}
        </p>
      );
    case 'tool':
      return (
        <div className="m2-tool" data-status={it.status}>
          <span className="m2-tool-i">{it.status === 'running' ? <LoaderCircle size={14} className="m2-spin" /> : <ToolIcon tool={it.tool} size={14} />}</span>
          <div>
            <b>{it.status === 'running' ? it.running : it.title}</b>
            <code>{it.tool}</code>
            {it.status === 'done' && it.result.type === 'doc' && (
              <button className="m2-link" onClick={() => it.result.type === 'doc' && demo.docs.setFocus(it.result.doc.id)}>
                ↗ on your desk: {it.result.doc.code}
              </button>
            )}
            {it.status === 'done' && it.result.type === 'docs' && (
              <ul className="m2-found">
                {it.result.docs.map((d) => (
                  <li key={d.id}>
                    <span>{d.code}</span>
                    <span>{d.date}</span>
                    <b>{d.amount}</b>
                  </li>
                ))}
                <li className="m2-found-t">
                  <span>Total</span>
                  <b>{it.result.total}</b>
                </li>
              </ul>
            )}
            {it.status === 'done' && it.result.type === 'status' && (
              <span className="m2-sub">
                Phone online · {PRINTER_STATUS.printer} on {PRINTER_STATUS.link} · {PRINTER_STATUS.battery}% · paper {PRINTER_STATUS.paper.toLowerCase()}
              </span>
            )}
          </div>
        </div>
      );
    case 'approval':
      if (it.state === 'approved' || it.state === 'cancelled')
        return <p className="m2-sub m2-decided">{it.state === 'approved' ? `✓ You approved ${it.copies} × ${it.doc.code} on ${PRINTERS[it.printer]}` : `✗ Print cancelled`}</p>;
      return (
        <div className="m2-askline">
          <b>
            Print {it.copies} {it.copies === 1 ? 'copy' : 'copies'} on {PRINTERS[it.printer]} via your phone?
          </b>
          <span>The slip is on the top sheet.</span>
          <div className="m2-askline-a">
            <button className="m2-btn m2-btn-go" onClick={() => demo.chat.approve(it.id)}>
              Approve
            </button>
            <button className="m2-btn" onClick={() => demo.chat.edit(it.id)}>
              Edit
            </button>
            <button className="m2-btn m2-btn-text" onClick={() => demo.chat.cancel(it.id)}>
              Cancel
            </button>
          </div>
        </div>
      );
    case 'print':
      return (
        <div className="m2-printline" data-done={it.stage === 3}>
          <Printer size={14} />
          <span>
            {it.doc.code} · {PRINT_STAGES[it.stage]}
            {it.stage === 2 ? ` · page ${it.page} of ${it.copies * it.doc.pages}` : ''}
          </span>
          <span className="m2-pips">
            {PRINT_STAGES.map((s, i) => (
              <i key={s} data-on={i <= it.stage} />
            ))}
          </span>
        </div>
      );
  }
}

/* --------------------------------------------------------------------- desk */

function Desk({ demo, narrow }: { demo: McpDemo; narrow: boolean }) {
  const { sheets, focusDoc, setFocus } = demo.docs;
  const ordered = focusDoc ? [...sheets.filter((d) => d.id !== focusDoc.id), focusDoc] : sheets;
  const W = narrow ? 210 : 340;
  const pending = demo.chat.pending;
  const prints = demo.chat.items.filter((i): i is Extract<ChatItem, { kind: 'print' }> => i.kind === 'print');
  const lastPrint = focusDoc ? [...prints].reverse().find((p) => p.doc.id === focusDoc.id) : undefined;
  const slipFor = pending && focusDoc && pending.doc.id === focusDoc.id ? pending : null;

  return (
    <section className="m2-desk" aria-label="Your desk">
      <div className="m2-desk-label">
        <b>On your desk</b>
        <span>{sheets.length ? `${sheets.length} ${sheets.length === 1 ? 'sheet' : 'sheets'} · click one to bring it up` : 'Pages the assistant makes land here'}</span>
      </div>
      <div className="m2-stack" style={{ width: W + 60, height: Math.round(W * 1.414) + 50 }}>
        {ordered.length === 0 && <div className="m2-tray" style={{ width: W, height: Math.round(W * 1.414) }}>Empty tray</div>}
        <AnimatePresence>
          {ordered.map((d, i) => {
            const depth = ordered.length - 1 - i;
            const top = depth === 0;
            return (
              <motion.button
                key={d.id}
                className="m2-sheet"
                aria-label={`${d.code}${top ? ' (top)' : ''}`}
                onClick={() => setFocus(d.id)}
                style={{ zIndex: i + 1 }}
                initial={{ y: -520, x: 120, rotate: -18, opacity: 0 }}
                animate={{ y: depth * 6, x: depth * (i % 2 ? 14 : -14), rotate: top ? -0.8 : TILT[(i + 1) % TILT.length], opacity: 1 }}
                transition={{ type: 'spring', stiffness: 120, damping: 17 }}
              >
                <A4Page doc={d} width={W} className="m2-paper" />
                <AnimatePresence>
                  {top && lastPrint?.stage === 3 && (
                    <motion.span className="m2-stamp" initial={{ scale: 2.2, opacity: 0, rotate: -24 }} animate={{ scale: 1, opacity: 0.9, rotate: -14 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }}>
                      Printed
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </AnimatePresence>
        <AnimatePresence>
          {slipFor && <Slip key={slipFor.id} it={slipFor} demo={demo} />}
          {!slipFor && lastPrint && lastPrint.stage < 3 && <Ticket key={lastPrint.id} it={lastPrint} />}
        </AnimatePresence>
      </div>
      {focusDoc && (
        <div className="m2-caption">
          <b>{focusDoc.code}</b> · {focusDoc.title} · {focusDoc.pages} {focusDoc.pages === 1 ? 'page' : 'pages'}
        </div>
      )}
    </section>
  );
}

function Clip() {
  return (
    <svg className="m2-clip" viewBox="0 0 20 56" aria-hidden="true">
      <path d="M6 50V12a4 4 0 0 1 8 0v34a6.5 6.5 0 0 1-13 0V8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function Slip({ it, demo }: { it: Extract<ChatItem, { kind: 'approval' }>; demo: McpDemo }) {
  return (
    <motion.div className="m2-slip" role="group" aria-label="Print approval" initial={{ opacity: 0, y: -30, rotate: 8 }} animate={{ opacity: 1, y: 0, rotate: 2.5 }} exit={{ opacity: 0, x: 60, rotate: 10 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>
      <Clip />
      <span className="m2-slip-k">Needs your OK</span>
      <b>
        Print {it.copies} {it.copies === 1 ? 'copy' : 'copies'} on {PRINTERS[it.printer]} via your phone?
      </b>
      <span className="m2-slip-s">
        <Smartphone size={13} /> {PHONE_NAME} sends {it.doc.code} to the printer.
      </span>
      {it.state === 'editing' && (
        <div className="m2-slip-edit">
          <div>
            <span>Copies</span>
            <button aria-label="Fewer copies" onClick={() => demo.chat.setCopies(it.id, it.copies - 1)}>
              <Minus size={13} />
            </button>
            <output>{it.copies}</output>
            <button aria-label="More copies" onClick={() => demo.chat.setCopies(it.id, it.copies + 1)}>
              <Plus size={13} />
            </button>
          </div>
          <div>
            <span>Printer</span>
            {(Object.keys(PRINTERS) as PrinterId[]).map((p) => (
              <button key={p} aria-pressed={it.printer === p} onClick={() => demo.chat.setPrinter(it.id, p)}>
                {PRINTERS[p]}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="m2-slip-a">
        <button className="m2-btn m2-btn-go" onClick={() => demo.chat.approve(it.id)}>
          <Check size={15} /> Approve
        </button>
        <button className="m2-btn" aria-pressed={it.state === 'editing'} onClick={() => demo.chat.edit(it.id)}>
          Edit
        </button>
        <button className="m2-btn m2-btn-text" onClick={() => demo.chat.cancel(it.id)}>
          Cancel
        </button>
      </div>
    </motion.div>
  );
}

function Ticket({ it }: { it: Extract<ChatItem, { kind: 'print' }> }) {
  const total = it.copies * it.doc.pages;
  return (
    <motion.div className="m2-ticket" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0, rotate: -1.5 }} exit={{ opacity: 0, y: 30 }}>
      <b>
        <Printer size={14} /> Print job · {it.doc.code}
      </b>
      <ol>
        {PRINT_STAGES.map((s, i) => (
          <li key={s} data-on={i <= it.stage} data-now={i === it.stage}>
            <i />
            {i === 2 && it.stage === 2 ? `Printing ${it.page}/${total}` : s}
          </li>
        ))}
      </ol>
    </motion.div>
  );
}

/* ---------------------------------------------------------------- card file */

function CardFile({ demo }: { demo: McpDemo }) {
  const { clients, selected, setSelected, togglePerm, connect, revoke, rotate, key } = demo.connect;
  const c = clients.find((x) => x.id === selected)!;
  const { copied, copy } = useCopy();
  return (
    <section className="m2-file" aria-label="Connect your AI">
      <div className="m2-sect-h">
        <b>Connect your AI</b>
        <span>One card per app</span>
      </div>
      <div className="m2-tabs" role="tablist">
        {clients.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === selected} onClick={() => setSelected(x.id)}>
            <Mono actor={x.id} size={20} /> {x.name}
            <i data-s={x.status} />
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={c.id} className="m2-card" initial={{ opacity: 0, y: 10, rotate: 1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
          <div className="m2-card-h">
            <Mono actor={c.id} size={34} />
            <div>
              <b>{c.name}</b>
              <span>{c.where}</span>
            </div>
            <span className="m2-cstamp" data-s={c.status}>
              <StatusText status={c.status} />
            </span>
          </div>
          <div className="m2-card-url">
            <code>{MCP_URL}</code>
            <button onClick={() => copy(MCP_URL, 'url')} aria-label="Copy server URL">
              {copied === 'url' ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <div className="m2-card-cfg">
            <div className="m2-card-cfg-h">
              <span>{c.file}</span>
              <button onClick={() => copy(c.snippet, c.id)}>{copied === c.id ? 'Copied' : 'Copy config'}</button>
            </div>
            <pre>{c.snippet}</pre>
          </div>
          <div className="m2-perms">
            {PERMS.map((p) => (
              <label key={p.key}>
                <input type="checkbox" checked={c.perms[p.key]} onChange={() => togglePerm(c.id, p.key)} />
                <span className="m2-box" aria-hidden="true">
                  {c.perms[p.key] && <Check size={12} strokeWidth={3} />}
                </span>
                {p.label}
              </label>
            ))}
          </div>
          <div className="m2-card-a">
            {c.status === 'connected' || c.status === 'reauth' ? (
              <button className="m2-btn m2-btn-warn" onClick={() => revoke(c.id)}>
                Revoke access
              </button>
            ) : (
              <button className="m2-btn m2-btn-go" onClick={() => connect(c.id)} disabled={c.status === 'pending'}>
                {c.status === 'pending' ? 'Waiting for sign-in…' : `Connect ${c.name}`}
              </button>
            )}
            <button className="m2-btn m2-btn-text" onClick={rotate} title={key}>
              <RotateCw size={13} /> Rotate key
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

function Ledger({ demo }: { demo: McpDemo }) {
  return (
    <section className="m2-ledger" aria-label="Activity">
      <div className="m2-sect-h">
        <b>Ledger</b>
        <span>What your AIs did</span>
      </div>
      <div className="m2-ledger-paper">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Who</th>
              <th>Did</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {demo.activity.slice(0, 8).map((a) => (
                <motion.tr key={a.id} initial={{ opacity: 0, backgroundColor: 'rgba(255,226,120,0.8)' }} animate={{ opacity: 1, backgroundColor: 'rgba(255,226,120,0)' }} transition={{ duration: 1.2 }}>
                  <td className="m2-l-time">{a.time}</td>
                  <td className="m2-l-who">{ACTOR_NAMES[a.actor].replace('Seznik ', '')}</td>
                  <td className="m2-l-did">
                    <code>{a.action}</code>
                    <span>{a.detail}</span>
                  </td>
                  <td>
                    <span className="m2-l-r" data-r={a.result}>
                      {a.result === 'ok' ? 'OK' : a.result === 'denied' ? 'NO' : 'ERR'}
                    </span>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </section>
  );
}
