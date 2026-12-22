import { Bot, Building2, Check, Copy, Crown, HardDrive, Laptop, LogOut, Monitor, Moon, PencilLine, Printer, Smartphone, Sparkles, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';

import { BUSINESS, DEVICES, OWNER, STORAGE } from './data';
import { CommandBox, Mark, Switch, rise, stagger, useS8, type Provider } from './parts';

const CONNECTED: { id: Provider; name: string; detail: string; on: boolean }[] = [
  { id: 'anthropic', name: 'Claude', detail: 'Connected 2 Dec · made 9 bills · used today', on: true },
  { id: 'openai', name: 'ChatGPT', detail: 'Connected 10 Dec · used 3 days ago', on: true },
  { id: 'cursor', name: 'Cursor', detail: 'Not connected', on: false },
  { id: 'gemini', name: 'Gemini', detail: 'Not connected', on: false },
];

export function Me() {
  const { toast } = useS8();
  const [provider, setProvider] = useState<'anthropic' | 'gemini' | 'openai'>('anthropic');
  const [density, setDensity] = useState(7);
  const [dither, setDither] = useState(true);
  const [theme, setTheme] = useState<'auto' | 'light' | 'dark'>('auto');

  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.div variants={rise}>
        <CommandBox
          eyebrow="Me · account and settings"
          title="What do you want to print?"
          placeholder="Ask about your account: “how much cloud storage is left?”"
          suggestions={['How much storage is left?', 'Change my UPI ID', 'Make the printer darker', 'Connect Cursor']}
        />
      </motion.div>

      <div className="s8-me">
        <div className="s8-col">
          <motion.section className="s8-card s8-pad" variants={rise}>
            <div className="s8-profile">
              <span className="s8-avatar">{OWNER.initials}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>{OWNER.name}</b>
                <span>
                  {OWNER.phone} · {OWNER.email}
                </span>
              </div>
              <button type="button" className="s8-btn s8-out s8-sm" onClick={() => toast('Edit profile')}>
                <PencilLine size={14} /> Edit
              </button>
            </div>
          </motion.section>

          <motion.section className="s8-card s8-pad" variants={rise}>
            <div className="s8-card-h">
              <span className="s8-ic" data-tone="peach">
                <Building2 size={18} />
              </span>
              <div>
                <h2>Business profile</h2>
                <p>Printed on bills, price tags and visiting cards</p>
              </div>
              <span className="s8-sp" />
              <button type="button" className="s8-link" onClick={() => toast('Edit business profile')}>
                Edit
              </button>
            </div>
            <div className="s8-rows">
              <div className="s8-r">
                <span>Business</span>
                <b>{BUSINESS.name}</b>
              </div>
              <div className="s8-r">
                <span>GSTIN</span>
                <b>{BUSINESS.gstin} · Rajasthan</b>
              </div>
              <div className="s8-r">
                <span>Address</span>
                <b>{BUSINESS.address}</b>
              </div>
              <div className="s8-r">
                <span>UPI</span>
                <b>{BUSINESS.upiId}</b>
              </div>
              <div className="s8-r">
                <span>Bank</span>
                <b>
                  {BUSINESS.bankName} · {BUSINESS.ifsc}
                </b>
              </div>
              <div className="s8-r">
                <span>Bill design</span>
                <b>Modern · next number SEH/25-26/320</b>
              </div>
            </div>
          </motion.section>

          <motion.section className="s8-card s8-pad" variants={rise}>
            <div className="s8-card-h">
              <span className="s8-ic" data-tone="indigo">
                <Crown size={18} />
              </span>
              <div>
                <h2>Plan</h2>
                <p>Printing is always free</p>
              </div>
            </div>
            <div className="s8-plan">
              <div>
                <b>Free</b>
                <span>Every tool, unlimited printing</span>
              </div>
              <div className="s8-on">
                <b>
                  Plus <span className="s8-badge s8-ai">Current</span>
                </b>
                <span>Renews 3 Feb 2027</span>
                <ul>
                  <li>
                    <Check size={13} /> Cloud sync, phone and web
                  </li>
                  <li>
                    <Check size={13} /> Print from anywhere
                  </li>
                  <li>
                    <Check size={13} /> 5 GB backup
                  </li>
                </ul>
              </div>
            </div>
          </motion.section>

          <motion.section className="s8-card s8-pad" variants={rise}>
            <div className="s8-card-h">
              <span className="s8-ic" data-tone="mint">
                <HardDrive size={18} />
              </span>
              <div>
                <h2>Cloud storage</h2>
                <p>Everything synced from your phone and this PC</p>
              </div>
            </div>
            <div className="s8-big s8-num">
              {STORAGE.used} GB <small>of {STORAGE.total} GB · {Math.round((STORAGE.used / STORAGE.total) * 100)}% used</small>
            </div>
            <div className="s8-bar" style={{ height: 10, marginTop: 10 }} role="img" aria-label={`${STORAGE.used} of ${STORAGE.total} GB used`}>
              {STORAGE.parts.map((p, i) => (
                <motion.i key={p.label} style={{ background: p.color }} initial={{ width: 0 }} animate={{ width: `${(p.value / STORAGE.total) * 100}%` }} transition={{ delay: 0.2 + i * 0.1, duration: 0.6 }} />
              ))}
            </div>
            <div className="s8-legend">
              {STORAGE.parts.map((p) => (
                <div key={p.label}>
                  <i style={{ background: p.color }} /> {p.label} <em className="s8-num">{p.value.toFixed(2)} GB</em>
                </div>
              ))}
            </div>
          </motion.section>

          <motion.section className="s8-card s8-pad" variants={rise}>
            <div className="s8-card-h">
              <span className="s8-ic" data-tone="sky">
                <Smartphone size={18} />
              </span>
              <div>
                <h2>Devices</h2>
                <p>Signed in with your Seznik account</p>
              </div>
            </div>
            {DEVICES.map((d) => (
              <div key={d.id} className="s8-lrow">
                <span className="s8-ic" data-tone="sky">
                  {d.name.includes('PC') || d.name.includes('Mac') ? <Laptop size={17} /> : <Smartphone size={17} />}
                </span>
                <div className="grow">
                  <b>{d.name}</b>
                  <span>{d.detail}</span>
                </div>
                {d.state === 'Online' ? (
                  <span className="s8-badge" data-s="paid">
                    Online
                  </span>
                ) : d.state === 'This device' ? (
                  <span className="s8-badge">This device</span>
                ) : (
                  <button type="button" className="s8-btn s8-out s8-sm" onClick={() => toast(`${d.name} signed out`)}>
                    Sign out
                  </button>
                )}
              </div>
            ))}
          </motion.section>
        </div>

        <div className="s8-col">
          <motion.section className="s8-card s8-pad" variants={rise}>
            <div className="s8-card-h">
              <span className="s8-orb" style={{ width: 36, height: 36 }}>
                <Sparkles size={17} />
              </span>
              <div>
                <h2>Seznik Assistant</h2>
                <p>Chats on your own AI key. Seznik never sees the key in plain text.</p>
              </div>
            </div>
            <div className="s8-provs" role="group" aria-label="Provider">
              {(
                [
                  { id: 'anthropic', name: 'Claude' },
                  { id: 'gemini', name: 'Gemini' },
                  { id: 'openai', name: 'ChatGPT' },
                ] as const
              ).map((p) => (
                <motion.button key={p.id} type="button" className="s8-prov" aria-pressed={provider === p.id} onClick={() => setProvider(p.id)} whileTap={{ scale: 0.97 }}>
                  <Mark id={p.id} /> {p.name}
                </motion.button>
              ))}
            </div>
            <div className="s8-keyrow">
              {provider === 'anthropic' ? (
                <>
                  <span>Key</span> <code>sk-ant-…3f9a</code> <span className="s8-badge" data-s="paid">Working</span>
                  <span className="s8-sp" />
                  <button type="button" className="s8-link" onClick={() => toast('Replace your key')}>
                    Replace
                  </button>
                </>
              ) : (
                <>
                  <span>No {provider === 'gemini' ? 'Gemini' : 'ChatGPT'} key yet.</span>
                  <span className="s8-sp" />
                  <button type="button" className="s8-btn s8-pri s8-sm" onClick={() => toast('Paste your key')}>
                    Add key
                  </button>
                </>
              )}
            </div>
          </motion.section>

          <motion.section className="s8-card s8-pad" variants={rise}>
            <div className="s8-card-h">
              <span className="s8-ic" data-tone="rose">
                <Bot size={18} />
              </span>
              <div>
                <h2>Connected AIs</h2>
                <p>Apps that can make, edit and print bills on your account</p>
              </div>
            </div>
            {CONNECTED.map((c) => (
              <div key={c.id} className="s8-lrow">
                <Mark id={c.id} lg />
                <div className="grow">
                  <b>{c.name}</b>
                  <span>{c.detail}</span>
                </div>
                {c.on ? (
                  <button type="button" className="s8-btn s8-out s8-sm" onClick={() => toast(`${c.name} disconnected`)}>
                    Disconnect
                  </button>
                ) : (
                  <button type="button" className="s8-btn s8-soft s8-sm" onClick={() => toast('Setup prompt copied')}>
                    <Copy size={13} /> Connect
                  </button>
                )}
              </div>
            ))}
          </motion.section>

          <motion.section className="s8-card s8-pad" variants={rise} style={{ display: 'grid', gap: 12 }}>
            <div className="s8-card-h" style={{ marginBottom: 0 }}>
              <span className="s8-ic" data-tone="mint">
                <Printer size={18} />
              </span>
              <div>
                <h2>Printer</h2>
                <p>Seznik A4 HD · Bluetooth · battery 78%</p>
              </div>
              <span className="s8-sp" />
              <button type="button" className="s8-btn s8-out s8-sm" onClick={() => toast('Looking for printers…')}>
                Change
              </button>
            </div>
            <div>
              <div className="s8-kv" style={{ marginBottom: 6 }}>
                Darkness <b className="s8-num">{density} of 15</b>
              </div>
              <input className="s8-range" type="range" min={0} max={15} value={density} onChange={(e) => setDensity(Number(e.target.value))} aria-label="Print darkness" />
            </div>
            <div className="s8-toggle-row">
              Smooth photos (dither greys into dots)
              <Switch on={dither} onChange={setDither} label="Smooth photos" />
            </div>
          </motion.section>

          <motion.section className="s8-card s8-pad" variants={rise} style={{ display: 'grid', gap: 10 }}>
            <div className="s8-card-h" style={{ marginBottom: 0 }}>
              <h2>Theme</h2>
            </div>
            <div className="s8-theme" role="group" aria-label="Theme">
              {(
                [
                  { k: 'auto', t: 'Auto', i: Monitor },
                  { k: 'light', t: 'Light', i: Sun },
                  { k: 'dark', t: 'Dark', i: Moon },
                ] as const
              ).map((o) => (
                <button key={o.k} type="button" aria-pressed={theme === o.k} onClick={() => setTheme(o.k)}>
                  <o.i size={15} /> {o.t}
                </button>
              ))}
            </div>
          </motion.section>

          <motion.div variants={rise}>
            <button type="button" className="s8-signout" onClick={() => toast('Signed out')}>
              <LogOut size={16} /> Sign out
            </button>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
