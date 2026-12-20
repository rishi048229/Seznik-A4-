/**
 * MCP lab V1: WORKSPACE. Classic three panes.
 *   left    conversations, connected AIs at a glance, printer status
 *   middle  the assistant chat (tool cards, approval, print progress)
 *   right   inspector with tabs: live A4 preview, Connect your AI, Activity
 * Phones get a bottom tab bar (Chat, Preview, Connect, Activity) and the left pane as a drawer.
 */
import { useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowUp,
  Check,
  Copy,
  Eye,
  History,
  KeyRound,
  LoaderCircle,
  Menu,
  MessageSquare,
  Minus,
  Pencil,
  Plug,
  Plus,
  Printer,
  RotateCw,
  ScrollText,
  Smartphone,
  Unplug,
  X,
} from 'lucide-react';

import './v1.css';
import { A4Page, Mono, StatusText, SuggestIcon, Switch, ToolIcon, useCopy, useMcpDemo, useNarrow, useStickToBottom, type ChatItem, type McpDemo } from './kit';
import { ACTOR_NAMES, CONVERSATIONS, MCP_URL, PERMS, PHONE_NAME, PRINTERS, PRINTER_STATUS, PRINT_STAGES, SUGGESTIONS, type McpVariantProps, type PrinterId } from './shared';

type Tab = 'chat' | 'preview' | 'connect' | 'activity';

const ease = [0.22, 1, 0.36, 1] as const;

