/**
 * Tattoo studio records shared by the phone app and the website: the studio's own details and one record
 * per client session. Both live in ONE key-value entry (`TATTOO_STUDIO_KEY`), which cloud sync carries
 * between devices like the other saved documents (see src/lib/sync/core/keymap.ts).
 */

export const TATTOO_STUDIO_KEY = 'a4.tattoo.studio.v1';

export type StudioProfile = {
  name: string;
  artist: string;
  phone: string;
  address: string;
  /** Hourly rate, used to pre-fill estimates. */
  hourlyRate: number;
};

export type TattooSession = {
  id: string;
  client: string;
  phone: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM, for appointment cards. */
  time: string;
  /** Library flash id or the artist's own design id, when the design came from the app. */
  designId?: string;
  designName: string;
  placement: string;
  widthCm: number;
  heightCm: number;
  price: number;
  deposit: number;
  status: 'booked' | 'done' | 'touch-up';
  consentSigned: boolean;
  notes: string;
  createdAt: number;
  updatedAt: number;
};

export type StudioData = { studio: StudioProfile; items: TattooSession[] };

export const EMPTY_STUDIO: StudioProfile = { name: '', artist: '', phone: '', address: '', hourlyRate: 0 };
export const EMPTY_STUDIO_DATA: StudioData = { studio: EMPTY_STUDIO, items: [] };

export function today() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function newSession(patch: Partial<TattooSession> = {}): TattooSession {
  const now = Date.now();
  return {
    id: `s${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    client: '',
    phone: '',
    date: today(),
    time: '',
    designName: '',
    placement: '',
    widthCm: 0,
    heightCm: 0,
    price: 0,
    deposit: 0,
    status: 'booked',
    consentSigned: false,
    notes: '',
    createdAt: now,
    updatedAt: now,
    ...patch,
  };
}

/** Reads the stored entry, tolerating old or partial data. */
export function parseStudioData(raw: string | null | undefined): StudioData {
  if (!raw) return EMPTY_STUDIO_DATA;
  try {
    const parsed = JSON.parse(raw) as Partial<StudioData>;
    const items = Array.isArray(parsed.items)
      ? parsed.items.filter((item): item is TattooSession => typeof item === 'object' && item !== null && typeof (item as TattooSession).id === 'string').map((item) => newSession(item))
      : [];
    return { studio: { ...EMPTY_STUDIO, ...(parsed.studio ?? {}) }, items: sortSessions(items) };
  } catch {
    return EMPTY_STUDIO_DATA;
  }
}

/** Newest session date first, then latest edit. */
export function sortSessions(items: TattooSession[]) {
  return [...items].sort((a, b) => (a.date === b.date ? b.updatedAt - a.updatedAt : a.date < b.date ? 1 : -1));
}

export function upsertSession(data: StudioData, session: TattooSession): StudioData {
  const next = { ...session, updatedAt: Date.now() };
  return { ...data, items: sortSessions([next, ...data.items.filter((item) => item.id !== session.id)]) };
}

export function removeSession(data: StudioData, id: string): StudioData {
  return { ...data, items: data.items.filter((item) => item.id !== id) };
}

export function sessionSize(session: Pick<TattooSession, 'widthCm' | 'heightCm'>) {
  if (!session.widthCm) return '';
  return session.heightCm ? `${session.widthCm} × ${session.heightCm} cm` : `${session.widthCm} cm wide`;
}

/** Every session for one client (matched by phone, else by name). */
export function clientHistory(data: StudioData, session: TattooSession) {
  const phone = session.phone.replace(/\D/g, '');
  const name = session.client.trim().toLowerCase();
  return data.items.filter((item) =>
    phone ? item.phone.replace(/\D/g, '') === phone : name !== '' && item.client.trim().toLowerCase() === name
  );
}

export function formatDate(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${Number(match[3])} ${months[Number(match[2]) - 1] ?? ''} ${match[1]}`;
}

export const rupees = (value: number) => `₹${Math.round(value || 0).toLocaleString('en-IN')}`;
