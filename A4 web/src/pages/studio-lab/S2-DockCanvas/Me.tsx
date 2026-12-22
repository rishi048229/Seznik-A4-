import { Check, Copy, KeyRound, Laptop, LogOut, Pencil, Smartphone, Tablet } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';

import { CONNECTED_AIS, DEVICES, PROFILE, STORAGE, USER } from './data';
import { Panel, Ring, SOFT, useS2 } from './ui';

type ThemeMode = 'system' | 'light' | 'dark';

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="s2-switch" onClick={() => onChange(!on)}>
      <motion.span animate={{ x: on ? 18 : 0 }} transition={{ type: 'spring', stiffness: 600, damping: 32 }} />
    </button>
  );
}

const PROVIDERS = [
  { id: 'claude', name: 'Claude', note: 'Key ending 7f3a', color: 'linear-gradient(160deg,#d38a5f,#a85a35)' },
  { id: 'gemini', name: 'Gemini', note: 'Add your key', color: 'linear-gradient(160deg,#6f8cf0,#3a5ad0)' },
  { id: 'chatgpt', name: 'ChatGPT', note: 'Add your key', color: 'linear-gradient(160deg,#3f9b7c,#1f6b52)' },
];
const PART_COLORS = ['#00b451', '#4f7cf0', '#b08af5'];

