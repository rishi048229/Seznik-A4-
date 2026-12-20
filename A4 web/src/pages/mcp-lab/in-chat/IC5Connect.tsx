/**
 * Variation 5 · CONNECT & SIGN-IN. How someone connects Seznik from an AI app:
 *   1  the host's generic "Add custom connector" dialog with the server URL
 *   2  OUR Seznik consent page (opened by the host in a browser window / in-app browser): who is asking,
 *      which account, permissions, Allow / Cancel
 *   3  back in the host: "Seznik connected · 7 tools"
 * The host parts use the neutral host style; the consent page is ours, in the V1 Workspace style.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ArrowLeftRight, Check, ChevronDown, ChevronLeft, ChevronRight, FileSearch, FilePlus2, Image as ImageIcon, Lock, LoaderCircle, MoreHorizontal, Plug, Printer, ShieldCheck, X } from 'lucide-react';

import './widgets.css';
import './ic5.css';
import { AiMsg, HostFrame, Md, UserMsg, useAfter, useHost, type HostKind } from './host';
import { PERMS, type PermKey } from '../shared';
import { ACCOUNT, MCP_URL, SEZNIK_TOOLS, type Block, type IcVariantProps } from './model';

type Step = 0 | 1 | 2;
const STEP_NAMES = ['Add connector', 'Sign in & allow', 'Connected'];
const APP_NAME = 'AI Chat';

const HELLO: Block[] = [{ t: 'p', text: "To make and print bills from here, connect your Seznik account: Settings → Connectors → Add custom connector." }];

export default function IC5Connect({ frame, reduced, demo, chrome, step: startStep }: IcVariantProps) {
  const kind: HostKind = frame === 'phone' ? 'phone' : 'desktop';
  const [step, setStep] = useState<Step>(startStep === 1 || startStep === 2 ? startStep : 0);
  const [cancelled, setCancelled] = useState(false);
  const [perms, setPerms] = useState<Record<PermKey, boolean>>({ read: true, create: true, print: true, photos: false });
  const [nonce, setNonce] = useState(0);

  const go = (s: Step) => {
    setCancelled(false);
    setStep(s);
    setNonce((n) => n + 1);
  };

  const overlay = (
    <>
      <AnimatePresence mode="wait">
        {kind === 'desktop' ? (
          <DesktopSettings key="ds" step={step} cancelled={cancelled} demo={demo} reduced={reduced} onAdd={() => go(1)} onRetry={() => go(1)} />
        ) : (
          <PhoneSettings key="ps" step={step} cancelled={cancelled} demo={demo} reduced={reduced} onAdd={() => go(1)} onRetry={() => go(1)} />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {step === 1 && !cancelled && (
          <BrowserWindow key={`bw${nonce}`} phone={kind === 'phone'}>
            <Consent
              phone={kind === 'phone'}
              perms={perms}
              setPerms={setPerms}
              onAllow={() => setStep(2)}
              onCancel={() => setCancelled(true)}
            />
          </BrowserWindow>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {step === 2 && (
          <motion.div className="ic5-toast" role="status" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.2 }}>
            <Check size={15} /> Seznik connected · 7 tools
          </motion.div>
        )}
      </AnimatePresence>
      {chrome && (
        <div className="ic5-labsteps" aria-label="Lab: jump to step">
          {STEP_NAMES.map((n, i) => (
            <button key={n} aria-pressed={step === i} onClick={() => go(i as Step)}>
              {i + 1} · {n}
            </button>
          ))}
        </div>
      )}
    </>
  );

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
      <HostFrame kind={kind} reduced={reduced} title="New chat" overlay={overlay} connector={step === 2 ? 'on' : 'off'}>
        <UserMsg>Can you make GST invoices in my Seznik account and print them?</UserMsg>
        <AiMsg>
          <Md blocks={HELLO} stream={false} />
        </AiMsg>
      </HostFrame>
    </MotionConfig>
  );
}

/* ------------------------------------------------------------ typing */

