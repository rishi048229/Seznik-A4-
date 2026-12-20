/**
 * MCP lab V3: COMMAND. Minimal single column, keyboard first.
 *   - the composer is a command bar at the top; Ctrl K opens a palette of actions (new invoice, connect Cursor…)
 *   - the latest turn is expanded: prompt as a heading, tool calls as compact monospace steps that expand,
 *     the answer, then the approval as a key-hint row and a text progress bar while printing
 *   - earlier turns collapse to one line each; Connections and Activity are quiet sections in the same column
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ChevronRight, Command, Copy, CornerDownLeft, LoaderCircle, Plug, RotateCw, Search, Unplug } from 'lucide-react';

import './v3.css';
import { A4Page, Mono, StatusText, SuggestIcon, Switch, ToolIcon, useCopy, useMcpDemo, type ChatItem, type McpDemo } from './kit';
import { ACTOR_MONO, MCP_URL, PERMS, PRINTERS, PRINTER_STATUS, PRINT_STAGES, SUGGESTIONS, type ClientId, type McpVariantProps, type PrinterId } from './shared';

type Turn = { id: string; items: ChatItem[] };

function toTurns(items: ChatItem[]): Turn[] {
  const turns: Turn[] = [];
  for (const it of items) {
    if (it.kind === 'user' || turns.length === 0) turns.push({ id: it.id, items: [it] });
    else turns[turns.length - 1].items.push(it);
  }
  return turns;
}

export default function V3Command({ dark, reducedMotion, seed }: McpVariantProps) {
  const demo = useMcpDemo({ seed, reduced: reducedMotion });
  const [palette, setPalette] = useState(false);
  const [draft, setDraft] = useState('');
  const turns = useMemo(() => toTurns(demo.chat.items), [demo.chat.items]);
  const latest = turns[turns.length - 1];
  const earlier = turns.slice(0, -1);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const run = (text: string) => {
    if (demo.chat.busy || !text.trim()) return;
    demo.chat.send(text);
    setDraft('');
    rootRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'} transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}>
      <div className="m3-root" data-dark={dark} ref={rootRef}>
        <header className="m3-bar">
          <div className="m3-col m3-bar-in">
            <div className="m3-mark">
              <b>seznik</b>
              <span>/ assistant</span>
            </div>
            <nav className="m3-nav" aria-label="Sections">
              <button onClick={() => jump('m3-thread')}>Thread</button>
              <button onClick={() => jump('m3-conn')}>Connections</button>
              <button onClick={() => jump('m3-act')}>Activity</button>
            </nav>
            <button className="m3-k" onClick={() => setPalette(true)} aria-label="Open command palette">
              <Command size={13} /> K
            </button>
          </div>
        </header>

        <main className="m3-col m3-main">
          <form
            className="m3-cmd"
            onSubmit={(e) => {
              e.preventDefault();
              run(draft);
            }}
          >
            <span className="m3-cmd-p" aria-hidden="true">
              ›
            </span>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Make, find or print a page…" aria-label="Message" />
            {demo.chat.busy ? (
              <span className="m3-cmd-busy">
                <LoaderCircle size={14} className="m3-spin" /> working
              </span>
            ) : (
              <button type="submit" className="m3-cmd-go" disabled={!draft.trim()}>
                run <CornerDownLeft size={13} />
              </button>
            )}
          </form>
          <div className="m3-status">
            <span>
              <i className="m3-dot" /> {PRINTER_STATUS.printer} · {PRINTER_STATUS.battery}% · via phone
            </span>
            <span>
              {demo.connect.clients.filter((c) => c.status === 'connected').length} AIs connected
            </span>
            <span>7 tools</span>
          </div>

          <section id="m3-thread" className="m3-sect">
            {!latest ? (
              <div className="m3-try">
                <h2 className="m3-label">Try</h2>
                <ul>
                  {SUGGESTIONS.map((s, i) => (
                    <motion.li key={s.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
                      <button onClick={() => run(s.prompt)}>
                        <SuggestIcon icon={s.icon} size={15} />
                        <span>{s.prompt}</span>
                        <CornerDownLeft size={13} className="m3-try-k" />
                      </button>
                    </motion.li>
                  ))}
                </ul>
                <p className="m3-hint">
                  Or press <kbd>Ctrl</kbd> <kbd>K</kbd> for every action.
                </p>
              </div>
            ) : (
              <>
                <h2 className="m3-label">Now</h2>
                <TurnView key={latest.id} turn={latest} demo={demo} thinking={demo.chat.thinking} />
                {earlier.length > 0 && (
                  <div className="m3-earlier">
                    <h2 className="m3-label">Earlier</h2>
                    {[...earlier].reverse().map((t) => (
                      <Earlier key={t.id} turn={t} demo={demo} />
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          <Connections demo={demo} />
          <ActivityLog demo={demo} />
        </main>

        <AnimatePresence>{palette && <Palette demo={demo} onClose={() => setPalette(false)} onRun={run} onJump={jump} />}</AnimatePresence>
        <AnimatePresence>
          {demo.notice && (
            <motion.div className="m3-toast" role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {demo.notice}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

/* ------------------------------------------------------------------- turns */

