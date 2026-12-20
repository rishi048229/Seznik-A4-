/**
 * MCP lab V4: RECEIPT. Thermal-paper aesthetic, all monospace.
 *   - the chat is a receipt roll feeding UP out of a printer; you type on the printer's body
 *   - tool calls print as line items with totals; the approval is a SIGN HERE box; the print job is a checklist
 *   - connected AIs are pairing tickets with perforated edges; the activity log is a narrow journal tape
 * Paper stays thermal-white in dark mode; the counter it sits on goes dark.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';

import './v4.css';
import { A4Page, StatusText, useCopy, useMcpDemo, useNarrow, useStickToBottom, type ChatItem, type McpDemo } from './kit';
import { ACTOR_MONO, MCP_URL, PERMS, PRINTERS, PRINTER_STATUS, PRINT_STAGES, SUGGESTIONS, type McpVariantProps, type PrinterId } from './shared';

type Pane = 'roll' | 'tickets' | 'journal';

export default function V4Receipt({ dark, reducedMotion, seed }: McpVariantProps) {
  const demo = useMcpDemo({ seed, reduced: reducedMotion });
  const narrow = useNarrow(1100);
  const [pane, setPane] = useState<Pane>('roll');
  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'}>
      <div className="m4-root" data-dark={dark}>
        {narrow && (
          <nav className="m4-tabs" aria-label="Sections">
            {(['roll', 'tickets', 'journal'] as const).map((p) => (
              <button key={p} aria-pressed={pane === p} onClick={() => setPane(p)}>
                {p === 'roll' ? 'Assistant' : p === 'tickets' ? 'Connect AI' : 'Journal'}
                {p === 'roll' && demo.chat.pending && pane !== 'roll' && <i />}
              </button>
            ))}
          </nav>
        )}
        <div className="m4-layout">
          {(!narrow || pane === 'tickets') && <Tickets demo={demo} />}
          {(!narrow || pane === 'roll') && <Roll demo={demo} />}
          {(!narrow || pane === 'journal') && <Journal demo={demo} />}
        </div>
        <AnimatePresence>
          {demo.notice && (
            <motion.div className="m4-toast" role="status" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
              ** {demo.notice} **
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

/* --------------------------------------------------------------------- roll */

const SPIN = ['|', '/', '-', '\\'];
function Spinner() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => (n + 1) % 4), 120);
    return () => window.clearInterval(t);
  }, []);
  return <span aria-hidden="true">{SPIN[i]}</span>;
}

function Dots({ l, r, strong }: { l: ReactNode; r: ReactNode; strong?: boolean }) {
  return (
    <div className="m4-dl" data-strong={strong}>
      <span>{l}</span>
      <i />
      <span>{r}</span>
    </div>
  );
}