export default function V1Workspace({ dark, reducedMotion, seed }: McpVariantProps) {
  const demo = useMcpDemo({ seed, reduced: reducedMotion });
  const narrow = useNarrow(900);
  const [tab, setTab] = useState<Tab>('preview');
  const [mobileTab, setMobileTab] = useState<Tab>('chat');
  const [drawer, setDrawer] = useState(false);

  const showDoc = (id: string) => {
    demo.docs.setFocus(id);
    if (narrow) setMobileTab('preview');
    else setTab('preview');
  };

  const inspectorTab = narrow ? mobileTab : tab;

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'} transition={{ duration: 0.32, ease }}>
      <div className="m1-root" data-dark={dark}>
        {(!narrow || drawer) && (
          <Sidebar demo={demo} narrow={narrow} onClose={() => setDrawer(false)} onConnect={() => (narrow ? (setMobileTab('connect'), setDrawer(false)) : setTab('connect'))} />
        )}

        {narrow && (
          <header className="m1-mtop">
            <button className="m1-iconbtn" aria-label="Conversations" onClick={() => setDrawer(true)}>
              <Menu size={18} />
            </button>
            <div className="m1-mtop-t">
              <b>Seznik Assistant</b>
              <span>
                <i className="m1-dot" /> A4 HD via phone
              </span>
            </div>
            <button className="m1-iconbtn" aria-label="New chat">
              <Plus size={18} />
            </button>
          </header>
        )}

        {(!narrow || mobileTab === 'chat') && <ChatPane demo={demo} onPreview={showDoc} narrow={narrow} />}

        {(!narrow || mobileTab !== 'chat') && (
          <aside className="m1-insp" aria-label="Inspector">
            {!narrow && (
              <div className="m1-tabs" role="tablist">
                {(['preview', 'connect', 'activity'] as const).map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
                    {tab === t && <motion.span layoutId="m1-tab" className="m1-tab-ink" />}
                    <span>{t === 'preview' ? 'Preview' : t === 'connect' ? 'Connect your AI' : 'Activity'}</span>
                  </button>
                ))}
              </div>
            )}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={inspectorTab} className="m1-insp-body" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
                {inspectorTab === 'preview' && <PreviewPane demo={demo} />}
                {inspectorTab === 'connect' && <ConnectPane demo={demo} />}
                {inspectorTab === 'activity' && <ActivityPane demo={demo} />}
              </motion.div>
            </AnimatePresence>
          </aside>
        )}

        {narrow && (
          <nav className="m1-mtabs" aria-label="Sections">
            {(
              [
                ['chat', 'Chat', MessageSquare],
                ['preview', 'Preview', Eye],
                ['connect', 'Connect', Plug],
                ['activity', 'Activity', ScrollText],
              ] as const
            ).map(([id, label, I]) => (
              <button key={id} aria-current={mobileTab === id ? 'page' : undefined} onClick={() => setMobileTab(id)}>
                <I size={19} />
                <span>{label}</span>
                {id === 'chat' && demo.chat.pending && mobileTab !== 'chat' && <i className="m1-badge" />}
              </button>
            ))}
          </nav>
        )}

        <AnimatePresence>
          {demo.notice && (
            <motion.div className="m1-toast" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
              <Check size={15} /> {demo.notice}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

/* --------------------------------------------------------------- sidebar */

function Sidebar({ demo, narrow, onClose, onConnect }: { demo: McpDemo; narrow: boolean; onClose: () => void; onConnect: () => void }) {
  const body = (
    <div className="m1-side">
      <div className="m1-brand">
        <span className="m1-logo">S</span>
        <div>
          <b>Seznik Assistant</b>
          <span>MCP · 7 tools</span>
        </div>
        {narrow && (
          <button className="m1-iconbtn" aria-label="Close" onClick={onClose} style={{ marginLeft: 'auto' }}>
            <X size={18} />
          </button>
        )}
      </div>
      <button className="m1-new">
        <Plus size={16} /> New chat
      </button>
      <div className="m1-side-h">
        <History size={13} /> Recent
      </div>
      <ul className="m1-convs">
        {CONVERSATIONS.map((c) => (
          <li key={c.id}>
            <button aria-current={c.live ? 'true' : undefined}>
              <span>{c.title}</span>
              <time>{c.when}</time>
            </button>
          </li>
        ))}
      </ul>
      <div className="m1-side-h">
        <Plug size={13} /> Connected AIs
      </div>
      <ul className="m1-ais">
        {demo.connect.clients.map((c) => (
          <li key={c.id}>
            <Mono actor={c.id} size={26} />
            <span className="m1-ai-n">{c.name}</span>
            <span className="m1-ai-s" data-s={c.status}>
              <i />
              {c.status === 'connected' ? 'On' : c.status === 'off' ? 'Off' : c.status === 'pending' ? '…' : 'Re-auth'}
            </span>
          </li>
        ))}
      </ul>
      <button className="m1-link" onClick={onConnect}>
        Manage connections →
      </button>
      <div className="m1-printer">
        <Printer size={18} />
        <div>
          <b>{PRINTER_STATUS.printer} · ready</b>
          <span>
            via {PHONE_NAME} · {PRINTER_STATUS.battery}%
          </span>
        </div>
        <i className="m1-dot" />
      </div>
    </div>
  );
  if (!narrow) return body;
  return (
    <div className="m1-drawer" data-mcp-modal onClick={onClose}>
      <motion.div className="m1-drawer-in" initial={{ x: -300 }} animate={{ x: 0 }} onClick={(e) => e.stopPropagation()}>
        {body}
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ chat */

function ChatPane({ demo, onPreview, narrow }: { demo: McpDemo; onPreview: (id: string) => void; narrow: boolean }) {
  const { items, thinking, busy, send } = demo.chat;
  const scroller = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState('');
  useStickToBottom(scroller, items.map((i) => (i.kind === 'assistant' ? i.shown : i.kind === 'print' ? i.stage * 10 + i.page : i.kind === 'approval' ? i.state : i.id)).join() + thinking);

  const submit = (text: string) => {
    if (busy || !text.trim()) return;
    send(text);
    setDraft('');
  };

  return (
    <main className="m1-chat">
      {!narrow && (
        <header className="m1-chat-h">
          <div>
            <h1>{items.length ? 'Sharma Traders invoice' : 'New chat'}</h1>
            <span>Seznik Assistant uses the same tools as your connected AIs</span>
          </div>
          <span className="m1-pill">
            <i className="m1-dot" /> Printer ready
          </span>
        </header>
      )}
      <div className="m1-scroll" ref={scroller}>
        {items.length === 0 ? (
          <Empty onPick={submit} />
        ) : (
          <div className="m1-thread">
            {items.map((it) => (
              <motion.div key={it.id} layout="position" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Item it={it} demo={demo} onPreview={onPreview} />
              </motion.div>
            ))}
            <AnimatePresence>
              {thinking && (
                <motion.div className="m1-row" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <Mono actor="assistant" size={28} />
                  <div className="m1-typing" aria-label="Assistant is thinking">
                    <i />
                    <i />
                    <i />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
      <div className="m1-compose">
        {items.length > 0 && (
          <div className="m1-chips" aria-label="Quick actions">
            {SUGGESTIONS.slice(1, 5).map((s) => (
              <button key={s.id} onClick={() => submit(s.prompt)} disabled={busy}>
                <SuggestIcon icon={s.icon} size={14} /> {s.label}
              </button>
            ))}
          </div>
        )}
        <form
          className="m1-input"
          onSubmit={(e) => {
            e.preventDefault();
            submit(draft);
          }}
        >
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask for a bill, form, label sheet…" aria-label="Message" />
          <button type="submit" aria-label="Send" disabled={busy || !draft.trim()}>
            {busy ? <LoaderCircle size={18} className="m1-spin" /> : <ArrowUp size={18} />}
          </button>
        </form>
      </div>
    </main>
  );
}

function Empty({ onPick }: { onPick: (t: string) => void }) {
  return (
    <div className="m1-empty">
      <motion.div className="m1-empty-mark" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        S
      </motion.div>
      <h2>What should we print today?</h2>
      <p>Ask in plain words. The assistant makes the page, shows it, and asks before anything prints.</p>
      <div className="m1-suggest">
        {SUGGESTIONS.map((s, i) => (
          <motion.button key={s.id} onClick={() => onPick(s.prompt)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
            <span className="m1-suggest-i">
              <SuggestIcon icon={s.icon} size={17} />
            </span>
            <b>{s.label}</b>
            <span>{s.prompt}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

function Item({ it, demo, onPreview }: { it: ChatItem; demo: McpDemo; onPreview: (id: string) => void }) {
  switch (it.kind) {
    case 'user':
      return (
        <div className="m1-row m1-row-me">
          <p className="m1-bubble-me">{it.text}</p>
        </div>
      );
    case 'assistant':
      return (
        <div className="m1-row">
          <Mono actor="assistant" size={28} />
          <p className="m1-say">
            {it.text.slice(0, it.shown)}
            {it.shown < it.text.length && <span className="m1-caret" />}
          </p>
        </div>
      );
    case 'tool':
      return (
        <div className="m1-row m1-row-card">
          <div className="m1-tool" data-status={it.status}>
            <div className="m1-tool-h">
              <span className="m1-tool-i">
                <ToolIcon tool={it.tool} />
              </span>
              <div className="m1-tool-t">
                <b>{it.status === 'running' ? it.running : it.title}</b>
                <code>{it.tool}</code>
              </div>
              {it.status === 'running' ? <LoaderCircle size={17} className="m1-spin" /> : <Check size={17} className="m1-ok" />}
            </div>
            {it.status === 'done' && it.result.type === 'doc' && (
              <motion.div className="m1-tool-doc" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                <A4Page doc={it.result.doc} width={62} />
                <div>
                  <b>{it.result.doc.code}</b>
                  <span>{it.result.doc.title}</span>
                  <span className="m1-dim">
                    {it.result.doc.subtitle} · {it.result.doc.pages} {it.result.doc.pages === 1 ? 'page' : 'pages'}
                  </span>
                  <button className="m1-mini" onClick={() => onPreview(it.result.type === 'doc' ? it.result.doc.id : '')}>
                    <Eye size={14} /> Preview
                  </button>
                </div>
              </motion.div>
            )}
            {it.status === 'done' && it.result.type === 'docs' && (
              <motion.ul className="m1-found" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                {it.result.docs.map((d) => (
                  <li key={d.id}>
                    <A4Page doc={d} width={22} />
                    <b>{d.code}</b>
                    <span>{d.date}</span>
                    <em>{d.amount}</em>
                  </li>
                ))}
                <li className="m1-found-total">
                  <span>Total</span>
                  <em>{it.result.total}</em>
                </li>
              </motion.ul>
            )}
            {it.status === 'done' && it.result.type === 'status' && <StatusGrid />}
          </div>
        </div>
      );
    case 'approval':
      return <Approval it={it} demo={demo} />;
    case 'print':
      return <PrintCard it={it} />;
  }
}

function StatusGrid() {
  return (
    <dl className="m1-status">
      <dt>Phone</dt>
      <dd>{PRINTER_STATUS.phone} · online</dd>
      <dt>Printer</dt>
      <dd>
        {PRINTER_STATUS.printer} · {PRINTER_STATUS.link}
      </dd>
      <dt>Battery</dt>
      <dd>{PRINTER_STATUS.battery}%</dd>
      <dt>Paper</dt>
      <dd>{PRINTER_STATUS.paper}</dd>
    </dl>
  );
}

function Approval({ it, demo }: { it: Extract<ChatItem, { kind: 'approval' }>; demo: McpDemo }) {
  const c = it.copies === 1 ? 'copy' : 'copies';
  if (it.state === 'approved' || it.state === 'cancelled') {
    return (
      <div className="m1-row m1-row-card">
        <div className="m1-decided" data-state={it.state}>
          {it.state === 'approved' ? <Check size={14} /> : <X size={14} />}
          {it.state === 'approved' ? `You approved: ${it.copies} ${c} of ${it.doc.code} on ${PRINTERS[it.printer]}` : `Print cancelled · ${it.doc.code} saved`}
        </div>
      </div>
    );
  }
  return (
    <div className="m1-row m1-row-card">
      <motion.div className="m1-approve" initial={{ scale: 0.97 }} animate={{ scale: 1 }}>
        <div className="m1-approve-h">
          <span className="m1-approve-i">
            <Printer size={18} />
          </span>
          <div>
            <b>
              Print {it.copies} {c} on {PRINTERS[it.printer]} via your phone?
            </b>
            <span>
              {PHONE_NAME} will receive {it.doc.code} and print it. Nothing prints until you approve.
            </span>
          </div>
        </div>
        <AnimatePresence initial={false}>
          {it.state === 'editing' && (
            <motion.div className="m1-edit" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
              <div className="m1-edit-row">
                <span>Copies</span>
                <div className="m1-step">
                  <button aria-label="Fewer copies" onClick={() => demo.chat.setCopies(it.id, it.copies - 1)}>
                    <Minus size={14} />
                  </button>
                  <output>{it.copies}</output>
                  <button aria-label="More copies" onClick={() => demo.chat.setCopies(it.id, it.copies + 1)}>
                    <Plus size={14} />
                  </button>
                </div>
              </div>
              <div className="m1-edit-row">
                <span>Printer</span>
                <div className="m1-seg">
                  {(Object.keys(PRINTERS) as PrinterId[]).map((p) => (
                    <button key={p} aria-pressed={it.printer === p} onClick={() => demo.chat.setPrinter(it.id, p)}>
                      {PRINTERS[p]}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="m1-approve-a">
          <button className="m1-btn m1-btn-primary" onClick={() => demo.chat.approve(it.id)}>
            <Check size={16} /> Approve
          </button>
          <button className="m1-btn" aria-pressed={it.state === 'editing'} onClick={() => demo.chat.edit(it.id)}>
            <Pencil size={15} /> Edit
          </button>
          <button className="m1-btn m1-btn-ghost" onClick={() => demo.chat.cancel(it.id)}>
            Cancel
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function PrintCard({ it }: { it: Extract<ChatItem, { kind: 'print' }> }) {
  const total = it.copies * it.doc.pages;
  const pct = it.stage === 3 ? 100 : it.stage === 2 ? 40 + (50 * it.page) / total : it.stage === 1 ? 25 : 8;
  return (
    <div className="m1-row m1-row-card">
      <div className="m1-print" data-done={it.stage === 3}>
        <div className="m1-print-h">
          {it.stage === 3 ? <Check size={17} className="m1-ok" /> : <Printer size={17} />}
          <b>
            {it.stage === 3 ? 'Printed' : 'Printing'} {it.doc.code}
          </b>
          <span>
            {it.copies} × · {PRINTERS[it.printer]}
          </span>
        </div>
        <div className="m1-bar">
          <motion.i animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} />
        </div>
        <ol className="m1-stages">
          {PRINT_STAGES.map((s, i) => (
            <li key={s} data-on={i <= it.stage} data-now={i === it.stage && it.stage < 3}>
              <i>{i < it.stage || it.stage === 3 ? <Check size={10} strokeWidth={3} /> : null}</i>
              {i === 2 && it.stage === 2 ? `Page ${it.page} of ${total}` : s}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- inspector */

function PreviewPane({ demo }: { demo: McpDemo }) {
  const doc = demo.docs.focusDoc;
  if (!doc) {
    return (
      <div className="m1-noprev">
        <div className="m1-noprev-sheet" />
        <b>No page yet</b>
        <span>Pages the assistant makes show up here, full size, before they print.</span>
      </div>
    );
  }
  return (
    <div className="m1-prev">
      <div className="m1-prev-meta">
        <b>{doc.code}</b>
        <span>{doc.title}</span>
      </div>
      <div className="m1-prev-stage">
        <AnimatePresence mode="popLayout">
          <motion.div key={doc.id} initial={{ opacity: 0, y: 24, rotate: -1.5 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -16 }}>
            <A4Page doc={doc} width={292} className="m1-prev-page" />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="m1-prev-actions">
        <button className="m1-btn m1-btn-primary" onClick={() => demo.chat.pending && demo.chat.approve(demo.chat.pending.id)} disabled={demo.chat.pending?.doc.id !== doc.id}>
          <Printer size={15} /> {demo.chat.pending?.doc.id === doc.id ? 'Approve print' : 'Printed'}
        </button>
        <button className="m1-btn">Open in Studio</button>
      </div>
      {demo.docs.sheets.length > 1 && (
        <div className="m1-strip" aria-label="Pages in this chat">
          {demo.docs.sheets.map((d) => (
            <button key={d.id} aria-pressed={d.id === doc.id} onClick={() => demo.docs.setFocus(d.id)} aria-label={d.code}>
              <A4Page doc={d} width={44} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ConnectPane({ demo }: { demo: McpDemo }) {
  const { clients, selected, setSelected, togglePerm, connect, revoke, rotate, key } = demo.connect;
  const c = clients.find((x) => x.id === selected)!;
  const { copied, copy } = useCopy();
  return (
    <div className="m1-conn">
      <p className="m1-conn-lead">Let Claude, Gemini or Cursor make, find and print pages on your Seznik account.</p>
      <div className="m1-url">
        <code>{MCP_URL}</code>
        <button className="m1-mini" onClick={() => copy(MCP_URL, 'url')}>
          {copied === 'url' ? <Check size={14} /> : <Copy size={14} />} {copied === 'url' ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="m1-clients" role="tablist" aria-label="AI clients">
        {clients.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === selected} onClick={() => setSelected(x.id)}>
            <Mono actor={x.id} size={26} />
            <span>
              <b>{x.name}</b>
              <em data-s={x.status}>
                <StatusText status={x.status} />
              </em>
            </span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={c.id} className="m1-client" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <div className="m1-client-h">
            <div>
              <b>{c.where}</b>
              <span>
                {c.status === 'connected' ? `Last used ${c.lastSeen} · ${c.calls} calls today` : c.status === 'reauth' ? 'Key changed, sign in again' : c.file}
              </span>
            </div>
            {c.status === 'connected' || c.status === 'reauth' ? (
              <button className="m1-btn m1-btn-danger" onClick={() => revoke(c.id)}>
                <Unplug size={14} /> Revoke
              </button>
            ) : (
              <button className="m1-btn m1-btn-primary" onClick={() => connect(c.id)} disabled={c.status === 'pending'}>
                {c.status === 'pending' ? <LoaderCircle size={14} className="m1-spin" /> : <Plug size={14} />} Connect
              </button>
            )}
          </div>
          <ol className="m1-steps">
            {c.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <div className="m1-snip">
            <div className="m1-snip-h">
              <span>{c.file}</span>
              <button className="m1-mini" onClick={() => copy(c.snippet, c.id)}>
                {copied === c.id ? <Check size={14} /> : <Copy size={14} />} {copied === c.id ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre>{c.snippet}</pre>
          </div>
          <div className="m1-perms">
            <b>What {c.name} may do</b>
            {PERMS.map((p) => (
              <label key={p.key} className="m1-perm">
                <span>
                  {p.label}
                  <em>{p.hint}</em>
                </span>
                <Switch checked={c.perms[p.key]} onChange={() => togglePerm(c.id, p.key)} label={`${p.label} for ${c.name}`} />
              </label>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="m1-key">
        <KeyRound size={16} />
        <div>
          <b>Access key</b>
          <code>{key}</code>
        </div>
        <button className="m1-btn" onClick={rotate}>
          <RotateCw size={14} /> Rotate
        </button>
      </div>
    </div>
  );
}

function ActivityPane({ demo }: { demo: McpDemo }) {
  return (
    <div className="m1-act">
      <div className="m1-act-h">
        <b>What your AIs did</b>
        <span>Today</span>
      </div>
      <ul>
        <AnimatePresence initial={false}>
          {demo.activity.map((a) => (
            <motion.li key={a.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
              <time>{a.time}</time>
              <Mono actor={a.actor} size={26} />
              <div>
                <span className="m1-act-who">
                  {ACTOR_NAMES[a.actor]} <code>{a.action}</code>
                </span>
                <span className="m1-act-d">{a.detail}</span>
              </div>
              <em data-r={a.result}>{a.result === 'ok' ? 'Done' : a.result === 'denied' ? 'Blocked' : 'Failed'}</em>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <div className="m1-act-foot">
        <Smartphone size={14} /> Every print is also confirmed on your phone.
      </div>
    </div>
  );
}
