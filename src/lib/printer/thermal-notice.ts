/**
 * "Thermal prints fade" notice, shared by the phone app and the website (pure TypeScript: no React Native, no DOM).
 *
 * Before an official paper prints (government forms, legal papers, certificates, police papers, ID photos,
 * office letters, rent receipts…) we say once, kindly, that thermal paper is not a permanent record and
 * point to Seznik long-life paper. People can switch it off per kind of document, and back on in settings.
 * Any print also gets the notice once, the very first time.
 *
 * Tools pass a hint: `official: 'legal'` (or `true` for a general "official" document). Canvas designs and
 * templates pass their metadata instead, and `officialKindOf` reads the `official` flag, or audience /
 * category tags such as "Government", "Advocate" or "Police".
 */

export type OfficialKind = 'government' | 'legal' | 'certificate' | 'police' | 'id' | 'office' | 'record';

/** What a tool says about its print: a kind, `true` (official, kind unknown), or nothing. */
export type OfficialHint = OfficialKind | boolean | null | undefined;

/** Loose metadata from canvas templates and designs (any of these may be missing). */
export type OfficialMeta = {
  official?: boolean | OfficialKind;
  audience?: string | readonly string[];
  category?: string;
  tags?: string | readonly string[];
};

export const THERMAL_NOTICE = {
  title: 'Thermal paper fades',
  firstTitle: 'Before your first print',
  message:
    'This prints on thermal paper. Thermal prints can fade with time, heat, light and plastic sleeves, so they are not permanent records. For documents you must keep (government, legal, certificates), print on Seznik long-life paper or make a photocopy.',
  firstMessage:
    'Seznik prints on thermal paper: no ink, ever. Thermal prints can fade with time, heat, light and plastic sleeves, so for documents you must keep (government, legal, certificates), print on Seznik long-life paper or make a photocopy.',
  tips: ['Keep prints away from heat, sunlight and plastic sleeves.', 'Photocopy anything you must submit or keep for years.'],
  buyLabel: 'Buy Seznik long-life paper',
  printLabel: 'Print anyway',
  firstPrintLabel: 'Got it, print',
  cancelLabel: 'Not now',
  dontShowLabel: "Don't show again for this kind of document",
  /** Store product (src/constants/store.ts, web /store/:id). */
  productId: 'a4-long-life',
} as const;

export const OFFICIAL_LABELS: Record<OfficialKind | 'official', string> = {
  government: 'Government documents and forms',
  legal: 'Legal papers (agreements, affidavits, notices)',
  certificate: 'Certificates',
  police: 'Police documents',
  id: 'ID and official photos',
  office: 'Office letters and orders',
  record: 'Receipts kept as records',
  official: 'Other official documents',
};

const PATTERNS: [OfficialKind, RegExp][] = [
  ['police', /\b(police|fir|thana|constable|challan)\b/i],
  ['legal', /\b(advocate|lawyer|legal|court|affidavit|agreement|notice|deed|notary|vakil|rent agreement)\b/i],
  ['government', /\b(government|govt|sarkari|panchayat|municipal|tehsil|form|application)\b/i],
  ['certificate', /\bcertificate\b/i],
  ['id', /\b(id photo|passport|visa|aadhaar|pan card|id card)\b/i],
  ['office', /\b(office|letterhead|order|circular|memo)\b/i],
];

const list = (value: string | readonly string[] | undefined) => (value === undefined ? [] : typeof value === 'string' ? [value] : [...value]);

/** The kind of official paper, or null when it is an everyday print. */
export function officialKindOf(hint: OfficialHint, meta?: OfficialMeta | null): OfficialKind | 'official' | null {
  if (typeof hint === 'string') return hint;
  if (hint === true) return 'official';
  if (meta) {
    if (typeof meta.official === 'string') return meta.official;
    const words = [...list(meta.audience), meta.category ?? '', ...list(meta.tags)].join(' ');
    for (const [kind, re] of PATTERNS) if (re.test(words)) return kind;
    if (meta.official === true) return 'official';
  }
  return null;
}

/* ---------- Remembered choices (the stores are per platform: AsyncStorage on the phone, localStorage on the web) ---------- */

export const THERMAL_NOTICE_KEY = 'a4.print.notice.v1';

export type NoticePrefs = {
  /** The general first-print notice has been seen. */
  firstSeen: boolean;
  /** Kinds the person chose not to be warned about again. */
  muted: (OfficialKind | 'official')[];
  /** Master switch from settings. */
  enabled: boolean;
};

export const DEFAULT_NOTICE_PREFS: NoticePrefs = { firstSeen: false, muted: [], enabled: true };

export function parseNoticePrefs(raw: string | null | undefined): NoticePrefs {
  if (!raw) return DEFAULT_NOTICE_PREFS;
  try {
    const parsed = JSON.parse(raw) as Partial<NoticePrefs>;
    return {
      firstSeen: parsed.firstSeen === true,
      muted: Array.isArray(parsed.muted) ? parsed.muted.filter((x): x is OfficialKind | 'official' => typeof x === 'string' && x in OFFICIAL_LABELS) : [],
      enabled: parsed.enabled !== false,
    };
  } catch {
    return DEFAULT_NOTICE_PREFS;
  }
}

/** Which notice to show before this print, if any. */
export function noticeFor(prefs: NoticePrefs, kind: OfficialKind | 'official' | null): 'official' | 'first' | null {
  if (kind && prefs.enabled && !prefs.muted.includes(kind)) return 'official';
  if (!prefs.firstSeen) return 'first';
  return null;
}

/** Prefs after the person answered the notice. */
export function afterNotice(prefs: NoticePrefs, kind: OfficialKind | 'official' | null, dontShowAgain: boolean): NoticePrefs {
  const muted = dontShowAgain && kind && !prefs.muted.includes(kind) ? [...prefs.muted, kind] : prefs.muted;
  return { ...prefs, firstSeen: true, muted };
}

/** Settings: turn the notices back on (clears every "don't show again"). */
export function resetNotices(prefs: NoticePrefs): NoticePrefs {
  return { ...prefs, muted: [], enabled: true };
}

/**
 * Reads notice metadata off any record (a canvas design, a template): `official`, `audience`, `category`,
 * `tags`, also nested under `template` or `meta`. Canvas designs can set `official: true` (or a kind)
 * directly, or carry the template's audience tags, and the notice follows.
 */
export function officialMetaOf(record: unknown): OfficialMeta | null {
  if (typeof record !== 'object' || record === null) return null;
  const source = record as Record<string, unknown>;
  const pick = (value: unknown): OfficialMeta | null => {
    if (typeof value !== 'object' || value === null) return null;
    const v = value as Record<string, unknown>;
    const strings = (x: unknown) => (typeof x === 'string' ? x : Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : undefined);
    const official = v.official === true || (typeof v.official === 'string' && v.official in OFFICIAL_LABELS) ? (v.official as OfficialMeta['official']) : undefined;
    const meta: OfficialMeta = { official, audience: strings(v.audience), category: typeof v.category === 'string' ? v.category : undefined, tags: strings(v.tags) };
    return meta.official !== undefined || meta.audience !== undefined || meta.category !== undefined || meta.tags !== undefined ? meta : null;
  };
  return pick(source) ?? pick(source.template) ?? pick(source.meta);
}
