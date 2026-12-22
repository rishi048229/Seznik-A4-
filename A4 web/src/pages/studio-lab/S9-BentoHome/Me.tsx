import {
  ArrowUpRight,
  Bot,
  Building2,
  Check,
  Cloud,
  Download,
  KeyRound,
  Laptop,
  LifeBuoy,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  Plus,
  Printer,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';

import { CONNECTED_AIS, DEVICES, PRINTER, PROFILE, STORAGE, USER } from './data';
import { EASE, Tile, TileHead, Toggle, grid } from './kit';

const PROVIDERS = ['Claude', 'Gemini', 'ChatGPT'] as const;

export function Me() {
  const [provider, setProvider] = useState<(typeof PROVIDERS)[number]>('Claude');
  const [theme, setTheme] = useState<'auto' | 'light' | 'dark'>('auto');
  const [density, setDensity] = useState(PRINTER.density);
  const [dither, setDither] = useState(true);
  const [devices, setDevices] = useState(DEVICES);
  const used = STORAGE.used / STORAGE.total;

  return (
    <motion.div className="s9-bento s9-me" variants={grid} initial="hidden" animate="show">
      <Tile area="profile" className="s9-profile">
        <div className="s9-prof-top">
          <span className="s9-big-avatar">{USER.initials}</span>
          <div className="s9-grow">
            <h1>{USER.name}</h1>
            <p>{USER.phone}</p>
            <p>{USER.email}</p>
          </div>
          <button type="button" className="s9-icon-btn" aria-label="Edit profile">
            <Pencil size={16} />
          </button>
        </div>
        <div className="s9-prof-stats">
          <span>
            <b>148</b> bills
          </span>
          <span>
            <b>1,206</b> pages printed
          </span>
          <span>
            <b>Since</b> Mar 2025
          </span>
        </div>
      </Tile>

      <Tile area="business" className="s9-biz">
        <TileHead icon={<Building2 size={17} />} title="Business profile" sub="Printed on bills, tags and visiting cards" right={<button type="button" className="s9-btn s9-btn-soft s9-btn-sm">Edit</button>} />
        <dl className="s9-kv">
          <div>
            <dt>Name</dt>
            <dd>{PROFILE.name}</dd>
          </div>
          <div>
            <dt>GSTIN</dt>
            <dd className="s9-mono">{PROFILE.gstin}</dd>
          </div>
          <div className="s9-kv-wide">
            <dt>Address</dt>
            <dd>{PROFILE.address}, Maharashtra</dd>
          </div>
          <div>
            <dt>UPI ID</dt>
            <dd className="s9-mono">{PROFILE.upiId}</dd>
          </div>
          <div>
            <dt>Bill numbers</dt>
            <dd className="s9-mono">ST/26-27/149 next</dd>
          </div>
        </dl>
      </Tile>

      <Tile area="plan" tone="green" className="s9-plan">
        <span className="s9-feature-tag">Your plan</span>
        <h2>
          Seznik <b>Plus</b>
        </h2>
        <p>Renews {USER.renews}</p>
        <ul>
          {['Cloud sync, phone and web', 'Print from anywhere', '5 GB for bills and documents', 'Seznik Assistant and Connected AIs'].map((f) => (
            <li key={f}>
              <Check size={15} strokeWidth={2.6} /> {f}
            </li>
          ))}
        </ul>
        <div className="s9-plan-use">
          <span>
            <b>214</b> pages this month
          </span>
          <span>
            <b>38</b> printed from anywhere
          </span>
          <span>
            <b>6</b> devices allowed
          </span>
        </div>
        <div className="s9-row">
          <button type="button" className="s9-btn s9-btn-white">
            Manage plan
          </button>
          <button type="button" className="s9-btn s9-btn-glass">
            Compare with Free
          </button>
        </div>
      </Tile>

      <Tile area="storage" className="s9-store">
        <TileHead icon={<Cloud size={17} />} title="Cloud storage" sub={`${STORAGE.used} GB of ${STORAGE.total} GB`} />
        <div className="s9-stack-bar" role="img" aria-label="Bills 0.31 GB, documents 0.88 GB, photos 0.15 GB, of 5 GB">
          <motion.i className="s9-sb-a" initial={{ width: 0 }} animate={{ width: `${(0.31 / STORAGE.total) * 100}%` }} transition={{ duration: 0.8, ease: EASE, delay: 0.2 }} />
          <motion.i className="s9-sb-b" initial={{ width: 0 }} animate={{ width: `${(0.88 / STORAGE.total) * 100}%` }} transition={{ duration: 0.8, ease: EASE, delay: 0.3 }} />
          <motion.i className="s9-sb-c" initial={{ width: 0 }} animate={{ width: `${(0.15 / STORAGE.total) * 100}%` }} transition={{ duration: 0.8, ease: EASE, delay: 0.4 }} />
        </div>
        <ul className="s9-legend">
          <li>
            <span className="s9-sw s9-sb-a" /> Bills <b>0.31 GB</b>
          </li>
          <li>
            <span className="s9-sw s9-sb-b" /> Documents <b>0.88 GB</b>
          </li>
          <li>
            <span className="s9-sw s9-sb-c" /> Photos <b>0.15 GB</b>
          </li>
        </ul>
        <p className="s9-foot">{Math.round((1 - used) * 100)}% free · everything syncs to your phone</p>
      </Tile>

      <Tile area="devices" className="s9-devs">
        <TileHead icon={<Smartphone size={17} />} title="Devices" sub="Signed in to your Seznik account" />
        <ul className="s9-devices">
          {devices.map((d) => {
            const I = d.kind === 'phone' ? Smartphone : d.kind === 'laptop' ? Laptop : Monitor;
            return (
              <motion.li key={d.name} layout exit={{ opacity: 0 }}>
                <span className="s9-dev-icon">
                  <I size={16} />
                </span>
                <span className="s9-grow">
                  <b>
                    {d.name} {d.name === 'This laptop' ? <em className="s9-pill">You</em> : null}
                  </b>
                  <small>
                    {d.detail} · {d.when}
                  </small>
                </span>
                {d.name !== 'This laptop' ? (
                  <button type="button" className="s9-icon-btn" aria-label={`Sign out ${d.name}`} onClick={() => setDevices((ds) => ds.filter((x) => x.name !== d.name))}>
                    <X size={15} />
                  </button>
                ) : null}
              </motion.li>
            );
          })}
        </ul>
      </Tile>

      <Tile area="assist" tone="ink" className="s9-me-assist">
        <TileHead icon={<Sparkles size={17} />} title="Seznik Assistant" sub="Chats on your own AI key. Seznik never sees it." />
        <div className="s9-seg s9-seg-dark" role="group" aria-label="AI provider">
          {PROVIDERS.map((p) => (
            <button key={p} type="button" aria-pressed={provider === p} className={provider === p ? 'is-on' : ''} onClick={() => setProvider(p)}>
              {provider === p ? <motion.span layoutId="s9-prov" className="s9-seg-bubble" transition={{ type: 'spring', stiffness: 500, damping: 38 }} /> : null}
              <span>{p}</span>
            </button>
          ))}
        </div>
        <div className="s9-key">
          <KeyRound size={16} />
          <span className="s9-mono">{provider === 'Claude' ? 'sk-ant-••••••••••4f2a' : provider === 'Gemini' ? 'AIza••••••••••Qm8' : 'sk-proj-••••••••••x91'}</span>
          <span className="s9-badge s9-badge-green">Working</span>
        </div>
        <p className="s9-foot">Last used today · made 3 bills and a price list</p>
      </Tile>

      <Tile area="ais" className="s9-ais">
        <TileHead icon={<Bot size={17} />} title="Connected AIs" sub="AI apps that can make and print bills for you" />
        <ul className="s9-devices">
          {CONNECTED_AIS.map((a) => (
            <li key={a.name}>
              <span className="s9-dev-icon s9-ai-mark">{a.name[0]}</span>
              <span className="s9-grow">
                <b>{a.name}</b>
                <small>
                  {a.detail} · {a.when}
                </small>
              </span>
              <button type="button" className="s9-btn s9-btn-ghost s9-btn-sm">
                Remove
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="s9-add">
          <Plus size={16} /> Connect an AI <small>one prompt, works with any MCP app</small>
        </button>
      </Tile>

      <Tile area="printer" tone="mint" className="s9-me-printer">
        <TileHead icon={<Printer size={17} />} title={PRINTER.name} sub={`Connected over Bluetooth · ${PRINTER.battery}% battery`} right={<span className="s9-badge s9-badge-green">Ready</span>} />
        <label className="s9-range">
          <span>
            Darkness <b>{density} of 15</b>
          </span>
          <input type="range" min={0} max={15} value={density} onChange={(e) => setDensity(Number(e.target.value))} style={{ ['--v' as string]: `${(density / 15) * 100}%` }} />
          <small>2 draft · 7 standard · 12 best</small>
        </label>
        <div className="s9-toggle-row">
          <span>
            <b>Smooth photos</b>
            <small>Dither greys into dots</small>
          </span>
          <Toggle on={dither} onChange={setDither} label="Smooth photos" />
        </div>
      </Tile>

      <Tile area="theme" className="s9-theme">
        <TileHead icon={<Sun size={17} />} title="Theme" sub="Auto follows your device" />
        <div className="s9-seg" role="group" aria-label="Theme">
          {(
            [
              { id: 'auto', label: 'Auto', icon: Monitor },
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
            ] as const
          ).map((t) => (
            <button key={t.id} type="button" aria-pressed={theme === t.id} className={theme === t.id ? 'is-on' : ''} onClick={() => setTheme(t.id)}>
              {theme === t.id ? <motion.span layoutId="s9-theme" className="s9-seg-bubble" transition={{ type: 'spring', stiffness: 500, damping: 38 }} /> : null}
              <span>
                <t.icon size={15} /> {t.label}
              </span>
            </button>
          ))}
        </div>
      </Tile>

      <Tile area="help" className="s9-help">
        <ul className="s9-links">
          <li>
            <LifeBuoy size={16} /> Help &amp; support <ArrowUpRight size={15} />
          </li>
          <li>
            <ShoppingBag size={16} /> Buy paper &amp; rolls <ArrowUpRight size={15} />
          </li>
          <li>
            <Download size={16} /> Get the phone app <ArrowUpRight size={15} />
          </li>
        </ul>
      </Tile>

      <Tile area="signout" className="s9-signout">
        <b>Signed in as {USER.email}</b>
        <small>Your bills stay in the cloud and on your phone.</small>
        <motion.button type="button" className="s9-btn s9-btn-danger" whileTap={{ scale: 0.97 }}>
          <LogOut size={16} /> Sign out
        </motion.button>
      </Tile>
    </motion.div>
  );
}