export function MePage({ theme, setTheme }: { theme: ThemeMode; setTheme: (t: ThemeMode) => void }) {
  const { toast } = useS2();
  const [provider, setProvider] = useState('claude');
  const [ais, setAis] = useState(CONNECTED_AIS.map((a) => a.on));
  const [density, setDensity] = useState(7);
  const [anywhere, setAnywhere] = useState(true);

  return (
    <div className="s2-me">
      <Panel className="s2-me-hero">
        <motion.span className="s2-avatar is-xl" initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
          {USER.initials}
        </motion.span>
        <div style={{ minWidth: 0 }}>
          <h1>{USER.name}</h1>
          <p>
            {USER.email} · {USER.phone}
          </p>
          <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
            <span className="s2-tag">PLUS</span>
            <span className="s2-chip is-plain">{PROFILE.name}</span>
          </div>
        </div>
        <div className="s2-right">
          <button type="button" className="s2-btn is-sm">
            <Pencil size={14} /> Edit profile
          </button>
        </div>
      </Panel>

      <div className="s2-me-grid">
        <Panel className="s2-plan" delay={0.05}>
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', opacity: 0.8 }}>YOUR PLAN</span>
          <h2>Seznik Plus</h2>
          <p>Renews on 14 January 2027</p>
          <ul>
            <li>
              <Check size={16} /> 10 GB cloud, every device in sync
            </li>
            <li>
              <Check size={16} /> Print from anywhere through your phone
            </li>
            <li>
              <Check size={16} /> Connected AIs on your account
            </li>
          </ul>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="s2-btn is-sm">
              Manage plan
            </button>
            <button type="button" className="s2-btn is-sm is-ghost">
              Compare with Free
            </button>
          </div>
        </Panel>

        <Panel delay={0.1}>
          <div className="s2-panel-h">
            <h2>Cloud storage</h2>
            <span className="s2-right s2-muted" style={{ fontSize: 13 }}>
              Synced 2 min ago
            </span>
          </div>
          <div className="s2-storage">
            <Ring value={STORAGE.used / STORAGE.total} size={116} stroke={11}>
              <b style={{ fontSize: 22 }}>{STORAGE.used}</b>
              <small>of {STORAGE.total} GB</small>
            </Ring>
            <div className="s2-legend">
              {STORAGE.parts.map((p, i) => (
                <span key={p.label}>
                  <i style={{ background: PART_COLORS[i] }} /> {p.label}
                  <b>{p.gb} GB</b>
                </span>
              ))}
              <span>
                <i style={{ background: 'var(--s2-track)' }} /> Free
                <b>{(STORAGE.total - STORAGE.used).toFixed(2)} GB</b>
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 18, flexWrap: 'wrap' }}>
            <button type="button" className="s2-btn is-sm">
              Manage files
            </button>
            <button type="button" className="s2-btn is-sm is-quiet" onClick={() => toast('Old scans moved to this computer')}>
              Free up space
            </button>
          </div>
        </Panel>

        <Panel delay={0.15}>
          <div className="s2-panel-h">
            <h2>Business profile</h2>
            <span className="s2-right">
              <button type="button" className="s2-btn is-sm is-quiet">
                <Pencil size={14} /> Edit
              </button>
            </span>
          </div>
          <dl className="s2-kv">
            <dt>Name</dt>
            <dd>{PROFILE.name}</dd>
            <dt>GSTIN</dt>
            <dd>
              {PROFILE.gstin} <Check size={13} color="var(--s2-green-ink)" style={{ verticalAlign: -2 }} />
            </dd>
            <dt>State</dt>
            <dd>Rajasthan (08)</dd>
            <dt>UPI</dt>
            <dd>{PROFILE.upiId}</dd>
            <dt>Next bill</dt>
            <dd>GHS/25-26/144</dd>
          </dl>
        </Panel>

        <Panel delay={0.2}>
          <div className="s2-panel-h">
            <h2>Devices</h2>
            <span className="s2-right s2-muted" style={{ fontSize: 13 }}>
              3 signed in
            </span>
          </div>
          <div className="s2-list-rows">
            {DEVICES.map((d) => (
              <div key={d.name} className="s2-lrow">
                <span className="s2-lrow-ic">{d.icon === 'phone' ? <Smartphone size={18} /> : d.icon === 'tablet' ? <Tablet size={18} /> : <Laptop size={18} />}</span>
                <span className="s2-lrow-t">
                  <b>{d.name}</b>
                  <small>{d.detail}</small>
                </span>
                <em>{d.current ? 'This device' : d.seen}</em>
              </div>
            ))}
            <div className="s2-lrow">
              <span className="s2-lrow-t">
                <b>Print from anywhere</b>
                <small>Jobs from here print through Pixel 8</small>
              </span>
              <Switch on={anywhere} onChange={setAnywhere} label="Print from anywhere" />
            </div>
          </div>
        </Panel>
      </div>

      <Panel delay={0.25}>
        <div className="s2-panel-h">
          <h2>Seznik Assistant</h2>
          <span className="s2-right s2-muted s2-hide-m" style={{ fontSize: 13 }}>
            Make and print bills by chatting, on your own AI key
          </span>
        </div>
        <div className="s2-providers" role="group" aria-label="AI provider">
          {PROVIDERS.map((p) => (
            <motion.button key={p.id} type="button" className="s2-provider" aria-pressed={provider === p.id} onClick={() => setProvider(p.id)} whileHover={{ y: -2 }} transition={SOFT}>
              <span className="s2-prov-mark" style={{ background: p.color }}>
                {p.name[0]}
              </span>
              <span>
                <b>{p.name}</b>
                <small style={{ display: 'block' }}>{p.note}</small>
              </span>
              {provider === p.id ? (
                <motion.span className="s2-tick" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 22 }}>
                  <Check size={12} strokeWidth={3} />
                </motion.span>
              ) : null}
            </motion.button>
          ))}
        </div>
        <div className="s2-keyrow">
          <input className="s2-input" defaultValue={provider === 'claude' ? 'sk-ant-••••••••••••••7f3a' : ''} placeholder={`Paste your ${PROVIDERS.find((p) => p.id === provider)!.name} API key`} aria-label="API key" />
          <button type="button" className="s2-btn" onClick={() => toast('Key saved, encrypted on your account')}>
            <KeyRound size={15} /> Save
          </button>
        </div>
      </Panel>

      <div className="s2-me-grid">
        <Panel delay={0.3}>
          <div className="s2-panel-h">
            <h2>Connected AIs</h2>
            <span className="s2-right">
              <button type="button" className="s2-btn is-sm is-quiet" onClick={() => toast('Setup prompt copied')}>
                <Copy size={14} /> Setup prompt
              </button>
            </span>
          </div>
          <div className="s2-list-rows">
            {CONNECTED_AIS.map((a, i) => (
              <div key={a.name} className="s2-lrow">
                <span className="s2-lrow-ic" style={{ fontWeight: 700 }}>
                  {a.name.slice(0, 2)}
                </span>
                <span className="s2-lrow-t">
                  <b>{a.name}</b>
                  <small>{ais[i] ? `${a.detail} · ${a.since || 'connected now'}` : 'Not connected'}</small>
                </span>
                <Switch on={ais[i]} onChange={(v) => setAis((x) => x.map((y, j) => (j === i ? v : y)))} label={`${a.name} access`} />
              </div>
            ))}
          </div>
        </Panel>

        <Panel delay={0.35}>
          <div className="s2-panel-h">
            <h2>Printer</h2>
            <span className="s2-right">
              <span className="s2-chip is-paid">
                <i /> Connected
              </span>
            </span>
          </div>
          <div className="s2-printer-me">
            <img src="/printers/a4-lite.webp" alt="Seznik A4 Lite" />
            <div style={{ display: 'grid', gap: 10, minWidth: 0 }}>
              <div>
                <b>Seznik A4 Lite</b>
                <small className="s2-muted" style={{ display: 'block', fontSize: 12.5 }}>
                  Bluetooth · battery 64% · firmware 2.4.1
                </small>
              </div>
              <label style={{ display: 'grid', gap: 4, fontSize: 13 }}>
                <span>
                  Darkness <b>{density}</b> <span className="s2-muted">of 15</span>
                </span>
                <input className="s2-range" type="range" min={0} max={15} value={density} onChange={(e) => setDensity(Number(e.target.value))} />
              </label>
              <button type="button" className="s2-btn is-sm" style={{ justifySelf: 'start' }} onClick={() => toast('Test page sent')}>
                Print a test page
              </button>
            </div>
          </div>
        </Panel>
      </div>

      <Panel delay={0.4}>
        <div className="s2-panel-h">
          <h2>Appearance</h2>
        </div>
        <div className="s2-theme" role="group" aria-label="Theme">
          {(
            [
              { id: 'system', label: 'Auto', bg: 'linear-gradient(90deg,#f4f1ec 50%,#151b18 50%)' },
              { id: 'light', label: 'Light', bg: 'linear-gradient(135deg,#e3f4ea,#f6f4ef 60%,#fde8da)' },
              { id: 'dark', label: 'Dark', bg: 'linear-gradient(135deg,#12301f,#111614 60%,#2a1c17)' },
            ] as const
          ).map((t) => (
            <motion.button key={t.id} type="button" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)} whileTap={{ scale: 0.97 }}>
              <i style={{ background: t.bg }} />
              {t.label}
            </motion.button>
          ))}
        </div>
        <div className="s2-signout" style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--s2-hair)' }}>
          <span className="s2-muted" style={{ fontSize: 13.5 }}>
            Signed in since {USER.joined}. Signing out keeps everything in your account.
          </span>
          <button type="button" className="s2-btn is-sm is-danger" onClick={() => toast('Signed out on this browser')}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </Panel>
    </div>
  );
}
