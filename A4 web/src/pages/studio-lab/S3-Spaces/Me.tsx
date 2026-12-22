import { Bot, Building2, Check, Copy, Crown, KeyRound, Laptop, LogOut, Monitor, Moon, Pencil, Plus, Printer, ShieldCheck, Smartphone, Sun, Tablet } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type ReactNode } from 'react';

import { AI_PROVIDERS, BUSINESS, CONNECTED_AIS, DEVICES, STORAGE, USER, spaceOf } from './data';
import { EASE, Tone } from './parts';

function Card({ title, icon, action, children, className = '', i = 0 }: { title: string; icon: ReactNode; action?: ReactNode; children: ReactNode; className?: string; i?: number }) {
  return (
    <motion.section
      className={`s3-card s3-mecard ${className}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, delay: 0.05 + i * 0.04, ease: EASE }}>
      <header className="s3-card-h">
        <span className="s3-card-ic">{icon}</span>
        <b className="s3-grow">{title}</b>
        {action}
      </header>
      {children}
    </motion.section>
  );
}

export function MeScreen() {
  const [provider, setProvider] = useState('claude');
  const [density, setDensity] = useState(7);
  const [dither, setDither] = useState(true);
  const [theme, setTheme] = useState<'auto' | 'light' | 'dark'>('auto');
  const [copied, setCopied] = useState(false);

  return (
    <div className="s3-me">
      <motion.section className="s3-me-head" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.34, ease: EASE }}>
        <span className="s3-me-av">{USER.initials}</span>
        <div className="s3-grow">
          <h1>{USER.name}</h1>
          <p className="s3-muted">
            {USER.phone} · {USER.email}
          </p>
          <small className="s3-muted">{USER.since} · signed in with phone</small>
        </div>
        <span className="s3-plan-badge">
          <Crown size={15} /> Plus
        </span>
        <button type="button" className="s3-btn s3-btn-ghost">
          <Pencil size={15} /> Edit profile
        </button>
      </motion.section>

      <div className="s3-me-grid">
        <div className="s3-me-col">
        <Card
          i={0}
          title="Business profile"
          icon={<Building2 size={18} />}
          action={
            <button type="button" className="s3-link">
              Edit
            </button>
          }>
          <div className="s3-biz">
            <div className="s3-biz-logo">ST</div>
            <div>
              <b>{BUSINESS.name}</b>
              <small>{BUSINESS.address}</small>
            </div>
          </div>
          <dl className="s3-kv">
            <div>
              <dt>GSTIN</dt>
              <dd className="mono">{BUSINESS.gstin}</dd>
            </div>
            <div>
              <dt>State</dt>
              <dd>Maharashtra (27)</dd>
            </div>
            <div>
              <dt>UPI on bills</dt>
              <dd className="mono">{BUSINESS.upiId}</dd>
            </div>
            <div>
              <dt>Bank</dt>
              <dd>{BUSINESS.bankName} · ••7364</dd>
            </div>
            <div>
              <dt>Bill numbers</dt>
              <dd className="mono">ST/26-27/149 next</dd>
            </div>
            <div>
              <dt>Bill design</dt>
              <dd>Classic · signature added</dd>
            </div>
          </dl>
        </Card>

        <Card i={2} title="Seznik Assistant" icon={<KeyRound size={18} />} action={<Tone tone="ok">Key works</Tone>}>
          <p className="s3-card-note is-top">Chat to make and print bills and documents. It runs on your own AI key; we never see your chats.</p>
          <div className="s3-providers" role="radiogroup" aria-label="AI provider">
            {AI_PROVIDERS.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={provider === p.id} className={`s3-prov${provider === p.id ? ' is-on' : ''}`} onClick={() => setProvider(p.id)}>
                <span className="s3-prov-mark">{p.mark}</span>
                <b>{p.name}</b>
                <small>{p.key || 'Add a key'}</small>
                {provider === p.id ? <motion.span layoutId="s3-prov-ring" className="s3-prov-ring" /> : null}
              </button>
            ))}
          </div>
        </Card>

        <Card i={4} title="Devices" icon={<ShieldCheck size={18} />} action={<span className="s3-muted">3 signed in</span>}>
          <ul className="s3-rows">
            {DEVICES.map((d) => (
              <li key={d.id}>
                <span className="s3-row-ic">{d.kind === 'phone' ? <Smartphone size={16} /> : d.kind === 'tablet' ? <Tablet size={16} /> : <Laptop size={16} />}</span>
                <span className="s3-grow">
                  <b>{d.name}</b>
                  <small>{d.detail}</small>
                </span>
                {d.seen === 'Online now' ? <Tone tone="ok">Online</Tone> : d.seen === 'This device' ? <Tone tone="info">This device</Tone> : <Tone tone="muted">{d.seen}</Tone>}
              </li>
            ))}
          </ul>
        </Card>

        </div>
        <div className="s3-me-col">
        <Card i={1} title="Plan & cloud storage" icon={<Crown size={18} />} action={<Tone tone="ok">Plus · active</Tone>}>
          <div className="s3-plans">
            <div className="s3-planopt">
              <b>Free</b>
              <span>₹0</span>
              <small>This browser only · 500 MB · 1 phone</small>
            </div>
            <div className="s3-planopt is-on">
              <b>
                Plus <Check size={14} strokeWidth={3} />
              </b>
              <span>
                ₹99<small>/month</small>
              </span>
              <small>Sync · 10 GB · print from anywhere · Assistant</small>
            </div>
          </div>
          <div className="s3-storage">
            <div className="s3-storage-t">
              <b>
                {STORAGE.usedGb} GB <span className="s3-muted">of {STORAGE.totalGb} GB</span>
              </b>
              <small className="s3-muted">Renews 14 Jan 2027 · UPI autopay</small>
            </div>
            <div className="s3-stack is-big">
              {STORAGE.bySpace.map((b, i) => (
                <motion.i
                  key={b.id}
                  style={{ background: spaceOf(b.id).c }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(b.gb / STORAGE.totalGb) * 100}%` }}
                  transition={{ duration: 0.7, delay: 0.2 + i * 0.06, ease: EASE }}
                />
              ))}
            </div>
            <ul className="s3-legend">
              {STORAGE.bySpace.map((b) => (
                <li key={b.id}>
                  <i style={{ background: spaceOf(b.id).c }} />
                  {spaceOf(b.id).name} <span>{b.gb} GB</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card
          i={3}
          title="Connected AIs"
          icon={<Bot size={18} />}
          action={
            <button type="button" className="s3-link">
              <Plus size={14} /> Connect
            </button>
          }>
          <ul className="s3-rows">
            {CONNECTED_AIS.map((c) => (
              <li key={c.id}>
                <span className="s3-row-ic">
                  <Bot size={16} />
                </span>
                <span className="s3-grow">
                  <b>{c.name}</b>
                  <small>
                    {c.detail} · {c.since}
                  </small>
                </span>
                <button type="button" className="s3-btn s3-btn-ghost is-sm">
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="s3-copyline"
            onClick={() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}>
            <code>Read seznik.in/mcp.md and connect me</code>
            <span>{copied ? <Check size={15} strokeWidth={3} /> : <Copy size={15} />}</span>
          </button>
        </Card>

        <Card i={5} title="Printer" icon={<Printer size={18} />} action={<Tone tone="ok">A4 HD · connected</Tone>}>
          <div className="s3-range">
            <label htmlFor="s3-density">
              <b>Darkness</b> <span className="s3-muted">{density} of 15</span>
            </label>
            <input id="s3-density" type="range" min={0} max={15} value={density} onChange={(e) => setDensity(Number(e.target.value))} />
            <small className="s3-muted">2 draft · 7 standard · 12 best</small>
          </div>
          <label className="s3-switch">
            <span>
              <b>Smooth photos</b>
              <small className="s3-muted">Dither greys into dots</small>
            </span>
            <button type="button" role="switch" aria-checked={dither} className={dither ? 'is-on' : ''} onClick={() => setDither(!dither)}>
              <motion.i layout transition={{ type: 'spring', stiffness: 600, damping: 34 }} />
            </button>
          </label>
        </Card>

        <Card i={6} title="Look" icon={<Sun size={18} />} className="s3-look">
          <div className="s3-seg is-full" role="group" aria-label="Theme">
            {(
              [
                ['auto', 'Auto', Monitor],
                ['light', 'Light', Sun],
                ['dark', 'Dark', Moon],
              ] as const
            ).map(([k, l, Icon]) => (
              <button key={k} type="button" aria-pressed={theme === k} className={theme === k ? 'is-on' : ''} onClick={() => setTheme(k)}>
                <Icon size={15} /> {l}
              </button>
            ))}
          </div>
          <small className="s3-muted">Auto follows your device. Spaces keep their colours in both themes.</small>
          <button type="button" className="s3-signout">
            <LogOut size={16} /> Sign out of this browser
          </button>
        </Card>
        </div>
      </div>
    </div>
  );
}
