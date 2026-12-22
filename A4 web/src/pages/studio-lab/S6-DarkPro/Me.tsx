import { Bluetooth, Bot, Check, Cloud, Copy, Building2, KeyRound, Laptop, LogOut, Monitor, Moon, Palette, Plug, Printer, Smartphone, Sun, Tablet, Usb, User } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState, type ReactNode } from 'react';

import { stateName } from '@/lib/bills/gst';

import type { StudioPage } from '../types';
import { BUSINESS, CONNECTED_AIS, DEVICES, USER } from './data';
import { EASE } from './shell';

const PANES = [
  { id: 'account', label: 'Account', icon: User },
  { id: 'business', label: 'Business', icon: Building2 },
  { id: 'plan', label: 'Plan & storage', icon: Cloud },
  { id: 'devices', label: 'Devices', icon: Laptop },
  { id: 'assistant', label: 'Assistant', icon: Bot },
  { id: 'mcp', label: 'Connected AIs', icon: Plug },
  { id: 'printer', label: 'Printer', icon: Printer },
  { id: 'look', label: 'Appearance', icon: Palette },
];

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="s6-srow">
      <div className="s6-srow-l">
        <b>{label}</b>
        {hint ? <small>{hint}</small> : null}
      </div>
      <div className="s6-srow-r">{children}</div>
    </div>
  );
}

function Pane({ id, title, desc, children, i }: { id: string; title: string; desc: string; children: ReactNode; i: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.section id={`s6-${id}`} className="s6-pane" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.3, ease: EASE }}>
      <header>
        <h2>{title}</h2>
        <p>{desc}</p>
      </header>
      <div className="s6-pane-b">{children}</div>
    </motion.section>
  );
}

