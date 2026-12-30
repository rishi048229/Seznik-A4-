import { CalendarClock, ClipboardSignature, Droplets, IndianRupee, Plus, Printer, Store, Trash2, Users } from '~/components/icons/glyph';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { PLACEMENTS } from '@/lib/tattoos/placements';
import { clientHistory, formatDate, newSession, rupees, sessionSize, type StudioProfile, type TattooSession } from '@/lib/tattoos/studio';
import { EASE } from '~/components/motion';
import { Group, PageHead, Segmented, TextField, useToast } from '~/components/ui';
import { confirm } from '~/lib/dialog';
import { customDesigns, getTattooCatalog, useCustomTattoos } from '~/lib/tattoos';
import { deleteSession, saveSession, saveStudioProfile, useStudio } from '~/lib/tattooStudio';
import './tattoo.css';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Client records: one per session (design, placement, size, date, price, notes), saved in this browser and,
 * with cloud sync, on the phone too. From a session, print its consent form, appointment card or estimate.
 */
export function TattooClients() {
  const data = useStudio();
  const mine = useCustomTattoos();
  const designs = useMemo(() => [...customDesigns(mine), ...getTattooCatalog()], [mine]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<TattooSession | null>(null);
  const [query, setQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [toast, showToast] = useToast();
  const reduce = useReducedMotion();

  const selected = draft ?? data.items.find((item) => item.id === selectedId) ?? null;
  const visible = data.items.filter((item) => {
    const words = query.trim().toLowerCase();
    return !words || `${item.client} ${item.phone} ${item.designName} ${item.placement}`.toLowerCase().includes(words);
  });
  const history = selected ? clientHistory(data, selected).filter((item) => item.id !== selected.id) : [];

  function edit(patch: Partial<TattooSession>) {
    if (!selected) return;
    setDraft({ ...selected, ...patch });
  }

  function save() {
    if (!draft) return;
    if (!draft.client.trim()) {
      showToast('Add the client’s name first');
      return;
    }
    saveSession(draft);
    setSelectedId(draft.id);
    setDraft(null);
    showToast('Session saved');
  }

  /** Asks before another session takes the place of one being edited. */
  async function mayLeave() {
    if (!draft) return true;
    const stored = data.items.find((item) => item.id === draft.id);
    const changed = stored ? JSON.stringify(stored) !== JSON.stringify(draft) : Boolean(draft.client.trim() || draft.phone.trim() || draft.designName.trim() || draft.notes.trim());
    if (!changed) return true;
    return confirm({ title: 'Leave without saving?', message: 'What you changed in this session will be lost.', confirmLabel: 'Leave it', cancelLabel: 'Keep editing', tone: 'danger' });
  }

  /** On narrow screens the session sits under the whole list: bring it into view. */
  function showSession() {
    if (window.innerWidth > 900) return;
    requestAnimationFrame(() => document.getElementById('ink-session-panel')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  }

  async function pick(id: string) {
    if (!(await mayLeave())) return;
    setDraft(null);
    setSelectedId(id);
    showSession();
  }

  async function startNew() {
    if (!(await mayLeave())) return;
    const fresh = newSession();
    setDraft(fresh);
    setSelectedId(fresh.id);
    showSession();
  }

  function chooseDesign(name: string) {
    const match = designs.find((item) => item.name.toLowerCase() === name.trim().toLowerCase());
    edit({ designName: name, designId: match?.id });
  }

  const docLink = (doc: string) => `/tattoo/papers?doc=${doc}${selected && !draft ? `&session=${selected.id}` : ''}`;

  return (
    <>
      <PageHead
        eyebrow="Tattoo studio"
        title="Clients & sessions"
        caption={`${data.items.length} ${data.items.length === 1 ? 'session' : 'sessions'} · saved in this browser, and on your phone with Plus`}
        back="/tattoos"
        right={
          <button type="button" className="btn btn-primary" onClick={() => void startNew()}>
            <Plus size={18} /> New session
          </button>
        }
      />
      <div className="ink-clients">
        <div className="ink-list">
          <button type="button" className="ink-session" aria-pressed={profileOpen} onClick={() => setProfileOpen((value) => !value)}>
            <span className="ink-date" aria-hidden>
              <Store size={20} />
            </span>
            <span className="who">
              <b>{data.studio.name || 'Your studio details'}</b>
              <span>{data.studio.name ? [data.studio.artist, data.studio.phone].filter(Boolean).join(' · ') || 'Tap to edit' : 'Printed on every consent form, card and estimate'}</span>
            </span>
            <span className="ink-status">{profileOpen ? 'Close' : 'Edit'}</span>
          </button>
          {profileOpen ? <StudioForm studio={data.studio} onSave={(next) => { saveStudioProfile(next); setProfileOpen(false); showToast('Studio details saved'); }} /> : null}

          <label className="search-box">
            <Users size={18} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search clients, designs…" aria-label="Search sessions" />
          </label>
          {visible.length === 0 ? (
            <div className="ink-empty">
              <Users size={30} />
              <b>{data.items.length ? 'No match' : 'No sessions yet'}</b>
              <span className="small">{data.items.length ? 'Try another name.' : 'Add a session for each tattoo: you can print its papers from here.'}</span>
            </div>
          ) : (
            visible.map((item, index) => {
              const [year, month, day] = item.date.split('-');
              void year;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  className="ink-session"
                  aria-pressed={selected?.id === item.id}
                  onClick={() => void pick(item.id)}
                  initial={reduce || index > 12 ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25, ease: EASE, delay: Math.min(index, 12) * 0.03 }}>
                  <span className="ink-date">
                    <b>{Number(day) || '–'}</b>
                    <small>{MONTHS[Number(month) - 1] ?? ''}</small>
                  </span>
                  <span className="who">
                    <b>{item.client || 'Unnamed client'}</b>
                    <span>{[item.designName, item.placement, sessionSize(item)].filter(Boolean).join(' · ') || 'No design yet'}</span>
                  </span>
                  <span className={`ink-status ${item.status}`}>{item.status === 'touch-up' ? 'Touch-up' : item.status}</span>
                </motion.button>
              );
            })
          )}
        </div>

        {selected ? (
          <div className="editor-form fade-in" id="ink-session-panel">
            <Group title={draft ? (data.items.some((item) => item.id === draft.id) ? 'Edit session' : 'New session') : selected.client || 'Session'} icon={<CalendarClock size={18} />}>
              {draft ? (
                <>
                  <div className="ink-grid2">
                    <TextField label="Client name" value={selected.client} onChange={(client) => edit({ client })} required />
                    <TextField label="Phone" type="tel" value={selected.phone} onChange={(phone) => edit({ phone })} />
                    <TextField label="Date" type="date" value={selected.date} onChange={(date) => edit({ date })} />
                    <label className="field">
                      <span>Time</span>
                      <input className="input" type="time" value={selected.time} onChange={(event) => edit({ time: event.target.value })} />
                    </label>
                  </div>
                  <label className="field">
                    <span>Design</span>
                    <input className="input" list="ink-designs" value={selected.designName} onChange={(event) => chooseDesign(event.target.value)} placeholder="Rose with dagger, or a flash name" />
                    <datalist id="ink-designs">
                      {designs.map((item) => (
                        <option key={item.id} value={item.name} />
                      ))}
                    </datalist>
                  </label>
                  <label className="field">
                    <span>Placement</span>
                    <select className="input" value={selected.placement} onChange={(event) => edit({ placement: event.target.value })}>
                      <option value="">Choose…</option>
                      {PLACEMENTS.map((place) => (
                        <option key={place.id} value={place.label}>
                          {place.label} (usual {place.min}–{place.max} cm)
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="ink-grid2">
                    <TextField label="Width (cm)" type="number" value={selected.widthCm ? String(selected.widthCm) : ''} onChange={(value) => edit({ widthCm: Number(value) || 0 })} />
                    <TextField label="Height (cm)" type="number" value={selected.heightCm ? String(selected.heightCm) : ''} onChange={(value) => edit({ heightCm: Number(value) || 0 })} />
                    <TextField label="Price (₹)" type="number" value={selected.price ? String(selected.price) : ''} onChange={(value) => edit({ price: Number(value) || 0 })} />
                    <TextField label="Deposit paid (₹)" type="number" value={selected.deposit ? String(selected.deposit) : ''} onChange={(value) => edit({ deposit: Number(value) || 0 })} />
                  </div>
                  <Segmented<TattooSession['status']>
                    label="Status"
                    value={selected.status}
                    onChange={(status) => edit({ status })}
                    options={[
                      { value: 'booked', label: 'Booked' },
                      { value: 'done', label: 'Done' },
                      { value: 'touch-up', label: 'Touch-up' },
                    ]}
                  />
                  <label className="toggle">
                    Consent form signed
                    <input type="checkbox" checked={selected.consentSigned} onChange={(event) => edit({ consentSigned: event.target.checked })} />
                  </label>
                  <TextField label="Notes" multiline rows={3} value={selected.notes} onChange={(notes) => edit({ notes })} hint="Needle and ink used, skin notes, healing, next step…" />
                  <div className="ink-row">
                    <button type="button" className="btn btn-primary" onClick={save}>
                      Save session
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)}>
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="small">
                    <b>{formatDate(selected.date)}</b>
                    {selected.time ? ` at ${selected.time}` : ''} · {selected.phone || 'no phone'}
                  </p>
                  <p className="small">
                    {[selected.designName || 'No design yet', selected.placement, sessionSize(selected)].filter(Boolean).join(' · ')}
                  </p>
                  <p className="small">
                    {selected.price ? `Price ${rupees(selected.price)}` : 'No price yet'}
                    {selected.deposit ? ` · deposit ${rupees(selected.deposit)}` : ''} · consent {selected.consentSigned ? 'signed' : 'not signed yet'}
                  </p>
                  {selected.notes ? <p className="small muted">{selected.notes}</p> : null}
                  <div className="ink-row">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDraft(selected)}>
                      Edit
                    </button>
                    {selected.designId ? (
                      <Link to={`/tattoo/${selected.designId}${selected.widthCm ? `?cm=${Math.round(selected.widthCm)}` : ''}`} className="btn btn-ghost btn-sm">
                        <Printer size={16} /> Print stencil
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        void confirm({ title: 'Delete this session?', message: 'It is removed from this browser and your synced devices.', confirmLabel: 'Delete', tone: 'danger' }).then((yes) => {
                          if (!yes) return;
                          deleteSession(selected.id);
                          setSelectedId(null);
                        })
                      }>
                      <Trash2 size={16} /> Delete
                    </button>
                  </div>
                </>
              )}
            </Group>
            {!draft ? (
              <Group title="Print for this session" icon={<Printer size={18} />}>
                <div className="ink-docs">
                  <Link to={docLink('consent')} className="btn btn-ghost btn-sm">
                    <ClipboardSignature size={16} /> Consent form
                  </Link>
                  <Link to={docLink('appointment')} className="btn btn-ghost btn-sm">
                    <CalendarClock size={16} /> Appointment card
                  </Link>
                  <Link to={docLink('estimate')} className="btn btn-ghost btn-sm">
                    <IndianRupee size={16} /> Estimate
                  </Link>
                  <Link to={docLink('aftercare')} className="btn btn-ghost btn-sm">
                    <Droplets size={16} /> Aftercare card
                  </Link>
                </div>
              </Group>
            ) : null}
            {history.length ? (
              <Group title={`Earlier sessions with ${selected.client}`}>
                {history.map((item) => (
                  <button key={item.id} type="button" className="ink-session" onClick={() => void pick(item.id)}>
                    <span className="ink-status">{formatDate(item.date)}</span>
                    <span className="who">
                      <b>{item.designName || 'Session'}</b>
                      <span>{[item.placement, sessionSize(item)].filter(Boolean).join(' · ')}</span>
                    </span>
                    <span />
                  </button>
                ))}
              </Group>
            ) : null}
          </div>
        ) : (
          <div className="ink-empty">
            <CalendarClock size={32} />
            <b>Pick a session or start a new one</b>
            <span className="small">Every tattoo gets a record: design, placement, size, date, price and notes.</span>
            <button type="button" className="btn btn-primary" onClick={() => void startNew()}>
              <Plus size={18} /> New session
            </button>
          </div>
        )}
      </div>
      {toast}
    </>
  );
}

function StudioForm({ studio, onSave }: { studio: StudioProfile; onSave: (studio: StudioProfile) => void }) {
  const [form, setForm] = useState(studio);
  const set = (patch: Partial<StudioProfile>) => setForm((current) => ({ ...current, ...patch }));
  return (
    <div className="glass-card" style={{ padding: 14, display: 'grid', gap: 10 }}>
      <TextField label="Studio name" value={form.name} onChange={(name) => set({ name })} placeholder="Black Lotus Tattoos" />
      <TextField label="Artist" value={form.artist} onChange={(artist) => set({ artist })} />
      <TextField label="Phone" type="tel" value={form.phone} onChange={(phone) => set({ phone })} />
      <TextField label="Address" value={form.address} onChange={(address) => set({ address })} />
      <TextField label="Hourly rate (₹)" type="number" value={form.hourlyRate ? String(form.hourlyRate) : ''} onChange={(value) => set({ hourlyRate: Number(value) || 0 })} hint="Pre-fills price estimates." />
      <button type="button" className="btn btn-primary" onClick={() => onSave(form)}>
        Save studio details
      </button>
    </div>
  );
}
