/**
 * MCP lab V5: CONTROL CENTER. Dashboard first, chat second.
 *   - a green status band with live tiles (connected AIs, actions today, pages printed, printer)
 *   - AI client cards with status, usage, permission switches, setup config and revoke
 *   - activity timeline, quick actions and the print queue (pending approval / live job)
 *   - the Seznik Assistant chat is a drawer: docked on the right on desktop, a bottom sheet on phones
 */
import { useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Activity as ActivityIcon,
  ArrowUp,
  Bot,
  Check,
  ChevronDown,
  Copy,
  KeyRound,
  LoaderCircle,
  MessageSquare,
  Plug,
  Printer,
  RotateCw,
  ShieldCheck,
  Smartphone,
  Unplug,
  X,
  Zap,
} from 'lucide-react';

import './v5.css';
import { A4Page, Mono, StatusText, SuggestIcon, Switch, ToolIcon, useCopy, useMcpDemo, useNarrow, useStickToBottom, type ChatItem, type ClientView, type McpDemo } from './kit';
import { ACTOR_NAMES, MCP_URL, PERMS, PHONE_NAME, PRINTERS, PRINTER_STATUS, PRINT_STAGES, SUGGESTIONS, type McpVariantProps, type PrinterId } from './shared';

const HOURS = [2, 0, 1, 4, 6, 3, 8, 5, 7, 4, 9, 6];

