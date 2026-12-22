import { Bluetooth, Check, Copy, KeyRound, Laptop, LogOut, Monitor, Moon, Pencil, Plug, Plus, Printer, Smartphone, Sun, Usb } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';

import { stateName } from '@/lib/bills/gst';

import type { StudioPage } from '../types';
import { AI_PROVIDERS, BUSINESS, CONNECTED_AIS, DEVICES, USER } from './data';
import { EASE } from './shell';

const rise = (i: number, reduce: boolean | null) => ({
  initial: reduce ? { opacity: 0 } : { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { delay: 0.05 + i * 0.06, duration: 0.45, ease: EASE },
});

export function Me({ onNavigate }: { onNavigate: (p: StudioPage) => void }) {
  const reduce = useReducedMotion();
  const [theme, setTheme] = useState<'auto' | 'light' | 'dark'>('auto');
  const [provider, setProvider] = useState<string>('claude');
  const [density, setDensity] = useState(7);
  const [link, setLink] = useState<'bt' | 'usb'>('bt');
  const [copied, setCopied] = useState(false);
  const densityName = density <= 3 ? 'Draft' : density <= 8 ? 'Standard' : 'Best';

  return (
    <div className="s5-me">
      <header className="s5-me-h">
        <p className="s5-date">Me</p>
        <h1>Your desk, your business, your printer.</h1>
      </header>

      <div className="s5-me-grid">
        <div className="s5-me-col">
          <motion.section className="s5-badge" {...rise(0, reduce)} aria-label="Profile">
            <span className="s5-lanyard" aria-hidden="true" />
            <span className="s5-badge-clip" aria-hidden="true" />
            <div className="s5-badge-top">
              <span>SEZNIK A4</span>
              <em>Plus member</em>
            </div>
            <span className="s5-badge-photo">{USER.initials}</span>
            <b className="s5-badge-name">{USER.name}</b>
            <small>Proprietor, {BUSINESS.name}</small>
            <dl className="s5-badge-dl">
              <div>
                <dt>Phone</dt>
                <dd>{USER.phone}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{USER.email}</dd>
              </div>
              <div>
                <dt>Since</dt>
                <dd>{USER.since}</dd>
              </div>
            </dl>
            <button type="button" className="s5-btn paper sm">
              <Pencil size={13} /> Edit profile
            </button>
          </motion.section>

          <motion.section className="s5-card" {...rise(1, reduce)} aria-labelledby="s5-theme-h">
            <p className="s5-eyebrow" id="s5-theme-h">
              Look
            </p>
            <div className="s5-swatches" role="radiogroup" aria-label="Theme">
              {(
                [
                  ['auto', 'Auto', Monitor],
                  ['light', 'Light', Sun],
                  ['dark', 'Dark', Moon],
                ] as const
              ).map(([id, label, Icon]) => (
                <button key={id} type="button" role="radio" aria-checked={theme === id} className={`s5-swatch ${id}${theme === id ? ' on' : ''}`} onClick={() => setTheme(id)}>
                  <span className="s5-swatch-paper" aria-hidden="true">
                    <i />
                    <i />
                  </span>
                  <span>
                    <Icon size={13} /> {label}
                  </span>
                </button>
              ))}
            </div>
            <p className="s5-small muted">Auto follows your computer’s light or dark setting.</p>
          </motion.section>

          <motion.button type="button" className="s5-signout" {...rise(2, reduce)}>
            <LogOut size={16} /> Sign out
          </motion.button>
        </div>

        <div className="s5-me-col center">
          <motion.section className="s5-letterhead" {...rise(1, reduce)} aria-label="Business profile">
            <header>
              <div>
                <b>{BUSINESS.name}</b>
                <small>Wholesale grocery &amp; provisions</small>
              </div>
              <button type="button" className="s5-btn ink sm" onClick={() => onNavigate('bills')}>
                <Pencil size={13} /> Edit
              </button>
            </header>
            <p className="s5-lh-addr">{BUSINESS.address}</p>
            <dl className="s5-lh-dl">
              <div>
                <dt>GSTIN</dt>
                <dd className="mono">{BUSINESS.gstin}</dd>
              </div>
              <div>
                <dt>State</dt>
                <dd>
                  {BUSINESS.state} · {stateName(BUSINESS.state)}
                </dd>
              </div>
              <div>
                <dt>UPI ID</dt>
                <dd className="mono">{BUSINESS.upiId}</dd>
              </div>
              <div>
                <dt>Bank</dt>
                <dd>
                  {BUSINESS.bankName}
                  <br />
                  <span className="mono">A/c {BUSINESS.accountNo} · {BUSINESS.ifsc}</span>
                </dd>
              </div>
              <div>
                <dt>Bill numbers</dt>
                <dd className="mono">ST/25-26/143 next</dd>
              </div>
              <div>
                <dt>Bill design</dt>
                <dd>Classic, with UPI QR</dd>
              </div>
            </dl>
            <p className="s5-lh-terms">“{BUSINESS.terms}”</p>
            <p className="s5-small muted">Used by GST bills, the shop kit and visiting cards.</p>
          </motion.section>

          <motion.section className="s5-card" {...rise(2, reduce)} aria-labelledby="s5-ai-h">
            <div className="s5-card-h">
              <div>
                <p className="s5-eyebrow" id="s5-ai-h">
                  Seznik Assistant
                </p>
                <b>Make and print by chatting, on your own key</b>
              </div>
              <span className="s5-ok">
                <Check size={12} strokeWidth={3} /> Ready
              </span>
            </div>
            <div className="s5-providers" role="radiogroup" aria-label="AI provider">
              {AI_PROVIDERS.map((p) => (
                <button key={p.id} type="button" role="radio" aria-checked={provider === p.id} className={`s5-prov${provider === p.id ? ' on' : ''}`} onClick={() => setProvider(p.id)}>
                  <span className={`s5-prov-mark p-${p.id}`} aria-hidden="true">
                    {p.name[0]}
                  </span>
                  <span>
                    <b>{p.name}</b>
                    <small>{p.key && provider === p.id ? <span className="mono">{p.key}</span> : p.key ? 'Key saved' : `Add a ${p.by} key`}</small>
                  </span>
                </button>
              ))}
            </div>
            <p className="s5-small muted">
              <KeyRound size={12} /> Your key stays encrypted on your account. Seznik never pays for or reads your chats.
            </p>
          </motion.section>

          <motion.section className="s5-card" {...rise(3, reduce)} aria-labelledby="s5-mcp-h">
            <div className="s5-card-h">
              <div>
                <p className="s5-eyebrow" id="s5-mcp-h">
                  Connected AIs
                </p>
                <b>AI apps that can use your Seznik account</b>
              </div>
              <button type="button" className="s5-btn paper sm">
                <Plus size={13} /> Connect an AI
              </button>
            </div>
            <ul className="s5-list">
              {CONNECTED_AIS.map((c) => (
                <li key={c.id}>
                  <span className="s5-list-ico">
                    <Plug size={15} />
                  </span>
                  <span className="s5-list-t">
                    <b>{c.name}</b>
                    <small>
                      {c.scope} · {c.last}
                    </small>
                  </span>
                  <button type="button" className="s5-link danger">
                    Disconnect
                  </button>
                </li>
              ))}
            </ul>
            <div className="s5-copyrow">
              <code>https://api.seznik.in/mcp</code>
              <button type="button" className="s5-btn paper sm" onClick={() => setCopied(true)}>
                {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </motion.section>
        </div>

        <div className="s5-me-col">
          <motion.section className="s5-ticket big" {...rise(1, reduce)} aria-label="Plan and storage">
            <div className="s5-ticket-main">
              <p className="s5-eyebrow">Your plan</p>
              <b className="s5-ticket-plan">Seznik Plus</b>
              <small>₹999 a year · renews 14 Mar 2026</small>
            </div>
            <div className="s5-ticket-stub">
              <div className="s5-store-bar" role="meter" aria-valuemin={0} aria-valuemax={5} aria-valuenow={1.3} aria-label="Cloud storage, 1.3 of 5 GB used">
                <i className="a" style={{ width: '8%' }} />
                <i className="b" style={{ width: '12%' }} />
                <i className="c" style={{ width: '6%' }} />
              </div>
              <div className="s5-store-key">
                <span>
                  <i className="a" /> Bills 0.4 GB
                </span>
                <span>
                  <i className="b" /> Scans 0.6 GB
                </span>
                <span>
                  <i className="c" /> Photos 0.3 GB
                </span>
              </div>
              <small>
                <b>1.3 GB</b> of 5 GB cloud storage used
              </small>
              <div className="s5-hello-cta">
                <button type="button" className="s5-btn paper sm">
                  Manage plan
                </button>
                <button type="button" className="s5-link">
                  Compare Free and Plus
                </button>
              </div>
            </div>
          </motion.section>

          <motion.section className="s5-card" {...rise(2, reduce)} aria-labelledby="s5-pr-h">
            <div className="s5-card-h">
              <div>
                <p className="s5-eyebrow" id="s5-pr-h">
                  Printer
                </p>
                <b>A4 Lite</b>
              </div>
              <span className="s5-ok">
                <Check size={12} strokeWidth={3} /> Connected
              </span>
            </div>
            <div className="s5-seg" role="radiogroup" aria-label="Connect with">
              <button type="button" role="radio" aria-checked={link === 'bt'} className={link === 'bt' ? 'on' : ''} onClick={() => setLink('bt')}>
                <Bluetooth size={13} /> Bluetooth
              </button>
              <button type="button" role="radio" aria-checked={link === 'usb'} className={link === 'usb' ? 'on' : ''} onClick={() => setLink('usb')}>
                <Usb size={13} /> USB cable
              </button>
            </div>
            <label className="s5-range">
              <span>
                Darkness <b>{density} · {densityName}</b>
              </span>
              <input type="range" min={1} max={15} value={density} onChange={(e) => setDensity(Number(e.target.value))} />
              <small>The app uses 2 for draft, 7 standard and 12 best.</small>
            </label>
            <div className="s5-hello-cta">
              <button type="button" className="s5-btn paper sm">
                <Printer size={13} /> Test page
              </button>
              <button type="button" className="s5-link danger">
                Forget printer
              </button>
            </div>
          </motion.section>

          <motion.section className="s5-card" {...rise(3, reduce)} aria-labelledby="s5-dev-h">
            <p className="s5-eyebrow" id="s5-dev-h">
              Devices on your account
            </p>
            <ul className="s5-list">
              {DEVICES.map((d) => (
                <li key={d.id}>
                  <span className="s5-list-ico">{d.kind === 'phone' ? <Smartphone size={15} /> : <Laptop size={15} />}</span>
                  <span className="s5-list-t">
                    <b>
                      {d.name} {d.primary ? <em className="s5-tagmini">Printer phone</em> : null}
                    </b>
                    <small>
                      {d.detail} · {d.seen}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
