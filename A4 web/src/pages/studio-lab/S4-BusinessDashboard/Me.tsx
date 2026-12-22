import { BadgeCheck, Bot, Check, Copy, Laptop, LogOut, Monitor, Moon, Smartphone, Sun, Tablet } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type ReactNode } from 'react';

import { BUSINESS, DEVICES, USER } from './data';
import { EASE, Status } from './parts';

const SECTIONS = [
  ['profile', 'Profile'],
  ['business', 'Business'],
  ['plan', 'Plan & storage'],
  ['devices', 'Devices'],
  ['assistant', 'Assistant'],
  ['ais', 'Connected AIs'],
  ['printer', 'Printer'],
  ['look', 'Appearance'],
  ['account', 'Sign out'],
] as const;

function Panel({ id, title, desc, children, right, i }: { id: string; title: string; desc: string; children: ReactNode; right?: ReactNode; i: number }) {
  return (
    <motion.section id={`s4-${id}`} className="s4-panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.36, delay: i * 0.04, ease: EASE }}>
      <header className="s4-panel-h">
        <div className="s4-grow">
          <h2>{title}</h2>
          <p>{desc}</p>
        </div>
        {right}
      </header>
      <div className="s4-panel-b">{children}</div>
    </motion.section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="s4-set">
      <div className="s4-set-l">
        <b>{label}</b>
        {hint ? <small>{hint}</small> : null}
      </div>
      <div className="s4-set-r">{children}</div>
    </div>
  );
}

function Switch({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`s4-switch${on ? ' is-on' : ''}`} onClick={() => set(!on)}>
      <motion.i layout transition={{ type: 'spring', stiffness: 600, damping: 34 }} />
    </button>
  );
}

const STORAGE = [
  { k: 'Bills & estimates', v: 1.24, c: 'var(--c1)' },
  { k: 'Documents', v: 0.92, c: 'var(--c2)' },
  { k: 'Photos & scans', v: 0.71, c: 'var(--c3)' },
  { k: 'Backups', v: 0.23, c: 'var(--c4)' },
];

