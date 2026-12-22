import { Bot, Building2, Check, Cloud, KeyRound, Laptop, LogOut, MessageSquareText, Monitor, Moon, Palette, Printer, Smartphone, Sun, Tablet, User, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';

import { CONNECTED_AIS, DEVICES, PROFILE, STORAGE, USER } from './data';
import { EASE, Meter, useS1 } from './ui';

const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'business', label: 'Business', icon: Building2 },
  { id: 'plan', label: 'Plan & storage', icon: Cloud },
  { id: 'devices', label: 'Devices', icon: Laptop },
  { id: 'assistant', label: 'Assistant', icon: MessageSquareText },
  { id: 'ais', label: 'Connected AIs', icon: Bot },
  { id: 'printer', label: 'Printer', icon: Printer },
  { id: 'look', label: 'Appearance', icon: Palette },
];

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className="s1-switch" onClick={() => onChange(!on)} />;
}

const sec = (i: number) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, delay: 0.03 + i * 0.05, ease: EASE } });

export function MePage({ theme, setTheme }: { theme: 'light' | 'dark' | 'system'; setTheme: (t: 'light' | 'dark' | 'system') => void }) {
  const { toast } = useS1();
  const [active, setActive] = useState('profile');
  const [provider, setProvider] = useState('claude');
  const [ais, setAis] = useState(CONNECTED_AIS.map((a) => a.on));
  const [anywhere, setAnywhere] = useState(true);
  const [dither, setDither] = useState(true);
  const [density, setDensity] = useState(7);

  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(`s1-${s.id}`)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id.replace('s1-', ''));
      },
      { rootMargin: '-80px 0px -60% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const jump = (id: string) => {
    setActive(id);
    document.getElementById(`s1-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="s1-me">
      <nav className="s1-me-nav" aria-label="Settings">
        {SECTIONS.map((s) => (
          <button key={s.id} type="button" aria-current={active === s.id} onClick={() => jump(s.id)}>
            <s.icon size={15} /> {s.label}
          </button>
        ))}
        <span className="s1-sep" />
        <button type="button" onClick={() => toast('Signed out on this browser')} style={{ color: 'var(--s1-red)' }}>
          <LogOut size={15} /> Sign out
        </button>
      </nav>

      <div className="s1-me-body">
        <motion.section id="s1-profile" className="s1-set" {...sec(0)}>
          <div className="s1-set-h">
            <h2>Profile</h2>
            <p>How you sign in. Your bills and documents follow this account.</p>
          </div>
          <div className="s1-rows">
            <div className="s1-profile">
              <span className="s1-avatar is-lg">{USER.initials}</span>
              <div>
                <b>{USER.name}</b>
                <small>
                  {USER.email} · member since {USER.joined}
                </small>
              </div>
              <div className="s1-right">
                <button type="button" className="s1-btn is-sm">
                  Change photo
                </button>
              </div>
            </div>
            <div className="s1-row">
              <div className="s1-row-l">
                <b>Name</b>
              </div>
              <div className="s1-row-r">
                <input className="s1-input" defaultValue={USER.name} />
              </div>
            </div>
            <div className="s1-row">
              <div className="s1-row-l">
                <b>Phone</b>
                <small>Sign in with a code by SMS</small>
              </div>
              <div className="s1-row-r">
                <input className="s1-input is-mono" defaultValue={USER.phone} />
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section id="s1-business" className="s1-set" {...sec(1)}>
          <div className="s1-set-h">
            <h2>Business</h2>
            <p>Printed on GST bills, price tags, the UPI standee and visiting cards.</p>
          </div>
          <div className="s1-rows">
            <div className="s1-row">
              <div className="s1-row-l">
                <b>Business name</b>
              </div>
              <div className="s1-row-r">
                <input className="s1-input" defaultValue={PROFILE.name} />
              </div>
            </div>
            <div className="s1-row">
              <div className="s1-row-l">
                <b>GSTIN</b>
                <small>Rajasthan (08) · regular dealer</small>
              </div>
              <div className="s1-row-r">
                <span className="s1-tag">
                  <Check size={11} strokeWidth={3} style={{ marginRight: 3 }} /> Valid
                </span>
                <input className="s1-input is-mono" defaultValue={PROFILE.gstin} style={{ maxWidth: 220 }} />
              </div>
            </div>
            <div className="s1-row">
              <div className="s1-row-l">
                <b>UPI ID</b>
                <small>Makes the pay-by-UPI QR on bills</small>
              </div>
              <div className="s1-row-r">
                <input className="s1-input is-mono" defaultValue={PROFILE.upiId} />
              </div>
            </div>
            <div className="s1-row">
              <div className="s1-row-l">
                <b>Bill numbers</b>
                <small>Next: GHS/25-26/144</small>
              </div>
              <div className="s1-row-r">
                <input className="s1-input is-mono" defaultValue={PROFILE.prefix} style={{ maxWidth: 120 }} />
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section id="s1-plan" className="s1-set" {...sec(2)}>
          <div className="s1-set-h">
            <h2>Plan & storage</h2>
            <p>Cloud sync keeps bills, customers and documents on all your devices.</p>
          </div>
          <div className="s1-plans">
            <div className="s1-plan-card">
              <h3>Free</h3>
              <ul>
                <li>
                  <Check size={14} /> Every tool, direct printing
                </li>
                <li>
                  <Check size={14} /> 500 MB cloud, 2 devices
                </li>
                <li>
                  <Check size={14} /> Assistant on your own key
                </li>
              </ul>
            </div>
            <div className="s1-plan-card is-on">
              <h3>
                Plus <span className="s1-tag">Your plan</span>
              </h3>
              <ul>
                <li>
                  <Check size={14} /> 10 GB cloud, unlimited devices
                </li>
                <li>
                  <Check size={14} /> Print from anywhere through your phone
                </li>
                <li>
                  <Check size={14} /> Connected AIs and bill history search
                </li>
              </ul>
              <small className="s1-muted">Renews on 14 January 2027</small>
            </div>
          </div>
          <div className="s1-rows" style={{ marginTop: 12 }}>
            <div className="s1-storage" style={{ borderTop: 0 }}>
              <div className="s1-storage-top">
                <b>
                  {STORAGE.used} GB <span className="s1-muted" style={{ fontSize: 13, fontWeight: 500 }}>of {STORAGE.total} GB used</span>
                </b>
                <button type="button" className="s1-btn is-sm">
                  Manage files
                </button>
              </div>
              <Meter value={STORAGE.used} max={STORAGE.total} parts={STORAGE.parts} />
              <div className="s1-legend">
                {STORAGE.parts.map((p, i) => (
                  <span key={p.label}>
                    <i style={{ background: ['var(--s1-green)', '#3b82f6', '#a78bfa'][i] }} /> {p.label} · {p.gb} GB
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section id="s1-devices" className="s1-set" {...sec(3)}>
          <div className="s1-set-h">
            <h2>Devices</h2>
            <p>Signed in and syncing. Jobs sent to your phone print on the printer it is connected to.</p>
          </div>
          <div className="s1-rows">
            {DEVICES.map((d) => (
              <div key={d.name} className="s1-dev">
                <span className="s1-dev-ic">{d.icon === 'phone' ? <Smartphone size={16} /> : d.icon === 'tablet' ? <Tablet size={16} /> : <Laptop size={16} />}</span>
                <div className="s1-dev-t">
                  <b>
                    {d.name} {d.current ? <span className="s1-tag">This device</span> : null}
                  </b>
                  <small>{d.detail}</small>
                </div>
                <span className="s1-dev-seen">{d.seen}</span>
                {d.current ? null : (
                  <button type="button" className="s1-btn is-sm is-ghost">
                    Sign out
                  </button>
                )}
              </div>
            ))}
            <div className="s1-row">
              <div className="s1-row-l">
                <b>Print from anywhere</b>
                <small>Send jobs from this browser to Pixel 8</small>
              </div>
              <div className="s1-row-r">
                <Switch on={anywhere} onChange={setAnywhere} label="Print from anywhere" />
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section id="s1-assistant" className="s1-set" {...sec(4)}>
          <div className="s1-set-h">
            <h2>Seznik Assistant</h2>
            <p>Make and print bills by chatting. It runs on your own AI key, so you choose the provider and pay it directly.</p>
          </div>
          <div className="s1-rows">
            <div className="s1-row is-wide">
              <div className="s1-providers" role="group" aria-label="AI provider">
                {[
                  { id: 'claude', name: 'Claude', note: 'Key ending 7f3a' },
                  { id: 'gemini', name: 'Gemini', note: 'Not set' },
                  { id: 'chatgpt', name: 'ChatGPT', note: 'Not set' },
                ].map((p) => (
                  <button key={p.id} type="button" className="s1-provider" aria-pressed={provider === p.id} onClick={() => setProvider(p.id)}>
                    <b>
                      {p.name} {provider === p.id ? <Check size={14} color="var(--s1-green-ink)" /> : null}
                    </b>
                    <small>{provider === p.id && p.id !== 'claude' ? 'Paste a key to use' : p.note}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="s1-row">
              <div className="s1-row-l">
                <b>API key</b>
                <small>Stored encrypted on your account</small>
              </div>
              <div className="s1-row-r">
                <input className="s1-input is-mono" defaultValue="sk-ant-••••••••••••7f3a" style={{ maxWidth: 240 }} />
                <button type="button" className="s1-btn is-sm">
                  <KeyRound size={13} /> Replace
                </button>
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section id="s1-ais" className="s1-set" {...sec(5)}>
          <div className="s1-set-h">
            <h2>Connected AIs</h2>
            <p>AI apps that can create, edit and print bills on your Seznik account.</p>
          </div>
          <div className="s1-rows">
            {CONNECTED_AIS.map((a, i) => (
              <div key={a.name} className="s1-dev">
                <span className="s1-ai-ic" style={{ background: ['#6b5b4b', '#2f3a4a', '#3c6e5a'][i] }}>
                  {a.name.slice(0, 2)}
                </span>
                <div className="s1-dev-t">
                  <b>{a.name}</b>
                  <small>{ais[i] ? `${a.detail} · ${a.since || 'Connected now'}` : 'Not connected'}</small>
                </div>
                <Switch on={ais[i]} onChange={(v) => setAis((x) => x.map((y, j) => (j === i ? v : y)))} label={`${a.name} access`} />
              </div>
            ))}
            <div className="s1-row">
              <div className="s1-row-l">
                <b>Connect another AI</b>
                <small>One prompt sets it up, after you sign in</small>
              </div>
              <div className="s1-row-r">
                <button type="button" className="s1-btn is-sm">
                  <Plus size={13} /> Copy setup prompt
                </button>
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section id="s1-printer" className="s1-set" {...sec(6)}>
          <div className="s1-set-h">
            <h2>Printer</h2>
            <p>Connects to this browser over Bluetooth or USB (Chrome or Edge).</p>
          </div>
          <div className="s1-rows">
            <div className="s1-dev">
              <span className="s1-dev-ic" style={{ background: 'var(--s1-green-soft)', color: 'var(--s1-green-text)' }}>
                <Printer size={16} />
              </span>
              <div className="s1-dev-t">
                <b>
                  Seznik A4 HD <span className="s1-tag">Connected</span>
                </b>
                <small>Bluetooth · battery 82% · firmware 2.4.1</small>
              </div>
              <button type="button" className="s1-btn is-sm">
                Disconnect
              </button>
            </div>
            <div className="s1-row">
              <div className="s1-row-l">
                <b>Darkness</b>
                <small>{density} of 15 · 2 draft, 7 standard, 12 best</small>
              </div>
              <div className="s1-row-r">
                <input className="s1-range" type="range" min={0} max={15} value={density} onChange={(e) => setDensity(Number(e.target.value))} aria-label="Darkness" />
              </div>
            </div>
            <div className="s1-row">
              <div className="s1-row-l">
                <b>Smooth photos</b>
                <small>Dither greys into dots</small>
              </div>
              <div className="s1-row-r">
                <Switch on={dither} onChange={setDither} label="Smooth photos" />
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section id="s1-look" className="s1-set" {...sec(7)}>
          <div className="s1-set-h">
            <h2>Appearance</h2>
          </div>
          <div className="s1-rows">
            <div className="s1-row">
              <div className="s1-row-l">
                <b>Theme</b>
                <small>Auto follows your device</small>
              </div>
              <div className="s1-row-r">
                <div className="s1-seg" role="group" aria-label="Theme">
                  {(
                    [
                      { id: 'system', label: 'Auto', icon: Monitor },
                      { id: 'light', label: 'Light', icon: Sun },
                      { id: 'dark', label: 'Dark', icon: Moon },
                    ] as const
                  ).map((t) => (
                    <button key={t.id} type="button" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>
                      {theme === t.id ? <motion.span layoutId="s1-theme-b" className="s1-seg-bubble" /> : null}
                      <span>
                        <t.icon size={13} /> {t.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="s1-row">
              <div className="s1-row-l">
                <b>Sign out</b>
                <small>On this browser only. Your data stays in your account.</small>
              </div>
              <div className="s1-row-r">
                <button type="button" className="s1-btn is-sm is-danger" onClick={() => toast('Signed out on this browser')}>
                  <LogOut size={13} /> Sign out
                </button>
              </div>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