export function Me(_: { onNavigate: (p: StudioPage) => void }) {
  const [active, setActive] = useState('account');
  const [theme, setTheme] = useState<'auto' | 'light' | 'dark'>('dark');
  const [provider, setProvider] = useState('claude');
  const [link, setLink] = useState<'usb' | 'bt'>('usb');
  const [density, setDensity] = useState(7);
  const [remote, setRemote] = useState(true);
  const [copied, setCopied] = useState(false);

  const go = (id: string) => {
    setActive(id);
    document.getElementById(`s6-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="s6-settings">
      <nav className="s6-panel s6-snav" aria-label="Settings">
        <div className="s6-snav-me">
          <span className="s6-av">{USER.initials}</span>
          <span>
            <b>{USER.name}</b>
            <small>{USER.email}</small>
          </span>
        </div>
        {PANES.map((p) => (
          <button key={p.id} type="button" className={`s6-tree-i${active === p.id ? ' on' : ''}`} onClick={() => go(p.id)}>
            <p.icon size={15} />
            <span>{p.label}</span>
          </button>
        ))}
        <span className="s6-snav-gap" />
        <button type="button" className="s6-tree-i danger">
          <LogOut size={15} />
          <span>Sign out</span>
        </button>
      </nav>

      <div className="s6-panes">
        <Pane i={0} id="account" title="Account" desc="How you sign in. Your phone and this browser share one account.">
          <Row label="Name">
            <input className="s6-in" defaultValue={USER.name} />
          </Row>
          <Row label="Phone" hint="Sign-in codes come by SMS">
            <span className="mono s6-val">{USER.phone}</span>
            <span className="s6-badge green">Verified</span>
          </Row>
          <Row label="Email">
            <span className="mono s6-val">{USER.email}</span>
          </Row>
          <Row label="Member since">
            <span className="s6-val">{USER.since}</span>
          </Row>
        </Pane>

        <Pane i={1} id="business" title="Business profile" desc="Printed on GST bills, shop kit and visiting cards.">
          <Row label="Business name">
            <input className="s6-in" defaultValue={BUSINESS.name} />
          </Row>
          <Row label="GSTIN" hint={`State ${BUSINESS.state} · ${stateName(BUSINESS.state)}`}>
            <input className="s6-in mono" defaultValue={BUSINESS.gstin} />
            <span className="s6-badge green">
              <Check size={10} strokeWidth={3} /> Valid
            </span>
          </Row>
          <Row label="Address">
            <textarea className="s6-in" rows={2} defaultValue={BUSINESS.address} />
          </Row>
          <Row label="UPI ID" hint="Makes the pay-by-UPI QR">
            <input className="s6-in mono" defaultValue={BUSINESS.upiId} />
          </Row>
          <Row label="Bank" hint={BUSINESS.bankName}>
            <span className="mono s6-val">
              {BUSINESS.accountNo} · {BUSINESS.ifsc}
            </span>
          </Row>
          <Row label="Bill numbers" hint="Next: KS/25-26/088">
            <input className="s6-in mono narrow" defaultValue={BUSINESS.prefix} />
          </Row>
        </Pane>

        <Pane i={2} id="plan" title="Plan & storage" desc="Cloud sync keeps bills, files and settings the same on every device.">
          <div className="s6-plancard">
            <div>
              <span className="s6-badge green">PLUS</span>
              <b>Seznik Plus · yearly</b>
              <small>₹999 a year · renews 9 Jun 2026 · UPI autopay</small>
            </div>
            <button type="button" className="s6-btn">
              Manage plan
            </button>
          </div>
          <div className="s6-storage">
            <div className="s6-meter-row">
              <span>Cloud storage</span>
              <b className="mono">1.3 GB of 5 GB</b>
            </div>
            <span className="s6-meter seg">
              <i className="a" style={{ width: '9%' }} />
              <i className="b" style={{ width: '11%' }} />
              <i className="c" style={{ width: '6%' }} />
            </span>
            <div className="s6-key">
              <span>
                <i className="a" /> Bills 0.45 GB
              </span>
              <span>
                <i className="b" /> Scans 0.55 GB
              </span>
              <span>
                <i className="c" /> Photos 0.3 GB
              </span>
            </div>
          </div>
          <Row label="Free plan" hint="This browser only, no sync, 1 device">
            <button type="button" className="s6-link">
              Compare plans
            </button>
          </Row>
        </Pane>

        <Pane i={3} id="devices" title="Devices" desc="Signed in with your account. Print from anywhere sends jobs to the phone with the printer.">
          {DEVICES.map((d) => (
            <Row key={d.id} label={d.name} hint={`${d.detail} · ${d.seen}`}>
              {d.printer ? <span className="s6-badge green">Printer phone</span> : null}
              <span className="s6-devic">{d.phone ? <Smartphone size={14} /> : d.name.startsWith('iPad') ? <Tablet size={14} /> : <Monitor size={14} />}</span>
              {d.seen !== 'This device' ? (
                <button type="button" className="s6-link danger">
                  Sign out
                </button>
              ) : null}
            </Row>
          ))}
          <Row label="Print from anywhere" hint="Jobs from this browser go to Galaxy S24 when no printer is connected here">
            <label className="s6-toggle">
              <input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} />
              <span className="s6-toggle-ui" aria-hidden="true" />
              <span className="sr">Print from anywhere</span>
            </label>
          </Row>
        </Pane>

        <Pane i={4} id="assistant" title="Seznik Assistant" desc="Make and print GST bills by chatting, with your own Claude, Gemini or ChatGPT key.">
          <div className="s6-provs" role="radiogroup" aria-label="Provider">
            {[
              { id: 'claude', name: 'Claude', sub: 'Anthropic key · …4f2a' },
              { id: 'gemini', name: 'Gemini', sub: 'Add a Google AI key' },
              { id: 'chatgpt', name: 'ChatGPT', sub: 'Add an OpenAI key' },
            ].map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={provider === p.id} className={`s6-prov${provider === p.id ? ' on' : ''}`} onClick={() => setProvider(p.id)}>
                <span className={`s6-prov-m p-${p.id}`}>{p.name[0]}</span>
                <span>
                  <b>{p.name}</b>
                  <small>{p.sub}</small>
                </span>
                {provider === p.id ? <Check size={14} className="s6-prov-ok" /> : null}
              </button>
            ))}
          </div>
          <Row label="API key" hint="Encrypted on your account; only used for your chats">
            <span className="mono s6-val">sk-ant-••••••••••4f2a</span>
            <button type="button" className="s6-btn sm">
              <KeyRound size={12} /> Replace
            </button>
          </Row>
          <Row label="Can print" hint="Ask before sending anything to the printer">
            <label className="s6-toggle">
              <input type="checkbox" defaultChecked />
              <span className="s6-toggle-ui" aria-hidden="true" />
              <span className="sr">Ask before printing</span>
            </label>
          </Row>
        </Pane>

        <Pane i={5} id="mcp" title="Connected AIs" desc="Claude, ChatGPT, Cursor and Gemini on your Seznik account, through MCP.">
          {CONNECTED_AIS.map((c) => (
            <Row key={c.id} label={c.name} hint={`${c.scope} · last used ${c.last}`}>
              <span className="s6-live" />
              <button type="button" className="s6-link danger">
                Disconnect
              </button>
            </Row>
          ))}
          <div className="s6-code">
            <code>https://api.seznik.in/mcp</code>
            <button type="button" className="s6-btn sm" onClick={() => setCopied(true)}>
              {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? 'Copied' : 'Copy URL'}
            </button>
          </div>
        </Pane>

        <Pane i={6} id="printer" title="Printer" desc="The website connects to the printer directly (Chrome or Edge).">
          <Row label="A4 HD" hint="Connected · paper loaded · battery 76%">
            <span className="s6-live" />
            <button type="button" className="s6-btn sm">
              <Printer size={12} /> Test page
            </button>
          </Row>
          <Row label="Connection">
            <div className="s6-seg">
              <button type="button" className={link === 'usb' ? 'on' : ''} onClick={() => setLink('usb')}>
                <Usb size={13} /> USB (Web Serial)
              </button>
              <button type="button" className={link === 'bt' ? 'on' : ''} onClick={() => setLink('bt')}>
                <Bluetooth size={13} /> Bluetooth
              </button>
            </div>
          </Row>
          <Row label="Default density" hint="The app uses 2 for draft, 7 standard and 12 best">
            <input type="range" min={1} max={15} value={density} onChange={(e) => setDensity(Number(e.target.value))} className="s6-range" aria-label="Density" />
            <b className="mono s6-val">{density}</b>
          </Row>
          <Row label="Paper">
            <select className="s6-in narrow" defaultValue="sheet">
              <option value="sheet">A4 thermal sheet</option>
              <option value="roll">A4 thermal roll</option>
            </select>
          </Row>
        </Pane>

        <Pane i={7} id="look" title="Appearance" desc="Auto follows your device’s light or dark setting.">
          <div className="s6-themes" role="radiogroup" aria-label="Theme">
            {(
              [
                ['auto', 'Auto', Monitor],
                ['light', 'Light', Sun],
                ['dark', 'Dark', Moon],
              ] as const
            ).map(([id, label, Icon]) => (
              <button key={id} type="button" role="radio" aria-checked={theme === id} className={`s6-theme t-${id}${theme === id ? ' on' : ''}`} onClick={() => setTheme(id)}>
                <span className="s6-theme-pv" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span>
                  <Icon size={13} /> {label}
                </span>
              </button>
            ))}
          </div>
          <div className="s6-signout">
            <button type="button" className="s6-btn danger">
              <LogOut size={14} /> Sign out of Seznik
            </button>
          </div>
        </Pane>
      </div>
    </div>
  );
}