export function MeScreen() {
  const [active, setActive] = useState('profile');
  const [provider, setProvider] = useState<'claude' | 'gemini' | 'chatgpt'>('claude');
  const [density, setDensity] = useState(7);
  const [dither, setDither] = useState(true);
  const [composition, setComposition] = useState(false);
  const [link, setLink] = useState<'bt' | 'usb'>('bt');
  const [theme, setTheme] = useState<'auto' | 'light' | 'dark'>('light');
  const [copied, setCopied] = useState(false);
  const used = STORAGE.reduce((a, s) => a + s.v, 0);

  const go = (id: string) => {
    setActive(id);
    document.getElementById(`s4-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="s4-me">
      <nav className="s4-subnav" aria-label="Settings sections">
        {SECTIONS.map(([id, label]) => (
          <button key={id} type="button" className={active === id ? 'is-on' : ''} aria-current={active === id ? 'true' : undefined} onClick={() => go(id)}>
            {active === id ? <motion.span layoutId="s4-subnav-on" className="s4-subnav-on" /> : null}
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="s4-panels">
        <Panel i={0} id="profile" title="Profile" desc="How you sign in and who bills are made by.">
          <div className="s4-profile">
            <span className="s4-av-lg">{USER.initials}</span>
            <div className="s4-grow">
              <b>{USER.name}</b>
              <small>
                {USER.role} · Sharma Traders · signed in with phone
              </small>
            </div>
            <button type="button" className="s4-btn">
              Change photo
            </button>
          </div>
          <Row label="Phone" hint="Used to sign in with a one-time code">
            <span className="s4-val mono">
              {USER.phone} <BadgeCheck size={15} className="s4-ok" />
            </span>
          </Row>
          <Row label="Email" hint="Bill copies and receipts">
            <input className="s4-input" defaultValue={USER.email} />
          </Row>
        </Panel>

        <Panel i={1} id="business" title="Business" desc="Printed on every bill, price tag, standee and visiting card." right={<Status tone="good">GSTIN verified</Status>}>
          <Row label="Legal name">
            <input className="s4-input" defaultValue={BUSINESS.name} />
          </Row>
          <Row label="GSTIN" hint="State 27 · Maharashtra">
            <input className="s4-input mono" defaultValue={BUSINESS.gstin} />
          </Row>
          <Row label="Address">
            <input className="s4-input" defaultValue={BUSINESS.address} />
          </Row>
          <Row label="UPI ID" hint="Makes the scan-to-pay QR on bills">
            <input className="s4-input mono" defaultValue={BUSINESS.upiId} />
          </Row>
          <Row label="Bank" hint="Printed under the QR">
            <span className="s4-val">
              {BUSINESS.bankName} · A/c ••7364 · {BUSINESS.ifsc}
            </span>
          </Row>
          <Row label="Bill numbers" hint="Resets every financial year">
            <span className="s4-val mono">ST/26-27/149 next · EST/26-27/032</span>
          </Row>
          <Row label="Composition scheme" hint="Issue bills of supply without GST">
            <Switch on={composition} set={setComposition} label="Composition scheme" />
          </Row>
        </Panel>

        <Panel i={2} id="plan" title="Plan & storage" desc="Cloud sync keeps the phone app and this browser in step." right={<Status tone="good">Plus</Status>}>
          <div className="s4-plans">
            <div className="s4-planc">
              <b>Free</b>
              <span className="mono">₹0</span>
              <ul>
                <li>Bills and documents in this browser</li>
                <li>Direct printing over Bluetooth or USB</li>
                <li>500 MB, one phone</li>
              </ul>
            </div>
            <div className="s4-planc is-on">
              <b>
                Plus <Check size={15} strokeWidth={3} />
              </b>
              <span className="mono">
                ₹99<small>/month · billed via UPI autopay</small>
              </span>
              <ul>
                <li>Sync across phone, tablet and web</li>
                <li>Print from anywhere through your phone</li>
                <li>10 GB · Assistant · Connected AIs</li>
              </ul>
            </div>
          </div>
          <div className="s4-store">
            <div className="s4-store-t">
              <b className="mono">{used.toFixed(1)} GB</b>
              <span className="s4-muted">of 10 GB · renews 14 Jan 2027</span>
            </div>
            <div className="s4-store-bar" role="img" aria-label={STORAGE.map((s) => `${s.k} ${s.v} GB`).join(', ')}>
              {STORAGE.map((s, i) => (
                <motion.i key={s.k} style={{ background: s.c }} initial={{ width: 0 }} animate={{ width: `${s.v * 10}%` }} transition={{ duration: 0.8, delay: 0.2 + i * 0.07, ease: EASE }} />
              ))}
            </div>
            <ul className="s4-legend">
              {STORAGE.map((s) => (
                <li key={s.k}>
                  <i style={{ background: s.c }} />
                  {s.k} <span className="mono">{s.v} GB</span>
                </li>
              ))}
            </ul>
          </div>
        </Panel>

        <Panel i={3} id="devices" title="Devices" desc="Signed in to your Seznik account. Print-from-anywhere jobs go to the main phone.">
          <ul className="s4-devs">
            {DEVICES.map((d) => (
              <li key={d.id}>
                <span className="s4-dev-ic">{d.kind === 'phone' ? <Smartphone size={17} /> : d.kind === 'tablet' ? <Tablet size={17} /> : <Laptop size={17} />}</span>
                <span className="s4-grow">
                  <b>
                    {d.name} {d.main ? <em className="s4-new">Main phone</em> : null}
                  </b>
                  <small>{d.detail}</small>
                </span>
                {d.seen === 'Online now' ? <Status tone="good">Online</Status> : d.seen === 'This device' ? <Status tone="info">This device</Status> : <Status tone="muted">{d.seen}</Status>}
                {d.seen !== 'This device' ? (
                  <button type="button" className="s4-btn is-sm">
                    Sign out
                  </button>
                ) : (
                  <span className="s4-btn-ph" />
                )}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel i={4} id="assistant" title="Seznik Assistant" desc="Make and print bills by chatting. It runs on your own AI key; chats stay between you and the provider." right={<Status tone="good">Key works</Status>}>
          <Row label="Provider">
            <div className="s4-seg" role="radiogroup" aria-label="AI provider">
              {(
                [
                  ['claude', 'Claude'],
                  ['gemini', 'Gemini'],
                  ['chatgpt', 'ChatGPT'],
                ] as const
              ).map(([k, l]) => (
                <button key={k} type="button" role="radio" aria-checked={provider === k} className={provider === k ? 'is-on' : ''} onClick={() => setProvider(k)}>
                  {l}
                </button>
              ))}
            </div>
          </Row>
          <Row label="API key" hint="Stored encrypted on your account">
            <span className="s4-keyrow">
              <input className="s4-input mono" readOnly value={provider === 'claude' ? 'sk-ant-api03-••••••••••••4f2a' : ''} placeholder="Paste a key to switch" />
              <button type="button" className="s4-btn">
                Test
              </button>
            </span>
          </Row>
        </Panel>

        <Panel i={5} id="ais" title="Connected AIs" desc="AI apps that can create, edit and print bills on your Seznik account (MCP).">
          <ul className="s4-devs">
            {[
              { n: 'Claude Desktop', s: 'Bills: read, create, print · since 3 Dec' },
              { n: 'Cursor', s: 'Bills and business profile: read · since 11 Nov' },
            ].map((a) => (
              <li key={a.n}>
                <span className="s4-dev-ic">
                  <Bot size={17} />
                </span>
                <span className="s4-grow">
                  <b>{a.n}</b>
                  <small>{a.s}</small>
                </span>
                <button type="button" className="s4-btn is-sm is-danger">
                  Disconnect
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="s4-prompt"
            onClick={() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}>
            <span>
              <small>Connect another AI with one prompt</small>
              <code>Read seznik.in/mcp.md and connect me to Seznik</code>
            </span>
            {copied ? <Check size={16} strokeWidth={3} /> : <Copy size={16} />}
          </button>
        </Panel>

        <Panel i={6} id="printer" title="Printer" desc="Seznik A4 HD · connected directly to this browser." right={<Status tone="good">Connected</Status>}>
          <Row label="Connection" hint="Chrome or Edge">
            <div className="s4-seg" role="group" aria-label="Connection">
              <button type="button" aria-pressed={link === 'bt'} className={link === 'bt' ? 'is-on' : ''} onClick={() => setLink('bt')}>
                Bluetooth
              </button>
              <button type="button" aria-pressed={link === 'usb'} className={link === 'usb' ? 'is-on' : ''} onClick={() => setLink('usb')}>
                USB cable
              </button>
            </div>
          </Row>
          <Row label="Darkness" hint="2 draft · 7 standard · 12 best">
            <span className="s4-range">
              <input type="range" min={0} max={15} value={density} onChange={(e) => setDensity(Number(e.target.value))} aria-label="Darkness" />
              <b className="mono">{density}</b>
            </span>
          </Row>
          <Row label="Smooth photos" hint="Dither greys into dots">
            <Switch on={dither} set={setDither} label="Smooth photos" />
          </Row>
        </Panel>

        <Panel i={7} id="look" title="Appearance" desc="Applies to this browser.">
          <Row label="Theme">
            <div className="s4-seg" role="group" aria-label="Theme">
              {(
                [
                  ['auto', 'Auto', Monitor],
                  ['light', 'Light', Sun],
                  ['dark', 'Dark', Moon],
                ] as const
              ).map(([k, l, Icon]) => (
                <button key={k} type="button" aria-pressed={theme === k} className={theme === k ? 'is-on' : ''} onClick={() => setTheme(k)}>
                  <Icon size={14} /> {l}
                </button>
              ))}
            </div>
          </Row>
          <Row label="Numbers" hint="Indian grouping on screens and bills">
            <span className="s4-val mono">₹1,23,456.00</span>
          </Row>
        </Panel>

        <Panel i={8} id="account" title="Sign out" desc="Your bills stay in your account. Unsynced changes in this browser are kept until you sign in again.">
          <div className="s4-danger">
            <button type="button" className="s4-btn is-danger">
              <LogOut size={15} /> Sign out of this browser
            </button>
            <button type="button" className="s4-btn">
              Sign out everywhere
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
