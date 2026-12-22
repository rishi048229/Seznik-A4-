import { ArrowUpRight, Bot, KeyRound, Laptop, LogOut, Monitor, Moon, Plus, Smartphone, Sun, Usb } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';

import { billHtml } from '@/lib/bills/bill-html';
import type { BillTemplate } from '@/lib/bills/types';
import { DEVICES, OPEN_LINES, PRINTER, PROFILE, STORAGE, USER, makeBill } from './data';
import { HtmlPage, Scaled } from './docs';
import { Desk, EASE, Sec, Toggle, listIn } from './kit';
import type { PrintDoc } from './Shell';

const TEMPLATES: { id: BillTemplate; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'modern', label: 'Modern' },
  { id: 'billbook', label: 'Bill book' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'elegant', label: 'Elegant' },
  { id: 'compact', label: 'Compact' },
];

export function Me({ setDoc }: { setDoc: (d: PrintDoc) => void }) {
  const [name, setName] = useState(PROFILE.name);
  const [gstin, setGstin] = useState(PROFILE.gstin);
  const [address, setAddress] = useState(PROFILE.address);
  const [upi, setUpi] = useState(PROFILE.upiId);
  const [template, setTemplate] = useState<BillTemplate>('modern');
  const [provider, setProvider] = useState('Claude');
  const [theme, setTheme] = useState('Auto');
  const [density, setDensity] = useState(7);
  const [dither, setDither] = useState(true);

  const html = useMemo(() => billHtml(makeBill(OPEN_LINES.slice(0, 2), 1, '27'), { ...PROFILE, name, gstin, address, upiId: upi }, { template }), [name, gstin, address, upi, template]);
  useEffect(() => setDoc({ title: 'Sample bill with your business details', pages: 1 }), [setDoc]);

  return (
    <div className="s10-split s10-me">
      <motion.div className="s10-left" variants={listIn} initial="hidden" animate="show">
        <motion.div className="s10-intro s10-me-intro" variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } } }}>
          <span className="s10-avatar">{USER.initials}</span>
          <div>
            <small>Your account</small>
            <h1>{USER.name}</h1>
            <p>
              {USER.phone} · {USER.email}
            </p>
          </div>
        </motion.div>

        <Sec n="01" title="Business profile" aside={<span className="s10-muted">Printed on every bill. Watch the page change.</span>}>
          <div className="s10-form">
            <label className="s10-field">
              <span>Business name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="s10-field">
              <span>GSTIN</span>
              <input className="s10-mono" value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} />
            </label>
            <label className="s10-field s10-span2">
              <span>Address</span>
              <input value={address} onChange={(e) => setAddress(e.target.value)} />
            </label>
            <label className="s10-field">
              <span>UPI ID for the QR</span>
              <input className="s10-mono" value={upi} onChange={(e) => setUpi(e.target.value)} />
            </label>
            <label className="s10-field">
              <span>Bill numbers</span>
              <input className="s10-mono" value="ST/26-27/149" readOnly />
            </label>
          </div>
          <div className="s10-tpl" role="radiogroup" aria-label="Bill design">
            {TEMPLATES.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={template === t.id} className={template === t.id ? 'is-on' : ''} onClick={() => setTemplate(t.id)}>
                <span className={`s10-tpl-mini s10-tpl-${t.id}`}>
                  <i />
                  <i />
                  <i />
                </span>
                {t.label}
              </button>
            ))}
          </div>
        </Sec>

        <Sec n="02" title="Plan and storage">
          <div className="s10-plan">
            <div>
              <small>Plan</small>
              <b>Seznik Plus</b>
              <span>Renews {USER.renews} · cloud sync, print from anywhere, Assistant</span>
            </div>
            <div>
              <small>Cloud storage</small>
              <b>
                {STORAGE.used} GB <em>of {STORAGE.total} GB</em>
              </b>
              <span className="s10-meter">
                <motion.i initial={{ width: 0 }} animate={{ width: `${(STORAGE.used / STORAGE.total) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.2 }} />
              </span>
            </div>
            <button type="button" className="s10-btn s10-btn-line">
              Manage plan
            </button>
          </div>
        </Sec>

        <Sec n="03" title="Devices" aside={<span className="s10-muted">Signed in and syncing</span>}>
          <ul className="s10-rows">
            {DEVICES.map((d) => {
              const I = d.kind === 'phone' ? Smartphone : d.kind === 'laptop' ? Laptop : Monitor;
              return (
                <li key={d.name}>
                  <I size={18} />
                  <span>
                    <b>
                      {d.name} {d.name === 'This laptop' ? <em className="s10-chip">This one</em> : null}
                    </b>
                    <small>
                      {d.detail} · {d.when}
                    </small>
                  </span>
                  {d.name !== 'This laptop' ? (
                    <button type="button" className="s10-text-btn">
                      Sign out
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Sec>

        <Sec n="04" title="Seznik Assistant" aside={<span className="s10-muted">Your own key. Seznik never sees it.</span>}>
          <div className="s10-provider" role="radiogroup" aria-label="AI provider">
            {['Claude', 'Gemini', 'ChatGPT'].map((p) => (
              <button key={p} type="button" role="radio" aria-checked={provider === p} className={provider === p ? 'is-on' : ''} onClick={() => setProvider(p)}>
                <span className="s10-radio" />
                {p}
              </button>
            ))}
          </div>
          <div className="s10-key">
            <KeyRound size={16} />
            <span className="s10-mono">{provider === 'Claude' ? 'sk-ant-••••••••••4f2a' : provider === 'Gemini' ? 'AIza••••••••••Qm8' : 'sk-proj-••••••••••x91'}</span>
            <span className="s10-ok">Key works</span>
            <button type="button" className="s10-text-btn">
              Change
            </button>
          </div>
        </Sec>

        <Sec n="05" title="Connected AIs" aside={<button type="button" className="s10-link"><Plus size={14} /> Connect an AI</button>}>
          <ul className="s10-rows">
            <li>
              <Bot size={18} />
              <span>
                <b>Claude</b>
                <small>Desktop app · made 4 bills this week · used today</small>
              </span>
              <button type="button" className="s10-text-btn">
                Remove
              </button>
            </li>
            <li>
              <Bot size={18} />
              <span>
                <b>Cursor</b>
                <small>Editor · read your price list · used 6 Dec</small>
              </span>
              <button type="button" className="s10-text-btn">
                Remove
              </button>
            </li>
          </ul>
        </Sec>

        <Sec n="06" title="Printer">
          <ul className="s10-rows">
            <li>
              <Usb size={18} />
              <span>
                <b>
                  {PRINTER.name} · {PRINTER.serial}
                </b>
                <small>
                  Connected by USB (Web Serial) · {PRINTER.battery}% battery · {PRINTER.sheets} sheets
                </small>
              </span>
              <button type="button" className="s10-text-btn">
                Disconnect
              </button>
            </li>
          </ul>
          <div className="s10-form">
            <label className="s10-field s10-range">
              <span>
                Darkness <b>{density} of 15</b>
              </span>
              <input type="range" min={0} max={15} value={density} onChange={(e) => setDensity(Number(e.target.value))} style={{ ['--v' as string]: `${(density / 15) * 100}%` }} />
            </label>
            <div className="s10-toggle">
              <span>
                <b>Smooth photos</b>
                <small>Dither greys into dots</small>
              </span>
              <Toggle on={dither} onChange={setDither} label="Smooth photos" />
            </div>
          </div>
        </Sec>

        <Sec n="07" title="Look">
          <div className="s10-provider" role="radiogroup" aria-label="Theme">
            {[
              { id: 'Auto', icon: Monitor },
              { id: 'Light', icon: Sun },
              { id: 'Dark', icon: Moon },
            ].map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={theme === t.id} className={theme === t.id ? 'is-on' : ''} onClick={() => setTheme(t.id)}>
                <t.icon size={15} /> {t.id}
              </button>
            ))}
          </div>
        </Sec>

        <motion.div className="s10-signout" variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }}>
          <a href="#help">
            Help &amp; support <ArrowUpRight size={14} />
          </a>
          <a href="#paper">
            Buy paper &amp; rolls <ArrowUpRight size={14} />
          </a>
          <button type="button" className="s10-btn s10-btn-danger">
            <LogOut size={16} /> Sign out
          </button>
        </motion.div>
      </motion.div>

      <Desk label="How your bills look" meta={`${TEMPLATES.find((t) => t.id === template)?.label} design · updates as you type`}>
        <div className="s10-sheet">
          <Scaled>
            <HtmlPage html={html} title="Bill design preview" />
          </Scaled>
        </div>
      </Desk>
    </div>
  );
}
