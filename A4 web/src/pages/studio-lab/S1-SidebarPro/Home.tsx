import { ArrowRight, ArrowUp, Cloud, FileText, HardDrive, MessageSquareText, Phone, Printer, Receipt, ScanLine, Smartphone, Tags, CreditCard, Check, Plus, Ellipsis, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

import { GROUPS, JOBS, RECENT_DOCS, STATS, STORAGE, TOOLS, USER, type GroupId } from './data';
import { EASE, Kbd, Meter, Spark, inr, useS1 } from './ui';

const QUICK = [
  { key: 'invoice', label: 'New tax invoice', hint: 'GHS/25-26/144', icon: Receipt, kbd: 'N', main: true, page: 'bills' as const },
  { key: 'pdf', label: 'Print a file', hint: 'PDF, Word, photo', icon: FileText, kbd: 'P', page: 'create' as const },
  { key: 'scan', label: 'Scan & sign', hint: 'Phone camera', icon: ScanLine, kbd: 'S', page: 'create' as const },
  { key: 'tags', label: 'Price tags', hint: '24 per sheet', icon: Tags, page: 'create' as const },
  { key: 'cards', label: 'Visiting cards', hint: '10 per sheet', icon: CreditCard, page: 'create' as const },
  { key: 'ask', label: 'Ask Assistant', hint: 'Bills by chat', icon: Sparkles, kbd: 'A', page: 'create' as const },
];

const SPACES: GroupId[] = ['business', 'kids', 'study'];

const rise = (i: number) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, delay: 0.04 + i * 0.045, ease: EASE } });