function useTyped(text: string, active: boolean, reduced: boolean, delay = 0) {
  const [n, setN] = useState(reduced ? text.length : 0);
  useEffect(() => {
    if (!active || reduced) {
      if (reduced) setN(text.length);
      return;
    }
    if (n >= text.length) return;
    const t = window.setTimeout(() => setN((x) => x + 1), n === 0 ? delay : 38);
    return () => window.clearTimeout(t);
  }, [active, reduced, n, text, delay]);
  return text.slice(0, n);
}

/* ---------------------------------------------------- host: desktop */

const GENERIC_CONNECTORS = [
  { name: 'Calendar', note: 'Connected' },
  { name: 'Files', note: 'Connected' },
];

function ToolRows() {
  return (
    <ul className="ic5-toolrows">
      {SEZNIK_TOOLS.map((t, i) => (
        <motion.li key={t.name} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.05 }}>
          <code>{t.name}</code>
          <span>{t.what}</span>
          <em data-ask={!!t.asks}>
            {t.asks ? 'Ask first' : 'Allow'} <ChevronDown size={12} />
          </em>
        </motion.li>
      ))}
    </ul>
  );
}

function SeznikRow({ step, cancelled, onRetry }: { step: Step; cancelled: boolean; onRetry: () => void }) {
  if (step === 0) return null;
  return (
    <motion.div className="ic5-conn ic5-conn-sz" data-state={step === 2 ? 'on' : cancelled ? 'off' : 'wait'} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
      <div className="ic5-conn-h">
        <span className="ic5-conn-i ic5-conn-i-sz">S</span>
        <div>
          <b>Seznik</b>
          <span>
            {step === 2 ? (
              <>
                <Check size={12} /> Connected · 7 tools · {ACCOUNT.name}
              </>
            ) : cancelled ? (
              'Not connected · sign-in was cancelled'
            ) : (
              <>
                <LoaderCircle size={12} className="ic-spin" /> Waiting for sign-in in the browser window…
              </>
            )}
          </span>
        </div>
        {cancelled && step === 1 ? (
          <button className="ic-pbtn" onClick={onRetry}>
            Connect
          </button>
        ) : step === 2 ? (
          <button className="ic-pbtn ic-pbtn-ghost">Disconnect</button>
        ) : null}
      </div>
      {step === 2 && <ToolRows />}
    </motion.div>
  );
}