function TurnView({ turn, demo, thinking }: { turn: Turn; demo: McpDemo; thinking: boolean }) {
  const [user, ...rest] = turn.items;
  return (
    <motion.article className="m3-turn" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      {user.kind === 'user' && <h3 className="m3-q">{user.text}</h3>}
      <div className="m3-steps">
        {rest.map((it) => (
          <motion.div key={it.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Step it={it} demo={demo} />
          </motion.div>
        ))}
        {thinking && (
          <div className="m3-thinking">
            <span className="m3-shimmer">thinking</span>
          </div>
        )}
      </div>
    </motion.article>
  );
}

function Step({ it, demo }: { it: ChatItem; demo: McpDemo }) {
  const [open, setOpen] = useState(true);
  switch (it.kind) {
    case 'user':
      return null;
    case 'assistant':
      return (
        <p className="m3-a">
          {it.text.slice(0, it.shown)}
          {it.shown < it.text.length && <span className="m3-caret">▍</span>}
        </p>
      );
    case 'tool':
      return (
        <div className="m3-tool" data-status={it.status}>
          <button className="m3-tool-row" onClick={() => setOpen((v) => !v)} aria-expanded={open} disabled={it.status === 'running'}>
            <span className="m3-tool-s">{it.status === 'running' ? <LoaderCircle size={13} className="m3-spin" /> : '✓'}</span>
            <code>{it.tool}</code>
            <span className="m3-tool-t">{it.status === 'running' ? it.running : it.title}</span>
            {it.status === 'done' && <ChevronRight size={14} className="m3-chev" data-open={open} />}
          </button>
          <AnimatePresence initial={false}>
            {it.status === 'done' && open && (
              <motion.div className="m3-tool-out" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                {it.result.type === 'doc' && (
                  <div className="m3-doc">
                    <A4Page doc={it.result.doc} width={86} />
                    <dl>
                      <dt>id</dt>
                      <dd>{it.result.doc.code}</dd>
                      <dt>title</dt>
                      <dd>{it.result.doc.title}</dd>
                      <dt>detail</dt>
                      <dd>{it.result.doc.subtitle}</dd>
                      <dt>pages</dt>
                      <dd>{it.result.doc.pages}</dd>
                    </dl>
                  </div>
                )}
                {it.result.type === 'docs' && (
                  <table className="m3-tbl">
                    <tbody>
                      {it.result.docs.map((d) => (
                        <tr key={d.id}>
                          <td>{d.code}</td>
                          <td>{d.date}</td>
                          <td>{d.amount}</td>
                        </tr>
                      ))}
                      <tr className="m3-tbl-t">
                        <td>total</td>
                        <td />
                        <td>{it.result.total}</td>
                      </tr>
                    </tbody>
                  </table>
                )}
                {it.result.type === 'status' && (
                  <table className="m3-tbl">
                    <tbody>
                      <tr>
                        <td>phone</td>
                        <td>{PRINTER_STATUS.phone}</td>
                      </tr>
                      <tr>
                        <td>printer</td>
                        <td>
                          {PRINTER_STATUS.printer} · {PRINTER_STATUS.link}
                        </td>
                      </tr>
                      <tr>
                        <td>battery</td>
                        <td>{PRINTER_STATUS.battery}%</td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    case 'approval':
      if (it.state === 'approved' || it.state === 'cancelled') {
        return (
          <div className="m3-done-line">
            {it.state === 'approved' ? '✓ approved' : '✗ cancelled'} · {it.copies} × {it.doc.code} · {PRINTERS[it.printer]}
          </div>
        );
      }
      return (
        <motion.div className="m3-ask" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
          <div className="m3-ask-q">
            <b>
              Print {it.copies} {it.copies === 1 ? 'copy' : 'copies'} on {PRINTERS[it.printer]} via your phone?
            </b>
            <span>{it.doc.code} goes to your phone, which prints it. Nothing prints until you approve.</span>
          </div>
          {it.state === 'editing' && (
            <div className="m3-ask-edit">
              <label>
                copies
                <input type="number" min={1} max={20} value={it.copies} onChange={(e) => demo.chat.setCopies(it.id, Number(e.target.value) || 1)} />
              </label>
              <label>
                printer
                <select value={it.printer} onChange={(e) => demo.chat.setPrinter(it.id, e.target.value as PrinterId)}>
                  {(Object.keys(PRINTERS) as PrinterId[]).map((p) => (
                    <option key={p} value={p}>
                      {PRINTERS[p]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <div className="m3-ask-a">
            <button className="m3-go" onClick={() => demo.chat.approve(it.id)}>
              Approve <kbd>↵</kbd>
            </button>
            <button onClick={() => demo.chat.edit(it.id)} aria-pressed={it.state === 'editing'}>
              Edit
            </button>
            <button onClick={() => demo.chat.cancel(it.id)}>Cancel</button>
          </div>
        </motion.div>
      );
    case 'print': {
      const total = it.copies * it.doc.pages;
      const cells = 20;
      const pct = it.stage === 3 ? 1 : it.stage === 2 ? 0.35 + (0.6 * it.page) / total : it.stage === 1 ? 0.2 : 0.06;
      const filled = Math.round(cells * pct);
      return (
        <div className="m3-print" data-done={it.stage === 3}>
          <code className="m3-print-bar" aria-hidden="true">
            [{'█'.repeat(filled)}
            <span>{'░'.repeat(cells - filled)}</span>]
          </code>
          <span>
            {it.stage === 2 ? `printing ${it.page}/${total}` : PRINT_STAGES[it.stage].toLowerCase()} · {it.doc.code} · {PRINTERS[it.printer]}
          </span>
          <ol className="m3-print-st" aria-label="Print status">
            {PRINT_STAGES.map((s, i) => (
              <li key={s} data-on={i <= it.stage}>
                {s}
              </li>
            ))}
          </ol>
        </div>
      );
    }
  }
}

function Earlier({ turn, demo }: { turn: Turn; demo: McpDemo }) {
  const [open, setOpen] = useState(false);
  const user = turn.items[0];
  const tool = turn.items.find((i): i is Extract<ChatItem, { kind: 'tool' }> => i.kind === 'tool');
  const printed = turn.items.some((i) => i.kind === 'print' && i.stage === 3);
  return (
    <div className="m3-early">
      <button className="m3-early-row" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <ChevronRight size={14} className="m3-chev" data-open={open} />
        <span className="m3-early-q">{user.kind === 'user' ? user.text : ''}</span>
        {tool && (
          <span className="m3-early-r">
            {tool.title}
            {printed ? ' · printed' : ''}
          </span>
        )}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            <div className="m3-steps m3-early-body">
              {turn.items.slice(1).map((it) => (
                <Step key={it.id} it={it} demo={demo} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------- connections */

function Connections({ demo }: { demo: McpDemo }) {
  const { clients, togglePerm, connect, revoke, rotate, key } = demo.connect;
  const [open, setOpen] = useState<ClientId | null>('cursor');
  const { copied, copy } = useCopy();
  return (
    <section id="m3-conn" className="m3-sect">
      <h2 className="m3-label">Connections</h2>
      <div className="m3-url">
        <span>server</span>
        <code>{MCP_URL}</code>
        <button onClick={() => copy(MCP_URL, 'url')}>{copied === 'url' ? 'copied' : <Copy size={13} />}</button>
      </div>
      <div className="m3-clients">
        {clients.map((c) => (
          <div key={c.id} className="m3-client" data-open={open === c.id}>
            <div className="m3-client-row">
              <button className="m3-client-name" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}>
                <ChevronRight size={14} className="m3-chev" data-open={open === c.id} />
                <Mono actor={c.id} size={24} />
                <b>{c.name}</b>
                <span className="m3-client-s" data-s={c.status}>
                  <StatusText status={c.status} />
                </span>
              </button>
              <div className="m3-perm-pills" aria-label={`${c.name} permissions`}>
                {PERMS.map((p) => (
                  <button key={p.key} aria-pressed={c.perms[p.key]} title={p.label} onClick={() => togglePerm(c.id, p.key)}>
                    {p.key}
                  </button>
                ))}
              </div>
              {c.status === 'connected' || c.status === 'reauth' ? (
                <button className="m3-act-btn m3-danger" onClick={() => revoke(c.id)} aria-label={`Revoke ${c.name}`}>
                  <Unplug size={13} /> revoke
                </button>
              ) : (
                <button className="m3-act-btn" onClick={() => connect(c.id)} disabled={c.status === 'pending'}>
                  {c.status === 'pending' ? <LoaderCircle size={13} className="m3-spin" /> : <Plug size={13} />} connect
                </button>
              )}
            </div>
            <AnimatePresence initial={false}>
              {open === c.id && (
                <motion.div className="m3-client-body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                  <ol>
                    {c.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                  <div className="m3-code">
                    <div>
                      <span>{c.file}</span>
                      <button onClick={() => copy(c.snippet, c.id)}>{copied === c.id ? 'copied' : 'copy'}</button>
                    </div>
                    <pre>{c.snippet}</pre>
                  </div>
                  <div className="m3-perm-list">
                    {PERMS.map((p) => (
                      <label key={p.key}>
                        <span>
                          {p.label} <em>{p.hint}</em>
                        </span>
                        <Switch checked={c.perms[p.key]} onChange={() => togglePerm(c.id, p.key)} label={`${p.label} for ${c.name}`} />
                      </label>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
      <div className="m3-url">
        <span>key</span>
        <code>{key}</code>
        <button onClick={rotate}>
          <RotateCw size={13} /> rotate
        </button>
      </div>
    </section>
  );
}

function ActivityLog({ demo }: { demo: McpDemo }) {
  return (
    <section id="m3-act" className="m3-sect">
      <h2 className="m3-label">Activity</h2>
      <ol className="m3-log">
        <AnimatePresence initial={false}>
          {demo.activity.map((a) => (
            <motion.li key={a.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <time>{a.time}</time>
              <span className="m3-log-who" data-actor={a.actor}>
                {ACTOR_MONO[a.actor]}
              </span>
              <code>{a.action}</code>
              <span className="m3-log-d">{a.detail}</span>
              <span className="m3-log-r" data-r={a.result}>
                {a.result}
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
}

/* ------------------------------------------------------------------ palette */

function Palette({ demo, onClose, onRun, onJump }: { demo: McpDemo; onClose: () => void; onRun: (t: string) => void; onJump: (id: string) => void }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const cmds = useMemo(
    () => [
      ...SUGGESTIONS.map((s) => ({ id: s.id, group: 'Ask', label: s.prompt, icon: <SuggestIcon icon={s.icon} size={15} />, run: () => onRun(s.prompt) })),
      ...demo.connect.clients
        .filter((c) => c.status !== 'connected')
        .map((c) => ({ id: `c-${c.id}`, group: 'Connections', label: `Connect ${c.name}`, icon: <Plug size={15} />, run: () => (demo.connect.connect(c.id), onJump('m3-conn')) })),
      { id: 'rot', group: 'Connections', label: 'Rotate access key', icon: <RotateCw size={15} />, run: () => demo.connect.rotate() },
      { id: 'act', group: 'Go to', label: 'Activity log', icon: <ToolIcon tool="search_documents" size={15} />, run: () => onJump('m3-act') },
    ],
    [demo.connect, onJump, onRun]
  );
  const list = cmds.filter((c) => c.label.toLowerCase().includes(q.toLowerCase()));
  const pick = (i: number) => {
    const c = list[i];
    if (!c) {
      if (q.trim()) onRun(q);
    } else c.run();
    onClose();
  };
  return (
    <motion.div className="m3-pal-bg" data-mcp-modal onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="m3-pal" role="dialog" aria-label="Command palette" onClick={(e) => e.stopPropagation()} initial={{ y: -12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: -12, scale: 0.98 }}>
        <div className="m3-pal-in">
          <Search size={16} />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') (e.preventDefault(), setSel((s) => Math.min(list.length - 1, s + 1)));
              else if (e.key === 'ArrowUp') (e.preventDefault(), setSel((s) => Math.max(0, s - 1)));
              else if (e.key === 'Enter') (e.preventDefault(), pick(sel));
              else if (e.key === 'Escape') onClose();
            }}
            placeholder="Type a command or a request…"
            aria-label="Command"
          />
          <kbd>esc</kbd>
        </div>
        <ul>
          {list.map((c, i) => (
            <li key={c.id}>
              {(i === 0 || list[i - 1].group !== c.group) && <span className="m3-pal-g">{c.group}</span>}
              <button data-sel={i === sel} onMouseEnter={() => setSel(i)} onClick={() => pick(i)}>
                {c.icon}
                <span>{c.label}</span>
                {i === sel && <CornerDownLeft size={13} />}
              </button>
            </li>
          ))}
          {list.length === 0 && (
            <li className="m3-pal-none">
              <button data-sel="true" onClick={() => pick(0)}>
                <CornerDownLeft size={15} /> Ask the assistant: “{q}”
              </button>
            </li>
          )}
        </ul>
      </motion.div>
    </motion.div>
  );
}