export function HomePage() {
  const { go, toast } = useS1();
  const hue = (g: GroupId) => GROUPS.find((x) => x.id === g)!.hue;

  return (
    <div className="s1-home">
      <div className="s1-home-main">
        <motion.div className="s1-greet" {...rise(0)}>
          <div>
            <h1>Good afternoon, {USER.first}</h1>
            <p>Tuesday, 22 December · 3 jobs today · printer ready</p>
          </div>
          <div className="s1-head-actions">
            <button type="button" className="s1-btn" onClick={() => go('create')}>
              <Plus size={15} /> Create
            </button>
            <button type="button" className="s1-btn is-primary" onClick={() => go('bills')}>
              <Receipt size={15} /> New invoice <Kbd>N</Kbd>
            </button>
          </div>
        </motion.div>

        <div className="s1-quick">
          {QUICK.map((q, i) => (
            <motion.button key={q.key} type="button" className={`s1-q${q.main ? ' is-main' : ''}`} onClick={() => go(q.page)} {...rise(i + 1)} whileTap={{ scale: 0.98 }}>
              <span className="s1-q-icon">
                <q.icon size={16} />
              </span>
              <span>
                <b>{q.label}</b>
                <small>{q.hint}</small>
              </span>
              {q.kbd ? <Kbd>{q.kbd}</Kbd> : null}
            </motion.button>
          ))}
        </div>

        <motion.div className="s1-card s1-stats" {...rise(3)}>
          {STATS.map((s) => (
            <div key={s.label} className="s1-stat">
              <small>{s.label}</small>
              <strong>{s.plain ? s.value.toLocaleString('en-IN') : inr(s.value)}</strong>
              <div className="s1-stat-foot">
                <span className={`s1-delta${s.up ? '' : ' is-down'}`}>
                  {s.up ? <ArrowUp size={11} strokeWidth={2.6} style={{ verticalAlign: -1 }} /> : null} {s.delta}
                </span>
                <Spark points={s.spark} color={s.up ? 'var(--s1-green)' : '#d48a12'} />
              </div>
            </div>
          ))}
        </motion.div>

        <motion.section className="s1-card" {...rise(4)}>
          <div className="s1-card-h">
            <h2>Recent</h2>
            <span className="s1-card-sub s1-hide-m">Documents and prints, on all your devices</span>
            <div className="s1-right">
              <button type="button" className="s1-link">
                View all <ArrowRight size={13} />
              </button>
            </div>
          </div>
          <table className="s1-table">
            <thead>
              <tr>
                <th>Name</th>
                <th className="s1-col-m">Type</th>
                <th className="s1-col-m">Edited</th>
                <th className="s1-col-m">Saved</th>
                <th style={{ width: 110 }} />
              </tr>
            </thead>
            <tbody>
              {RECENT_DOCS.map((d, i) => (
                <motion.tr key={d.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.035 }}>
                  <td>
                    <div className="s1-doc">
                      <span className="s1-doc-ic" style={{ ['--hue' as string]: hue(d.group) }} />
                      <span style={{ minWidth: 0, display: 'grid' }}>
                        <b>{d.name}</b>
                        <small className="s1-muted" style={{ fontSize: 12 }}>
                          {d.kind} · {d.pages} {d.pages > 1 ? 'pages' : 'page'}
                          {d.printed ? ` · printed on ${d.printed}` : ''}
                        </small>
                      </span>
                    </div>
                  </td>
                  <td className="s1-col-m s1-muted">{d.kind}</td>
                  <td className="s1-col-m s1-muted">{d.when}</td>
                  <td className="s1-col-m">
                    <span className="s1-where">
                      {d.where === 'cloud' ? <Cloud size={13} /> : <HardDrive size={13} />}
                      {d.where === 'cloud' ? 'Synced' : 'This browser'}
                    </span>
                  </td>
                  <td>
                    <div className="s1-row-acts">
                      <button type="button" className="s1-btn is-sm is-ghost" onClick={() => toast(`Sent “${d.name}” to A4 HD`)} aria-label={`Print ${d.name}`}>
                        <Printer size={14} /> <span className="s1-hide-m">Print</span>
                      </button>
                      <button type="button" className="s1-icon-btn s1-hide-m" aria-label="More">
                        <Ellipsis size={15} />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </motion.section>

        <motion.section {...rise(5)}>
          <div className="s1-section-h">
            <h2>Spaces</h2>
            <span className="s1-muted s1-hide-m">Your most used tools, by what you are doing</span>
            <button type="button" className="s1-link" onClick={() => go('create')}>
              All {TOOLS.length} tools <ArrowRight size={13} />
            </button>
          </div>
          <div className="s1-spaces">
            {SPACES.map((id) => {
              const g = GROUPS.find((x) => x.id === id)!;
              const tools = TOOLS.filter((t) => t.group === id).slice(0, 4);
              return (
                <div key={id} className="s1-card s1-space">
                  <div className="s1-space-h">
                    <span className="s1-space-ic" style={{ background: g.hue }}>
                      {(() => {
                        const Icon = tools[0].icon;
                        return <Icon size={15} />;
                      })()}
                    </span>
                    <div>
                      <b>{g.label}</b>
                      <small>{g.caption}</small>
                    </div>
                  </div>
                  <div className="s1-space-tools">
                    {tools.map((t) => (
                      <button key={t.key} type="button" onClick={() => go(t.target ?? 'create')}>
                        <t.icon size={14} />
                        <span>{t.label}</span>
                        <small>{t.hint}</small>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>
      </div>

      <aside className="s1-rail" aria-label="Status">
        <motion.div className="s1-card s1-printer-card" {...rise(1)}>
          <div className="s1-printer-top">
            <img src="/printers/a4-hd.webp" alt="" />
            <div style={{ minWidth: 0 }}>
              <b>Seznik A4 HD</b>
              <small>
                <span className="s1-live" /> Connected · Bluetooth
              </small>
            </div>
          </div>
          <div className="s1-kv">
            <div>
              <small>Battery</small>
              <b>82%</b>
            </div>
            <div>
              <small>Darkness</small>
              <b>7 / 15</b>
            </div>
            <div>
              <small>Today</small>
              <b>18 pp</b>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="s1-btn is-sm" style={{ flex: 1 }} onClick={() => toast('Test page sent to A4 HD')}>
              Test page
            </button>
            <button type="button" className="s1-btn is-sm" style={{ flex: 1 }} onClick={() => go('me')}>
              Settings
            </button>
          </div>
        </motion.div>

        <motion.section className="s1-card" {...rise(2)}>
          <div className="s1-card-h">
            <h2>Print queue</h2>
            <div className="s1-right">
              <span className="s1-tag">1 printing</span>
            </div>
          </div>
          <div className="s1-jobs">
            {JOBS.map((j) => (
              <div key={j.title} className="s1-job">
                <span className={`s1-job-ic is-${j.status}`}>{j.status === 'phone' ? <Smartphone size={14} /> : j.status === 'done' ? <Check size={14} /> : <Printer size={14} />}</span>
                <b>{j.title}</b>
                <span className="s1-muted" style={{ fontSize: 12 }}>
                  {j.when}
                </span>
                <small>
                  {j.via} · {j.status === 'printing' ? `page ${j.done} of ${j.pages}` : j.status === 'phone' ? 'waiting on phone' : `${j.pages} pages`}
                </small>
                {j.status === 'printing' ? (
                  <div className="s1-job-bar">
                    <motion.span initial={{ width: '8%' }} animate={{ width: '64%' }} transition={{ duration: 2.4, ease: 'easeOut' }} />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </motion.section>

        <motion.div className="s1-card s1-assist" {...rise(3)}>
          <div className="s1-assist-h">
            <span className="s1-assist-ic">
              <MessageSquareText size={14} />
            </span>
            <b>Seznik Assistant</b>
            <small>on your Claude key</small>
          </div>
          <div className="s1-assist-box">
            <input placeholder="Bill Sharma Traders for 20 bags of putty…" aria-label="Ask the assistant" />
            <button type="button" className="s1-btn is-sm is-primary" aria-label="Send" onClick={() => toast('Assistant is drafting the bill…')}>
              <ArrowUp size={14} />
            </button>
          </div>
          <div className="s1-suggest">
            <button type="button">Who hasn’t paid this month?</button>
            <button type="button">Reprint last bill</button>
          </div>
        </motion.div>

        <motion.div className="s1-card s1-plan" {...rise(4)}>
          <div className="s1-plan-h">
            <span className="s1-tag">PLUS</span>
            <b>Cloud storage</b>
            <button type="button" className="s1-link" onClick={() => go('me')}>
              Manage
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontVariantNumeric: 'tabular-nums' }}>
            <span>
              <b>{STORAGE.used} GB</b> <span className="s1-muted">of {STORAGE.total} GB</span>
            </span>
            <span className="s1-muted">{Math.round((STORAGE.used / STORAGE.total) * 100)}%</span>
          </div>
          <Meter value={STORAGE.used} max={STORAGE.total} parts={STORAGE.parts} />
          <div className="s1-sync-row">
            <Cloud size={14} /> Synced 2 min ago with Pixel 8 and iPad
          </div>
          <div className="s1-sync-row">
            <Phone size={14} /> Print from anywhere: on
          </div>
        </motion.div>
      </aside>
    </div>
  );
}
