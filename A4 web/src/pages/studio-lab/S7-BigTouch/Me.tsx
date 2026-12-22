import { Bot, Building2, Check, Crown, HardDrive, Laptop, LogOut, Monitor, Moon, PencilLine, Printer, Smartphone, Sparkles, Sun, Tablet } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';

import { BUSINESS, DEVICES, OWNER, STORAGE } from './data';
import { Hi, Mark, Switch, rise, stagger, useS7 } from './parts';

const PROVIDERS = [
  { id: 'anthropic' as const, name: 'Claude', note: 'Key saved' },
  { id: 'gemini' as const, name: 'Gemini', note: 'Not set' },
  { id: 'openai' as const, name: 'ChatGPT', note: 'Not set' },
];

const CONNECTED = [
  { id: 'anthropic' as const, name: 'Claude desktop app', detail: 'Made 12 bills · last used today', on: true },
  { id: 'openai' as const, name: 'ChatGPT', detail: 'Connected 3 Dec · last used 5 days ago', on: true },
  { id: 'cursor' as const, name: 'Cursor', detail: 'Not connected', on: false },
];

export function Me() {
  const { openPrinter, toast } = useS7();
  const [provider, setProvider] = useState<'anthropic' | 'gemini' | 'openai'>('anthropic');
  const [darkness, setDarkness] = useState<'light' | 'normal' | 'dark'>('normal');
  const [theme, setTheme] = useState<'auto' | 'light' | 'dark'>('light');
  const [dither, setDither] = useState(true);

  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.div className="s7-card s7-profile" variants={rise}>
        <span className="s7-avatar">{OWNER.initials}</span>
        <div className="grow">
          <h1>{OWNER.name}</h1>
          <p>
            {OWNER.phone} · {OWNER.email}
          </p>
          <span className="s7-plusbadge">
            <Crown size={16} /> Seznik Plus member
          </span>
        </div>
        <button type="button" className="s7-btn ghost" onClick={() => toast('Edit your name and phone')}>
          <PencilLine size={20} /> Edit profile
        </button>
      </motion.div>

      <div className="s7-me-grid">
        <div className="s7-me-col">
          <motion.section className="s7-card s7-card-pad" variants={rise}>
            <div className="s7-card-h">
              <span className="s7-ico" data-tone="saffron">
                <Building2 size={26} />
              </span>
              <div>
                <h2>Your business</h2>
                <Hi>दुकान की जानकारी · printed on every bill</Hi>
              </div>
            </div>
            <div className="s7-biz">
              <div className="s7-biz-row">
                <span>Name</span>
                <b>{BUSINESS.name}</b>
              </div>
              <div className="s7-biz-row">
                <span>GSTIN</span>
                <b>{BUSINESS.gstin}</b>
              </div>
              <div className="s7-biz-row">
                <span>Address</span>
                <b>{BUSINESS.address}</b>
              </div>
              <div className="s7-biz-row">
                <span>UPI ID</span>
                <b>{BUSINESS.upiId}</b>
              </div>
              <div className="s7-biz-row">
                <span>Bill numbers</span>
                <b>SGS/25-26/242 is next</b>
              </div>
            </div>
            <button type="button" className="s7-btn soft block" style={{ marginTop: 14 }} onClick={() => toast('Edit business details')}>
              <PencilLine size={20} /> Edit business details
            </button>
          </motion.section>

          <motion.section className="s7-card s7-card-pad" variants={rise}>
            <div className="s7-card-h">
              <span className="s7-ico" data-tone="sun">
                <Crown size={26} />
              </span>
              <div>
                <h2>Your plan</h2>
                <Hi>प्लान</Hi>
              </div>
            </div>
            <div className="s7-plans">
              <div className="s7-plan">
                <b>Free</b>
                <span className="s7-sub">Printing is always free</span>
                <ul>
                  <li>
                    <Check size={17} /> Every tool and template
                  </li>
                  <li>
                    <Check size={17} /> Unlimited printing
                  </li>
                </ul>
              </div>
              <div className="s7-plan on">
                <b>
                  Plus <span className="s7-pill" data-s="partial" style={{ height: 26, fontSize: 13 }}>Your plan</span>
                </b>
                <span className="s7-sub">Renews 14 Jan 2027</span>
                <ul>
                  <li>
                    <Check size={17} /> Sync phone and website
                  </li>
                  <li>
                    <Check size={17} /> Print from anywhere
                  </li>
                  <li>
                    <Check size={17} /> 5 GB cloud backup
                  </li>
                </ul>
              </div>
            </div>
          </motion.section>

          <motion.section className="s7-card s7-card-pad" variants={rise}>
            <div className="s7-card-h">
              <span className="s7-ico" data-tone="teal">
                <HardDrive size={26} />
              </span>
              <div>
                <h2>Cloud storage</h2>
                <Hi>क्लाउड स्टोरेज</Hi>
              </div>
            </div>
            <div className="s7-storage-big num">
              {STORAGE.used} GB <small>of {STORAGE.total} GB used</small>
            </div>
            <div className="s7-meter big" role="img" aria-label={`${STORAGE.used} of ${STORAGE.total} GB used`}>
              {STORAGE.parts.map((p, i) => (
                <motion.i
                  key={p.label}
                  data-tone={p.tone}
                  style={{ background: 'var(--t)' }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(p.value / STORAGE.total) * 100}%` }}
                  transition={{ delay: 0.2 + i * 0.12, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                />
              ))}
            </div>
            <div className="s7-legend">
              {STORAGE.parts.map((p) => (
                <div key={p.label} data-tone={p.tone}>
                  <i /> {p.label} <span className="num">{p.value.toFixed(2)} GB</span>
                </div>
              ))}
            </div>
          </motion.section>

          <motion.section className="s7-card s7-card-pad" variants={rise}>
            <div className="s7-card-h">
              <span className="s7-ico" data-tone="sky">
                <Smartphone size={26} />
              </span>
              <div>
                <h2>Your devices</h2>
                <Hi>फ़ोन और लैपटॉप</Hi>
              </div>
            </div>
            <div className="s7-list-rows">
              {DEVICES.map((d) => (
                <div key={d.id} className="s7-lrow">
                  <span className="s7-ico sm" data-tone={d.icon === 'laptop' ? 'teal' : 'sky'}>
                    {d.icon === 'phone' ? <Smartphone size={22} /> : d.icon === 'laptop' ? <Laptop size={22} /> : <Tablet size={22} />}
                  </span>
                  <div className="grow">
                    <b>{d.name}</b>
                    <span>{d.detail}</span>
                  </div>
                  {d.seen === 'Online now' ? (
                    <span className="s7-pill" data-s="paid">Online</span>
                  ) : d.seen === 'This device' ? (
                    <span className="s7-pill" data-s="printed">This one</span>
                  ) : (
                    <button type="button" className="s7-btn ghost" onClick={() => toast(`${d.name} signed out`)}>
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </motion.section>
        </div>

        <div className="s7-me-col">
          <motion.section className="s7-card s7-card-pad" variants={rise}>
            <div className="s7-card-h">
              <span className="s7-ico" data-tone="violet">
                <Sparkles size={26} />
              </span>
              <div>
                <h2>Seznik Assistant</h2>
                <Hi>AI सहायक · uses your own AI key</Hi>
              </div>
            </div>
            <div className="s7-provs" role="group" aria-label="AI provider">
              {PROVIDERS.map((p) => (
                <motion.button key={p.id} type="button" className="s7-prov" aria-pressed={provider === p.id} onClick={() => setProvider(p.id)} whileTap={{ scale: 0.96 }}>
                  {provider === p.id ? (
                    <span className="check">
                      <Check size={15} strokeWidth={3} />
                    </span>
                  ) : null}
                  <Mark id={p.id} lg />
                  {p.name}
                  <small>{p.id === provider ? 'In use' : p.note}</small>
                </motion.button>
              ))}
            </div>
            <div className="s7-keyline">
              <span>Key</span>
              <code>{provider === 'anthropic' ? 'sk-ant-••••••3f9a' : 'Not added yet'}</code>
              <span className="sp" />
              <button type="button" className="s7-link" onClick={() => toast('Paste your new key')}>
                {provider === 'anthropic' ? 'Change key' : 'Add key'}
              </button>
            </div>
          </motion.section>

          <motion.section className="s7-card s7-card-pad" variants={rise}>
            <div className="s7-card-h">
              <span className="s7-ico" data-tone="rose">
                <Bot size={26} />
              </span>
              <div>
                <h2>Connected AIs</h2>
                <Hi>These apps can make, edit and print your bills</Hi>
              </div>
            </div>
            <div className="s7-list-rows">
              {CONNECTED.map((c) => (
                <div key={c.id} className="s7-lrow">
                  <Mark id={c.id} lg />
                  <div className="grow">
                    <b>{c.name}</b>
                    <span>{c.detail}</span>
                  </div>
                  {c.on ? (
                    <button type="button" className="s7-btn ghost" onClick={() => toast(`${c.name} disconnected`)}>
                      Disconnect
                    </button>
                  ) : (
                    <button type="button" className="s7-btn soft" onClick={() => toast('Copy the one-line setup prompt')}>
                      Connect
                    </button>
                  )}
                </div>
              ))}
            </div>
          </motion.section>

          <motion.section className="s7-card s7-card-pad" variants={rise}>
            <div className="s7-card-h">
              <span className="s7-ico" data-tone="leaf">
                <Printer size={26} />
              </span>
              <div>
                <h2>Printer</h2>
                <Hi>प्रिंटर</Hi>
              </div>
              <span className="sp" />
              <button type="button" className="s7-link" onClick={() => openPrinter()}>
                Change
              </button>
            </div>
            <div className="s7-printer" style={{ marginBottom: 18 }}>
              <div className="s7-printer-photo" style={{ width: 120, height: 92 }}>
                <img src="/printers/a4-hd.webp" alt="" style={{ width: 104 }} />
              </div>
              <div>
                <b style={{ fontSize: 19, fontWeight: 800 }}>Seznik A4 HD</b>
                <div className="s7-sub">Bluetooth · battery 78% · ready</div>
              </div>
            </div>
            <p className="s7-label">How dark to print</p>
            <div className="s7-dark3" role="group" aria-label="Print darkness">
              {(
                [
                  { k: 'light', t: 'Light', s: 'Saves battery', c: '#b9b2a6' },
                  { k: 'normal', t: 'Normal', s: 'Most pages', c: '#5c564c' },
                  { k: 'dark', t: 'Dark', s: 'Photos, stamps', c: '#1d1a16' },
                ] as const
              ).map((o) => (
                <button key={o.k} type="button" aria-pressed={darkness === o.k} onClick={() => setDarkness(o.k)}>
                  <span className="s7-swatch" style={{ ['--sw' as string]: o.c }} />
                  {o.t}
                  <small>{o.s}</small>
                </button>
              ))}
            </div>
            <div className="s7-switch-row" style={{ marginTop: 12 }}>
              <span>Smooth photos into dots</span>
              <Switch on={dither} onChange={setDither} label="Smooth photos" />
            </div>
          </motion.section>

          <motion.section className="s7-card s7-card-pad" variants={rise}>
            <div className="s7-card-h">
              <span className="s7-ico" data-tone="sky">
                <Sun size={26} />
              </span>
              <div>
                <h2>Look</h2>
                <Hi>रंग</Hi>
              </div>
            </div>
            <div className="s7-dark3" role="group" aria-label="Theme">
              {(
                [
                  { k: 'auto', t: 'Auto', icon: Monitor },
                  { k: 'light', t: 'Light', icon: Sun },
                  { k: 'dark', t: 'Dark', icon: Moon },
                ] as const
              ).map((o) => (
                <button key={o.k} type="button" aria-pressed={theme === o.k} onClick={() => setTheme(o.k)}>
                  <o.icon size={24} />
                  {o.t}
                </button>
              ))}
            </div>
          </motion.section>
        </div>
      </div>

      <motion.div className="s7-signout" variants={rise}>
        <button type="button" className="s7-btn danger big block" onClick={() => toast('Signed out of this browser')}>
          <LogOut size={24} /> Sign out <span className="hi opt">· लॉग आउट</span>
        </button>
      </motion.div>
    </motion.div>
  );
}