export default function V5ControlCenter({ dark, reducedMotion, seed }: McpVariantProps) {
  const demo = useMcpDemo({ seed, reduced: reducedMotion });
  const narrow = useNarrow(1024);
  const [open, setOpen] = useState(!narrow);
  const [seenNarrow, setSeenNarrow] = useState(narrow);
  if (seenNarrow !== narrow) {
    setSeenNarrow(narrow);
    setOpen(!narrow);
  }

  const ask = (prompt: string) => {
    setOpen(true);
    demo.chat.send(prompt);
  };

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
      <div className="m5-root" data-dark={dark} data-drawer={open && !narrow}>
        <div className="m5-dash">
          <Band demo={demo} />
          <div className="m5-body">
            <Clients demo={demo} />
            <div className="m5-split">
              <Timeline demo={demo} />
              <div className="m5-stack">
                <Queue demo={demo} onOpen={() => setOpen(true)} />
                <Quick onAsk={ask} busy={demo.chat.busy} />
              </div>
            </div>
          </div>
        </div>

        {!narrow && (
          <AnimatePresence initial={false}>
            {open ? (
              <motion.aside key="drawer" className="m5-drawer" aria-label="Seznik Assistant" initial={{ x: 440 }} animate={{ x: 0 }} exit={{ x: 440 }}>
                <Chat demo={demo} onClose={() => setOpen(false)} />
              </motion.aside>
            ) : (
              <motion.button key="fab" className="m5-fab" onClick={() => setOpen(true)} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}>
                <MessageSquare size={18} /> Assistant
                {demo.chat.pending && <i />}
              </motion.button>
            )}
          </AnimatePresence>
        )}

        {narrow && (
          <>
            <AnimatePresence>{open && <motion.div className="m5-scrim" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}</AnimatePresence>
            <motion.section className="m5-sheet" aria-label="Seznik Assistant" data-open={open} data-mcp-modal={open ? '' : undefined} animate={{ height: open ? '88%' : 68 }} transition={{ type: 'spring', stiffness: 300, damping: 34 }}>
              {open ? (
                <Chat demo={demo} onClose={() => setOpen(false)} sheet />
              ) : (
                <button className="m5-peek" onClick={() => setOpen(true)}>
                  <span className="m5-grab" aria-hidden="true" />
                  <span className="m5-peek-i">
                    <Bot size={18} />
                  </span>
                  <span className="m5-peek-t">
                    <b>Seznik Assistant</b>
                    <span>{demo.chat.pending ? `Waiting for your OK: print ${demo.chat.pending.doc.code}` : demo.chat.busy ? 'Working…' : 'Ask for a bill, label or worksheet'}</span>
                  </span>
                  {demo.chat.pending && <i className="m5-dotbadge" />}
                </button>
              )}
            </motion.section>
          </>
        )}

        <AnimatePresence>
          {demo.notice && (
            <motion.div className="m5-toast" role="status" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <Check size={15} /> {demo.notice}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

/* --------------------------------------------------------------------- band */

function Band({ demo }: { demo: McpDemo }) {
  const connected = demo.connect.clients.filter((c) => c.status === 'connected').length;
  const actions = 12 + demo.activity.length;
  const printed = 5 + demo.activity.filter((a) => a.action === 'print_document').length;
  const { copied, copy } = useCopy();
  return (
    <header className="m5-band">
      <div className="m5-band-top">
        <div>
          <span className="m5-eyebrow">Seznik MCP</span>
          <h1>AI control center</h1>
        </div>
        <div className="m5-band-a">
          <button className="m5-gbtn" onClick={() => copy(MCP_URL, 'url')}>
            {copied === 'url' ? <Check size={15} /> : <Copy size={15} />}
            <code>{MCP_URL.replace('https://', '')}</code>
          </button>
          <button className="m5-gbtn" onClick={demo.connect.rotate} title={demo.connect.key}>
            <KeyRound size={15} /> Rotate key
          </button>
        </div>
      </div>
      <div className="m5-tiles">
        <Tile icon={<Plug size={16} />} label="Connected AIs" value={`${connected}/3`} note={connected === 3 ? 'All set' : 'Cursor not connected'} />
        <Tile icon={<Zap size={16} />} label="Actions today" value={String(actions)}>
          <div className="m5-spark" aria-hidden="true">
            {HOURS.map((h, i) => (
              <motion.i key={i} initial={{ height: 0 }} animate={{ height: `${12 + h * 8}%` }} transition={{ delay: 0.03 * i }} />
            ))}
          </div>
        </Tile>
        <Tile icon={<Printer size={16} />} label="Pages printed" value={String(printed)} note="All approved on your phone" />
        <Tile icon={<Smartphone size={16} />} label={PRINTER_STATUS.printer} value={`${PRINTER_STATUS.battery}%`} note={`Online via ${PHONE_NAME}`}>
          <div className="m5-batt" aria-hidden="true">
            <i style={{ width: `${PRINTER_STATUS.battery}%` }} />
          </div>
        </Tile>
      </div>
    </header>
  );
}

function Tile({ icon, label, value, note, children }: { icon: ReactNode; label: string; value: string; note?: string; children?: ReactNode }) {
  return (
    <div className="m5-tile">
      <span className="m5-tile-l">
        {icon} {label}
      </span>
      <motion.b key={value} initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        {value}
      </motion.b>
      {note && <span className="m5-tile-n">{note}</span>}
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ clients */

function Clients({ demo }: { demo: McpDemo }) {
  return (
    <section className="m5-card m5-clients" aria-labelledby="m5-ch">
      <div className="m5-card-h">
        <h2 id="m5-ch">
          <ShieldCheck size={17} /> Connected AIs
        </h2>
        <span>Each app signs in with your Seznik account. Printing always asks first.</span>
      </div>
      <div className="m5-cgrid">
        {demo.connect.clients.map((c) => (
          <ClientCard key={c.id} c={c} demo={demo} />
        ))}
      </div>
    </section>
  );
}

function ClientCard({ c, demo }: { c: ClientView; demo: McpDemo }) {
  const [setup, setSetup] = useState(false);
  const { copied, copy } = useCopy();
  const on = c.status === 'connected';
  return (
    <motion.article layout className="m5-client" data-s={c.status}>
      <div className="m5-client-h">
        <Mono actor={c.id} size={38} />
        <div>
          <b>{c.name}</b>
          <span>{c.where}</span>
        </div>
        <span className="m5-pill" data-s={c.status}>
          <i /> <StatusText status={c.status} />
        </span>
      </div>
      <div className="m5-client-m">
        <span>
          <b>{c.calls}</b> calls today
        </span>
        <span>Last used {c.lastSeen.toLowerCase()}</span>
      </div>
      <div className="m5-perms">
        {PERMS.map((p) => (
          <label key={p.key}>
            <span>{p.label}</span>
            <Switch checked={c.perms[p.key]} onChange={() => demo.connect.togglePerm(c.id, p.key)} label={`${p.label} for ${c.name}`} />
          </label>
        ))}
      </div>
      <AnimatePresence initial={false}>
        {setup && (
          <motion.div className="m5-setup" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            <ol>
              {c.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <div className="m5-code">
              <div>
                <span>{c.file}</span>
                <button onClick={() => copy(c.snippet, c.id)}>
                  {copied === c.id ? <Check size={13} /> : <Copy size={13} />} {copied === c.id ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre>{c.snippet}</pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="m5-client-a">
        {on || c.status === 'reauth' ? (
          <button className="m5-btn m5-btn-danger" onClick={() => demo.connect.revoke(c.id)}>
            <Unplug size={14} /> Revoke
          </button>
        ) : (
          <button className="m5-btn m5-btn-primary" onClick={() => demo.connect.connect(c.id)} disabled={c.status === 'pending'}>
            {c.status === 'pending' ? <LoaderCircle size={14} className="m5-spin" /> : <Plug size={14} />} {c.status === 'pending' ? 'Waiting…' : 'Connect'}
          </button>
        )}
        <button className="m5-btn m5-btn-ghost" onClick={() => setSetup((v) => !v)} aria-expanded={setup}>
          Setup <ChevronDown size={14} className="m5-chev" data-open={setup} />
        </button>
      </div>
    </motion.article>
  );
}

/* ----------------------------------------------------------------- timeline */

function Timeline({ demo }: { demo: McpDemo }) {
  return (
    <section className="m5-card" aria-labelledby="m5-th">
      <div className="m5-card-h">
        <h2 id="m5-th">
          <ActivityIcon size={17} /> Activity
        </h2>
        <span>What connected AIs did on your account</span>
      </div>
      <ol className="m5-tl">
        <AnimatePresence initial={false}>
          {demo.activity.map((a) => (
            <motion.li key={a.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
              <time>{a.time}</time>
              <span className="m5-tl-dot" data-r={a.result} />
              <Mono actor={a.actor} size={28} />
              <div>
                <span className="m5-tl-t">
                  <b>{ACTOR_NAMES[a.actor]}</b> <code>{a.action}</code>
                </span>
                <span className="m5-tl-d">{a.detail}</span>
              </div>
              <span className="m5-res" data-r={a.result}>
                {a.result === 'ok' ? 'Done' : a.result === 'denied' ? 'Blocked' : 'Failed'}
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
}

function Queue({ demo, onOpen }: { demo: McpDemo; onOpen: () => void }) {
  const pending = demo.chat.pending;
  const prints = demo.chat.items.filter((i): i is Extract<ChatItem, { kind: 'print' }> => i.kind === 'print');
  const live = [...prints].reverse().find((p) => p.stage < 3);
  const last = prints[prints.length - 1];
  return (
    <section className="m5-card" aria-labelledby="m5-qh">
      <div className="m5-card-h">
        <h2 id="m5-qh">
          <Printer size={17} /> Print queue
        </h2>
      </div>
      {pending ? (
        <div className="m5-q">
          <A4Page doc={pending.doc} width={56} />
          <div>
            <b>{pending.doc.code} needs your OK</b>
            <span>
              {pending.copies} {pending.copies === 1 ? 'copy' : 'copies'} · {PRINTERS[pending.printer]} · via phone
            </span>
            <div className="m5-q-a">
              <button className="m5-btn m5-btn-primary" onClick={() => demo.chat.approve(pending.id)}>
                <Check size={14} /> Approve
              </button>
              <button className="m5-btn" onClick={onOpen}>
                Review
              </button>
            </div>
          </div>
        </div>
      ) : live ? (
        <PrintSteps it={live} />
      ) : (
        <p className="m5-empty">{last ? `Last job: ${last.doc.code}, printed.` : 'Nothing waiting. Jobs from any AI show up here first.'}</p>
      )}
    </section>
  );
}

function Quick({ onAsk, busy }: { onAsk: (p: string) => void; busy: boolean }) {
  return (
    <section className="m5-card" aria-labelledby="m5-kh">
      <div className="m5-card-h">
        <h2 id="m5-kh">
          <Zap size={17} /> Quick actions
        </h2>
      </div>
      <div className="m5-quick">
        {SUGGESTIONS.map((s) => (
          <button key={s.id} onClick={() => onAsk(s.prompt)} disabled={busy}>
            <SuggestIcon icon={s.icon} size={16} />
            {s.label}
          </button>
        ))}
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------- chat */

function Chat({ demo, onClose, sheet }: { demo: McpDemo; onClose: () => void; sheet?: boolean }) {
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
    <div className="m5-chat">
      <header className="m5-chat-h">
        {sheet && <span className="m5-grab" aria-hidden="true" />}
        <span className="m5-peek-i">
          <Bot size={18} />
        </span>
        <div>
          <b>Seznik Assistant</b>
          <span>Same tools as your connected AIs</span>
        </div>
        <button className="m5-x" onClick={onClose} aria-label="Close assistant">
          <X size={18} />
        </button>
      </header>
      <div className="m5-msgs" ref={ref}>
        {items.length === 0 ? (
          <div className="m5-chat-empty">
            <b>Ask for any page</b>
            <span>It is made in your account and shown here. Printing waits for your OK.</span>
            {SUGGESTIONS.slice(0, 4).map((s) => (
              <button key={s.id} onClick={() => submit(s.prompt)}>
                <SuggestIcon icon={s.icon} size={15} /> {s.prompt}
              </button>
            ))}
          </div>
        ) : (
          items.map((it) => (
            <motion.div key={it.id} initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}>
              <Msg it={it} demo={demo} />
            </motion.div>
          ))
        )}
        {thinking && (
          <div className="m5-typing" aria-label="Assistant is typing">
            <i />
            <i />
            <i />
          </div>
        )}
      </div>
      <form
        className="m5-compose"
        onSubmit={(e) => {
          e.preventDefault();
          submit(draft);
        }}
      >
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Message the assistant" aria-label="Message" />
        <button type="submit" aria-label="Send" disabled={busy || !draft.trim()}>
          {busy ? <LoaderCircle size={17} className="m5-spin" /> : <ArrowUp size={17} />}
        </button>
      </form>
    </div>
  );
}

function Msg({ it, demo }: { it: ChatItem; demo: McpDemo }) {
  switch (it.kind) {
    case 'user':
      return <p className="m5-me">{it.text}</p>;
    case 'assistant':
      return (
        <p className="m5-ai">
          {it.text.slice(0, it.shown)}
          {it.shown < it.text.length && <span className="m5-caret" />}
        </p>
      );
    case 'tool':
      return (
        <div className="m5-tool" data-status={it.status}>
          <div className="m5-tool-h">
            {it.status === 'running' ? <LoaderCircle size={15} className="m5-spin" /> : <ToolIcon tool={it.tool} size={15} />}
            <b>{it.status === 'running' ? it.running : it.title}</b>
            <code>{it.tool}</code>
          </div>
          {it.status === 'done' && it.result.type === 'doc' && (
            <div className="m5-tool-doc">
              <A4Page doc={it.result.doc} width={52} />
              <div>
                <b>{it.result.doc.code}</b>
                <span>{it.result.doc.subtitle}</span>
              </div>
            </div>
          )}
          {it.status === 'done' && it.result.type === 'docs' && (
            <div className="m5-tool-docs">
              {it.result.docs.map((d) => (
                <span key={d.id}>
                  <b>{d.code}</b> {d.date} · {d.amount}
                </span>
              ))}
              <span className="m5-tool-total">Total {it.result.total}</span>
            </div>
          )}
          {it.status === 'done' && it.result.type === 'status' && (
            <div className="m5-tool-docs">
              <span>
                Phone online · {PRINTER_STATUS.printer} on {PRINTER_STATUS.link}
              </span>
              <span>
                Battery {PRINTER_STATUS.battery}% · paper {PRINTER_STATUS.paper.toLowerCase()}
              </span>
            </div>
          )}
        </div>
      );
    case 'approval':
      if (it.state === 'approved' || it.state === 'cancelled') {
        return (
          <p className="m5-sys">
            {it.state === 'approved' ? <Check size={13} /> : <X size={13} />}
            {it.state === 'approved' ? `Approved ${it.copies} × ${it.doc.code} on ${PRINTERS[it.printer]}` : 'Print cancelled'}
          </p>
        );
      }
      return (
        <div className="m5-approve">
          <b>
            Print {it.copies} {it.copies === 1 ? 'copy' : 'copies'} on {PRINTERS[it.printer]} via your phone?
          </b>
          <span>{PHONE_NAME} will print {it.doc.code}.</span>
          {it.state === 'editing' && (
            <div className="m5-approve-edit">
              <label>
                Copies
                <input type="number" min={1} max={20} value={it.copies} onChange={(e) => demo.chat.setCopies(it.id, Number(e.target.value) || 1)} />
              </label>
              <div className="m5-seg">
                {(Object.keys(PRINTERS) as PrinterId[]).map((p) => (
                  <button key={p} aria-pressed={it.printer === p} onClick={() => demo.chat.setPrinter(it.id, p)}>
                    {PRINTERS[p]}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="m5-approve-a">
            <button className="m5-btn m5-btn-primary" onClick={() => demo.chat.approve(it.id)}>
              <Check size={14} /> Approve
            </button>
            <button className="m5-btn" aria-pressed={it.state === 'editing'} onClick={() => demo.chat.edit(it.id)}>
              Edit
            </button>
            <button className="m5-btn m5-btn-ghost" onClick={() => demo.chat.cancel(it.id)}>
              Cancel
            </button>
          </div>
        </div>
      );
    case 'print':
      return <PrintSteps it={it} />;
  }
}

function PrintSteps({ it }: { it: Extract<ChatItem, { kind: 'print' }> }) {
  const total = it.copies * it.doc.pages;
  return (
    <div className="m5-print" data-done={it.stage === 3}>
      <div className="m5-print-h">
        <b>
          {it.stage === 3 ? 'Printed' : 'Printing'} {it.doc.code}
        </b>
        <span>
          {it.copies} × · {PRINTERS[it.printer]}
        </span>
      </div>
      <ol>
        {PRINT_STAGES.map((s, i) => (
          <li key={s} data-on={i <= it.stage} data-now={i === it.stage && it.stage < 3}>
            <motion.i animate={{ scaleX: i < it.stage || it.stage === 3 ? 1 : i === it.stage ? 0.5 : 0 }} />
            <span>{i === 2 && it.stage === 2 ? `Page ${it.page}/${total}` : s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