function Roll({ demo }: { demo: McpDemo }) {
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
    <section className="m4-rollcol" aria-label="Assistant chat">
      <div className="m4-paper-wrap">
        <div className="m4-paper" ref={ref}>
          <div className="m4-tear" aria-hidden="true" />
          <header className="m4-head">
            <b>SEZNIK ASSISTANT</b>
            <span>MCP · 7 TOOLS · 19-12-2026</span>
            <span>
              PRINTER {PRINTER_STATUS.printer} · BATT {PRINTER_STATUS.battery}%
            </span>
          </header>
          <hr className="m4-hr" />
          {items.length === 0 ? (
            <div className="m4-menu">
              <b className="m4-center">— MENU —</b>
              <span className="m4-center m4-dim">Pick one, or type below</span>
              {SUGGESTIONS.map((s, i) => (
                <button key={s.id} onClick={() => submit(s.prompt)}>
                  <Dots l={`${String(i + 1).padStart(2, '0')} ${s.label}`} r="[RUN]" />
                  <span className="m4-dim">{s.prompt}</span>
                </button>
              ))}
              <hr className="m4-hr" />
              <span className="m4-center m4-dim">Nothing prints without your OK</span>
            </div>
          ) : (
            <div className="m4-lines">
              {items.map((it) => (
                <motion.div key={it.id} initial={{ opacity: 0, y: 14, clipPath: 'inset(100% 0 0 0)' }} animate={{ opacity: 1, y: 0, clipPath: 'inset(0% 0 0 0)' }} transition={{ duration: 0.35, ease: 'easeOut' }}>
                  <Line it={it} demo={demo} />
                </motion.div>
              ))}
              {thinking && (
                <div className="m4-feed">
                  <Spinner /> feeding reply…
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="m4-printer">
        <div className="m4-slot" aria-hidden="true" />
        <div className="m4-printer-row">
          <span className="m4-led" data-busy={busy} aria-hidden="true" />
          <form
            className="m4-input"
            onSubmit={(e) => {
              e.preventDefault();
              submit(draft);
            }}
          >
            <span aria-hidden="true">&gt;</span>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="type a request" aria-label="Message" />
            <button type="submit" disabled={busy || !draft.trim()}>
              FEED
            </button>
          </form>
        </div>
        <span className="m4-brand">SEZNIK · A4</span>
      </div>
    </section>
  );
}

function Line({ it, demo }: { it: ChatItem; demo: McpDemo }) {
  switch (it.kind) {
    case 'user':
      return (
        <div className="m4-you">
          <span className="m4-k">YOU</span>
          <p>{it.text}</p>
        </div>
      );
    case 'assistant':
      return (
        <div className="m4-ai">
          <span className="m4-k">ASSISTANT</span>
          <p>
            {it.text.slice(0, it.shown)}
            {it.shown < it.text.length && <span className="m4-cur">▌</span>}
          </p>
        </div>
      );
    case 'tool': {
      const r = it.result;
      return (
        <div className="m4-tool">
          <Dots l={it.tool} r={it.status === 'running' ? <Spinner /> : 'OK'} />
          <span className="m4-dim">{it.status === 'running' ? it.running : it.title}</span>
          {it.status === 'done' && r.type === 'doc' && (
            <div className="m4-doc">
              <A4Page doc={r.doc} width={70} className="m4-thumb" />
              <div>
                <b>{r.doc.code}</b>
                <span>{r.doc.title}</span>
                {r.doc.kind === 'invoice' ? (
                  <>
                    <Dots l="3 ITEMS" r="36,000.00" />
                    <Dots l="GST 18%" r="6,480.00" />
                    <Dots l="TOTAL" r="₹42,480" strong />
                  </>
                ) : (
                  <Dots l="PAGES" r={r.doc.pages} />
                )}
              </div>
            </div>
          )}
          {it.status === 'done' && r.type === 'docs' && (
            <div className="m4-list">
              {r.docs.map((d) => (
                <Dots key={d.id} l={`${d.code} ${d.date}`} r={d.amount} />
              ))}
              <Dots l="TOTAL" r={r.total} strong />
            </div>
          )}
          {it.status === 'done' && r.type === 'status' && (
            <div className="m4-list">
              <Dots l="PHONE" r="ONLINE" />
              <Dots l="PRINTER" r={`${PRINTER_STATUS.printer} BT`} />
              <Dots l="BATTERY" r={`${PRINTER_STATUS.battery}%`} />
              <Dots l="PAPER" r="LOADED" />
            </div>
          )}
        </div>
      );
    }
    case 'approval': {
      const c = it.copies === 1 ? 'COPY' : 'COPIES';
      if (it.state === 'approved') return <div className="m4-note">✓ APPROVED · {it.copies} {c} · {PRINTERS[it.printer].toUpperCase()}</div>;
      if (it.state === 'cancelled') return <div className="m4-note">✗ VOID · PRINT CANCELLED</div>;
      return (
        <div className="m4-sign">
          <b className="m4-center">*** APPROVAL NEEDED ***</b>
          <p>
            Print {it.copies} {c.toLowerCase()} of {it.doc.code} on {PRINTERS[it.printer]} via your phone?
          </p>
          {it.state === 'editing' && (
            <div className="m4-edit">
              <Dots
                l="COPIES"
                r={
                  <span className="m4-step">
                    <button onClick={() => demo.chat.setCopies(it.id, it.copies - 1)} aria-label="Fewer copies">
                      [-]
                    </button>
                    {it.copies}
                    <button onClick={() => demo.chat.setCopies(it.id, it.copies + 1)} aria-label="More copies">
                      [+]
                    </button>
                  </span>
                }
              />
              <Dots
                l="PRINTER"
                r={
                  <span className="m4-step">
                    {(Object.keys(PRINTERS) as PrinterId[]).map((p) => (
                      <button key={p} aria-pressed={it.printer === p} onClick={() => demo.chat.setPrinter(it.id, p)}>
                        {it.printer === p ? `(${PRINTERS[p]})` : PRINTERS[p]}
                      </button>
                    ))}
                  </span>
                }
              />
            </div>
          )}
          <div className="m4-sigline">
            <span>SIGN HERE</span>
            <i />
          </div>
          <div className="m4-sign-a">
            <button className="m4-ok" onClick={() => demo.chat.approve(it.id)}>
              [ APPROVE ]
            </button>
            <button onClick={() => demo.chat.edit(it.id)} aria-pressed={it.state === 'editing'}>
              [ EDIT ]
            </button>
            <button onClick={() => demo.chat.cancel(it.id)}>[ CANCEL ]</button>
          </div>
        </div>
      );
    }
    case 'print': {
      const total = it.copies * it.doc.pages;
      return (
        <div className="m4-job">
          <Dots l={`JOB ${it.doc.code}`} r={it.stage === 3 ? 'DONE' : <Spinner />} strong />
          {PRINT_STAGES.map((s, i) => (
            <div key={s} className="m4-job-l" data-on={i <= it.stage}>
              {i < it.stage || it.stage === 3 ? '[x]' : i === it.stage ? '[>]' : '[ ]'} {s.toUpperCase()}
              {i === 2 && it.stage >= 2 ? ` ${Math.max(it.page, it.stage === 3 ? total : 0)}/${total}` : ''}
            </div>
          ))}
          {it.stage === 3 && <div className="m4-barcode" aria-hidden="true" />}
        </div>
      );
    }
  }
}

/* ------------------------------------------------------------------ tickets */

function Tickets({ demo }: { demo: McpDemo }) {
  const { clients, selected, setSelected, togglePerm, connect, revoke, rotate, key } = demo.connect;
  const { copied, copy } = useCopy();
  return (
    <section className="m4-side" aria-label="Connect your AI">
      <h2 className="m4-h">CONNECT YOUR AI</h2>
      <div className="m4-ticket m4-ticket-url">
        <span className="m4-dim">SERVER URL</span>
        <code>{MCP_URL}</code>
        <button onClick={() => copy(MCP_URL, 'url')}>{copied === 'url' ? '[ COPIED ]' : '[ COPY ]'}</button>
      </div>
      {clients.map((c) => {
        const open = c.id === selected;
        return (
          <motion.div key={c.id} layout className="m4-ticket" data-open={open} data-s={c.status}>
            <button className="m4-ticket-h" onClick={() => setSelected(c.id)} aria-expanded={open}>
              <span className="m4-badge">{ACTOR_MONO[c.id]}</span>
              <span className="m4-ticket-n">
                <b>{c.name.toUpperCase()}</b>
                <span className="m4-dim">{c.where}</span>
              </span>
              <span className="m4-paired" data-s={c.status}>
                {c.status === 'connected' ? 'PAIRED' : <StatusText status={c.status} />}
              </span>
            </button>
            <AnimatePresence initial={false}>
              {open && (
                <motion.div className="m4-ticket-b" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                  <div className="m4-perf" aria-hidden="true" />
                  {c.steps.map((s, i) => (
                    <span key={s} className="m4-step-l">
                      {i + 1}. {s}
                    </span>
                  ))}
                  <div className="m4-cfg">
                    <Dots l={c.file} r={<button onClick={() => copy(c.snippet, c.id)}>{copied === c.id ? '[COPIED]' : '[COPY]'}</button>} />
                    <pre>{c.snippet}</pre>
                  </div>
                  <span className="m4-dim">PERMISSIONS</span>
                  {PERMS.map((p) => (
                    <button key={p.key} className="m4-perm" role="switch" aria-checked={c.perms[p.key]} onClick={() => togglePerm(c.id, p.key)}>
                      {c.perms[p.key] ? '[x]' : '[ ]'} {p.label}
                    </button>
                  ))}
                  <div className="m4-ticket-a">
                    {c.status === 'connected' || c.status === 'reauth' ? (
                      <button className="m4-warn" onClick={() => revoke(c.id)}>
                        [ REVOKE ]
                      </button>
                    ) : (
                      <button className="m4-ok" onClick={() => connect(c.id)} disabled={c.status === 'pending'}>
                        {c.status === 'pending' ? '[ WAITING… ]' : '[ PAIR ]'}
                      </button>
                    )}
                    <span className="m4-dim">{c.status === 'connected' ? `${c.calls} calls today · ${c.lastSeen}` : ''}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
      <div className="m4-ticket m4-ticket-url">
        <span className="m4-dim">ACCESS KEY</span>
        <code>{key}</code>
        <button onClick={rotate}>[ ROTATE ]</button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ journal */

function Journal({ demo }: { demo: McpDemo }) {
  return (
    <section className="m4-side m4-journalcol" aria-label="Activity">
      <h2 className="m4-h">JOURNAL</h2>
      <div className="m4-journal">
        <span className="m4-center m4-dim">— AUDIT ROLL · TODAY —</span>
        <AnimatePresence initial={false}>
          {demo.activity.map((a) => (
            <motion.div key={a.id} className="m4-j" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
              <Dots l={`${a.time} ${ACTOR_MONO[a.actor]}`} r={<span data-r={a.result}>{a.result === 'ok' ? 'OK' : a.result === 'denied' ? 'DENIED' : 'ERR'}</span>} />
              <code>{a.action}</code>
              <span>{a.detail}</span>
            </motion.div>
          ))}
        </AnimatePresence>
        <span className="m4-center m4-dim">— END —</span>
      </div>
    </section>
  );
}