function AddDialog({ demo, reduced, onAdd, phone }: { demo: boolean; reduced: boolean; onAdd: () => void; phone?: boolean }) {
  const name = useTyped('Seznik', true, reduced, 500);
  const url = useTyped(MCP_URL, name.length === 6, reduced, 250);
  const ready = url === MCP_URL;
  const [adv, setAdv] = useState(false);
  useAfter(demo && ready, 1400, onAdd, reduced);
  return (
    <motion.div className={phone ? 'ic5-sheet' : 'ic5-dialog'} role="dialog" aria-label="Add custom connector" initial={phone ? { y: '100%' } : { opacity: 0, scale: 0.96 }} animate={phone ? { y: 0 } : { opacity: 1, scale: 1 }} exit={phone ? { y: '100%' } : { opacity: 0, scale: 0.96 }}>
      {phone && <span className="ic5-grab" aria-hidden="true" />}
      <h3>Add custom connector</h3>
      <p className="ic5-dim">Connect a remote MCP server so the assistant can use its tools.</p>
      <label className="ic5-field">
        <span>Name</span>
        <div className="ic5-input">
          {name}
          {!ready && name.length < 6 && <i className="ic5-caret" />}
        </div>
      </label>
      <label className="ic5-field">
        <span>Remote MCP server URL</span>
        <div className="ic5-input ic5-mono">
          {url || <em>https://…</em>}
          {name.length === 6 && !ready && <i className="ic5-caret" />}
        </div>
      </label>
      <button className="ic5-adv" onClick={() => setAdv((v) => !v)} aria-expanded={adv}>
        {adv ? <ChevronDown size={14} /> : <ChevronRight size={14} />} Advanced settings
      </button>
      {adv && (
        <div className="ic5-field">
          <span>OAuth client ID (optional)</span>
          <div className="ic5-input ic5-mono">
            <em>Leave empty: Seznik registers automatically</em>
          </div>
        </div>
      )}
      <p className="ic5-warn">
        <ShieldCheck size={14} /> Only add connectors from developers you trust. You will sign in on their website.
      </p>
      <div className="ic5-dialog-a">
        <button className="ic-pbtn ic-pbtn-ghost">Cancel</button>
        <button className="ic-pbtn ic-pbtn-strong" disabled={!ready} onClick={onAdd}>
          Add
        </button>
      </div>
    </motion.div>
  );
}

function DesktopSettings({ step, cancelled, demo, reduced, onAdd, onRetry }: { step: Step; cancelled: boolean; demo: boolean; reduced: boolean; onAdd: () => void; onRetry: () => void }) {
  return (
    <motion.div className="ic5-scrim" data-ic-modal initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="ic5-settings" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <nav className="ic5-nav" aria-label="Settings">
          <b>Settings</b>
          {['General', 'Connectors', 'Privacy', 'Account'].map((n) => (
            <span key={n} aria-current={n === 'Connectors' ? 'page' : undefined}>
              {n}
            </span>
          ))}
        </nav>
        <section className="ic5-pane">
          <div className="ic5-pane-h">
            <div>
              <h3>Connectors</h3>
              <p className="ic5-dim">Let the assistant use tools and data from other services.</p>
            </div>
            <X size={18} className="ic-dimicon" />
          </div>
          <SeznikRow step={step} cancelled={cancelled} onRetry={onRetry} />
          {GENERIC_CONNECTORS.map((c) => (
            <div key={c.name} className="ic5-conn">
              <div className="ic5-conn-h">
                <span className="ic5-conn-i">{c.name[0]}</span>
                <div>
                  <b>{c.name}</b>
                  <span>{c.note}</span>
                </div>
              </div>
            </div>
          ))}
          <button className="ic5-addbtn" disabled={step > 0}>
            <Plug size={15} /> Add custom connector
          </button>
        </section>
        <AnimatePresence>{step === 0 && <AddDialog demo={demo} reduced={reduced} onAdd={onAdd} />}</AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------ host: phone */

function PhoneSettings({ step, cancelled, demo, reduced, onAdd, onRetry }: { step: Step; cancelled: boolean; demo: boolean; reduced: boolean; onAdd: () => void; onRetry: () => void }) {
  return (
    <motion.div className="ic5-pscreen" data-ic-modal initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}>
      <div className="ic5-pscreen-h">
        <ChevronLeft size={20} />
        <b>Connectors</b>
        <span />
      </div>
      <div className="ic5-pscreen-body">
        <p className="ic5-dim">Let the assistant use tools and data from other services.</p>
        <SeznikRow step={step} cancelled={cancelled} onRetry={onRetry} />
        {GENERIC_CONNECTORS.map((c) => (
          <div key={c.name} className="ic5-conn">
            <div className="ic5-conn-h">
              <span className="ic5-conn-i">{c.name[0]}</span>
              <div>
                <b>{c.name}</b>
                <span>{c.note}</span>
              </div>
            </div>
          </div>
        ))}
        <button className="ic5-addbtn" disabled={step > 0}>
          <Plug size={15} /> Add custom connector
        </button>
      </div>
      <AnimatePresence>
        {step === 0 && (
          <motion.div className="ic5-pscrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <AddDialog demo={demo} reduced={reduced} onAdd={onAdd} phone />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ------------------------------------------------ host: browser window */

function BrowserWindow({ phone, children }: { phone: boolean; children: ReactNode }) {
  return (
    <motion.div
      className={phone ? 'ic5-inapp' : 'ic5-browser'}
      initial={phone ? { y: '100%' } : { opacity: 0, y: 24, scale: 0.97 }}
      animate={phone ? { y: 0 } : { opacity: 1, y: 0, scale: 1 }}
      exit={phone ? { y: '100%' } : { opacity: 0, y: 16, scale: 0.97 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="ic5-urlbar">
        {phone ? <X size={18} /> : <span className="ic5-wdots" aria-hidden="true"><i /><i /><i /></span>}
        <div className="ic5-url">
          <Lock size={12} /> <b>seznik.in</b>
          <span>/connect/authorize?client=ai-chat</span>
        </div>
        {phone ? <MoreHorizontal size={18} /> : <span className="ic5-wlabel">Sign in · opened by {APP_NAME}</span>}
      </div>
      <div className="ic5-web">{children}</div>
    </motion.div>
  );
}

/* --------------------------------------------- OUR consent page */

const PERM_ICON: Record<PermKey, typeof Printer> = { read: FileSearch, create: FilePlus2, print: Printer, photos: ImageIcon };

function Consent({ phone, perms, setPerms, onAllow, onCancel }: { phone: boolean; perms: Record<PermKey, boolean>; setPerms: (p: Record<PermKey, boolean>) => void; onAllow: () => void; onCancel: () => void }) {
  const { reduced } = useHost();
  const [busy, setBusy] = useState(false);
  useAfter(busy, 900, onAllow, reduced);
  return (
    <div className="icw ic5-consent" data-phone={phone}>
      <header className="ic5-c-top">
        <span className="ic5-c-logo">S</span>
        <b>Seznik</b>
        <span>A4 Print</span>
      </header>

      <div className="ic5-c-pair" aria-hidden="true">
        <span className="ic5-c-app">AI</span>
        <motion.span className="ic5-c-link" initial={{ opacity: 0.3 }} animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.8, repeat: Infinity }}>
          <ArrowLeftRight size={16} />
        </motion.span>
        <span className="ic5-c-sz">S</span>
      </div>

      <h1>
        <b>{APP_NAME}</b> wants to access your Seznik account
      </h1>
      <p className="ic5-c-sub">It can use Seznik tools for you in chats. You approve every print in Seznik first.</p>

      <div className="ic5-c-acct">
        <span className="ic5-c-ava">{ACCOUNT.initials}</span>
        <span className="ic5-c-acct-t">
          <b>{ACCOUNT.name}</b>
          <em>{ACCOUNT.phone}</em>
        </span>
        <button className="icw-btn icw-btn-ghost">Switch</button>
      </div>

      <fieldset className="ic5-c-perms">
        <legend>Allow {APP_NAME} to</legend>
        {PERMS.map((p) => {
          const I = PERM_ICON[p.key];
          return (
            <label key={p.key} className="ic5-c-perm" data-on={perms[p.key]}>
              <span className="ic5-c-pi">
                <I size={16} />
              </span>
              <span className="ic5-c-pt">
                <b>{p.key === 'print' ? 'Print (always asks you)' : p.label}</b>
                <em>{p.key === 'print' ? 'Sends pages to your phone; each print waits for your approval' : p.hint}</em>
              </span>
              <input type="checkbox" checked={perms[p.key]} onChange={() => setPerms({ ...perms, [p.key]: !perms[p.key] })} />
              <i className="ic5-c-box" aria-hidden="true">
                {perms[p.key] && <Check size={13} strokeWidth={3} />}
              </i>
            </label>
          );
        })}
      </fieldset>

      <p className="ic5-c-note">
        <ShieldCheck size={14} /> {APP_NAME} never sees your password or OTP. Remove access any time in Seznik → Connected AIs.
      </p>

      <div className="ic5-c-actions">
        <button className="icw-btn" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button className="icw-btn icw-btn-primary" onClick={() => setBusy(true)} disabled={busy}>
          {busy ? (
            <>
              <LoaderCircle size={15} className="ic-spin" /> Connecting…
            </>
          ) : (
            <>
              <Check size={15} /> Allow
            </>
          )}
        </button>
      </div>
      <footer className="ic5-c-foot">
        Connecting to <code>{MCP_URL.replace('https://', '')}</code> · Privacy · Terms
      </footer>
    </div>
  );
}
