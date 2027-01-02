import { escapeHtml, pageCss, printableBox, madeHere, wrapPrintHtml } from '@/lib/documents/html';

/**
 * Greeting cards and invitations for the black-only thermal A4 printer: line-art borders
 * drawn as inline SVG, bold black type, English and/or Hindi.
 */

export type CardOccasionId =
  | 'diwali'
  | 'holi'
  | 'rakhi'
  | 'eid'
  | 'christmas'
  | 'new-year'
  | 'ganesh'
  | 'navratri'
  | 'birthday'
  | 'anniversary'
  | 'wedding'
  | 'griha-pravesh'
  | 'baby'
  | 'thank-you'
  | 'get-well';

export type CardLanguage = 'en' | 'hi' | 'both';
/** The look of the card. Every style works for every occasion and size. */
export type CardStyle = 'classic' | 'royal' | 'modern' | 'minimal' | 'floral' | 'festive' | 'lace' | 'jharokha';

/** `premium` marks a Plus style: anyone can preview it, Plus and Business can choose it. */
export const CARD_STYLES: { id: CardStyle; label: string; hint: string; premium?: boolean }[] = [
  { id: 'classic', label: 'Classic', hint: 'Double border' },
  { id: 'royal', label: 'Royal', hint: 'Ornate frame' },
  { id: 'modern', label: 'Modern', hint: 'Bold block' },
  { id: 'minimal', label: 'Minimal', hint: 'Thin & airy' },
  { id: 'floral', label: 'Floral', hint: 'Garland' },
  { id: 'festive', label: 'Festive', hint: 'Toran & mandala' },
  { id: 'lace', label: 'Lace', hint: 'Scalloped edge', premium: true },
  { id: 'jharokha', label: 'Jharokha', hint: 'Arched window', premium: true },
];

export function isCardStyle(value: unknown): value is CardStyle {
  return CARD_STYLES.some((item) => item.id === value);
}
/** folded: A4 folded once into an A5 card. flat: one A4. two: two A5 cards. four: four postcards. */
export type CardFormat = 'folded' | 'flat' | 'two' | 'four';

type Corner = 'rangoli' | 'mandala' | 'floral' | 'stars' | 'hearts' | 'balloons';
type Motif =
  | 'diya'
  | 'splash'
  | 'rakhi'
  | 'crescent'
  | 'tree'
  | 'fireworks'
  | 'om'
  | 'dandiya'
  | 'cake'
  | 'rings'
  | 'kalash'
  | 'rattle'
  | 'flower'
  | 'sun';

export type CardOccasion = {
  id: CardOccasionId;
  label: string;
  en: string;
  hi: string;
  messageEn: string;
  messageHi: string;
  /** Invitations open with the event details switched on. */
  invitation: boolean;
  corner: Corner;
  motif: Motif;
  /** Printed small above everything, e.g. ॥ श्री गणेशाय नमः ॥ */
  blessing?: string;
  /** Other headings for the same occasion (e.g. baby shower vs naming ceremony). */
  variants?: { en: string; hi: string }[];
};

const GANESH = '॥ श्री गणेशाय नमः ॥';

export const CARD_OCCASIONS: CardOccasion[] = [
  {
    id: 'diwali',
    label: 'Diwali',
    en: 'Happy Diwali',
    hi: 'शुभ दीपावली',
    messageEn: 'May the light of the diyas fill your home with joy, good health and prosperity.',
    messageHi: 'दीपों की रोशनी आपके घर में सुख, समृद्धि और खुशियाँ लाए।',
    invitation: false,
    corner: 'rangoli',
    motif: 'diya',
  },
  {
    id: 'holi',
    label: 'Holi',
    en: 'Happy Holi',
    hi: 'होली की शुभकामनाएँ',
    messageEn: 'Wishing you a Holi full of colour, laughter and sweet gujiyas.',
    messageHi: 'रंगों का यह त्योहार आपके जीवन में खुशियों के रंग भर दे।',
    invitation: false,
    corner: 'rangoli',
    motif: 'splash',
  },
  {
    id: 'rakhi',
    label: 'Raksha Bandhan',
    en: 'Happy Raksha Bandhan',
    hi: 'रक्षाबंधन की हार्दिक शुभकामनाएँ',
    messageEn: 'A thread of love and a promise of care. Happy Rakhi to my dearest sibling.',
    messageHi: 'भाई-बहन के अटूट प्रेम का यह बंधन सदा यूँ ही बना रहे।',
    invitation: false,
    corner: 'floral',
    motif: 'rakhi',
  },
  {
    id: 'eid',
    label: 'Eid',
    en: 'Eid Mubarak',
    hi: 'ईद मुबारक',
    messageEn: 'May this Eid bring peace, happiness and blessings to you and your family.',
    messageHi: 'ईद का यह मुबारक मौका आपके घर में अमन, खुशी और बरकत लाए।',
    invitation: false,
    corner: 'stars',
    motif: 'crescent',
    variants: [{ en: 'Eid al-Adha Mubarak', hi: 'बकरीद मुबारक' }],
  },
  {
    id: 'christmas',
    label: 'Christmas',
    en: 'Merry Christmas',
    hi: 'क्रिसमस की शुभकामनाएँ',
    messageEn: 'Wishing you a season of joy, warmth and wonderful moments with the people you love.',
    messageHi: 'क्रिसमस का यह पर्व आपके जीवन में प्रेम, शांति और खुशियाँ लाए।',
    invitation: false,
    corner: 'stars',
    motif: 'tree',
  },
  {
    id: 'new-year',
    label: 'New Year',
    en: 'Happy New Year',
    hi: 'नव वर्ष की हार्दिक शुभकामनाएँ',
    messageEn: "Here's to new beginnings, good health and a year full of happy days.",
    messageHi: 'नया साल आपके लिए नई उम्मीदें, अच्छी सेहत और ढेर सारी खुशियाँ लेकर आए।',
    invitation: false,
    corner: 'stars',
    motif: 'fireworks',
  },
  {
    id: 'ganesh',
    label: 'Ganesh Chaturthi',
    en: 'Happy Ganesh Chaturthi',
    hi: 'गणेश चतुर्थी की शुभकामनाएँ',
    messageEn: 'May Lord Ganesha remove every obstacle and bless you with wisdom and success.',
    messageHi: 'विघ्नहर्ता श्री गणेश आपके सभी कष्ट दूर करें। गणपति बप्पा मोरया!',
    invitation: false,
    corner: 'mandala',
    motif: 'om',
    blessing: GANESH,
  },
  {
    id: 'navratri',
    label: 'Navratri / Durga Puja',
    en: 'Happy Navratri',
    hi: 'नवरात्रि की हार्दिक शुभकामनाएँ',
    messageEn: 'May Maa Durga bless you and your family with strength, peace and joy.',
    messageHi: 'माँ दुर्गा आपको शक्ति, शांति और समृद्धि का आशीर्वाद दें। जय माता दी!',
    invitation: false,
    corner: 'mandala',
    motif: 'dandiya',
    variants: [
      { en: 'Shubho Durga Puja', hi: 'दुर्गा पूजा की शुभकामनाएँ' },
      { en: 'Happy Dussehra', hi: 'विजयादशमी की शुभकामनाएँ' },
    ],
  },
  {
    id: 'birthday',
    label: 'Birthday',
    en: 'Happy Birthday',
    hi: 'जन्मदिन की शुभकामनाएँ',
    messageEn: 'Wishing you a wonderful year ahead, full of laughter, love and lots of cake!',
    messageHi: 'आपका जन्मदिन खुशियों से भरा हो और आने वाला साल ढेर सारी सफलता लाए।',
    invitation: false,
    corner: 'balloons',
    motif: 'cake',
    variants: [{ en: "You're Invited!", hi: 'जन्मदिन का निमंत्रण' }],
  },
  {
    id: 'anniversary',
    label: 'Anniversary',
    en: 'Happy Anniversary',
    hi: 'सालगिरह की हार्दिक शुभकामनाएँ',
    messageEn: 'To a beautiful couple: may your love grow stronger with every passing year.',
    messageHi: 'आपकी जोड़ी सदा सलामत रहे और आपका प्यार हर साल और गहरा हो।',
    invitation: false,
    corner: 'hearts',
    motif: 'rings',
  },
  {
    id: 'wedding',
    label: 'Wedding invitation',
    en: 'Wedding Invitation',
    hi: 'शुभ विवाह',
    messageEn: 'With the blessings of our elders, we request the pleasure of your company at the wedding ceremony.',
    messageHi: 'पूज्य बड़ों के आशीर्वाद से आप सपरिवार इस शुभ विवाह समारोह में सादर आमंत्रित हैं।',
    invitation: true,
    corner: 'mandala',
    motif: 'kalash',
    blessing: GANESH,
    variants: [
      { en: 'Engagement Ceremony', hi: 'सगाई समारोह' },
      { en: 'Wedding Reception', hi: 'प्रीतिभोज' },
    ],
  },
  {
    id: 'griha-pravesh',
    label: 'Griha pravesh',
    en: 'Griha Pravesh',
    hi: 'गृह प्रवेश',
    messageEn: 'We are moving into our new home and would love you to join us for the puja and lunch.',
    messageHi: 'हमारे नए घर के गृह प्रवेश पूजन में आप सपरिवार सादर आमंत्रित हैं।',
    invitation: true,
    corner: 'rangoli',
    motif: 'kalash',
    blessing: GANESH,
  },
  {
    id: 'baby',
    label: 'Baby shower / naming',
    en: 'Naming Ceremony',
    hi: 'नामकरण संस्कार',
    messageEn: 'Join us as we bless our little one and celebrate the naming ceremony.',
    messageHi: 'हमारे नन्हे मेहमान के नामकरण संस्कार में आप सादर आमंत्रित हैं।',
    invitation: true,
    corner: 'stars',
    motif: 'rattle',
    variants: [
      { en: 'Baby Shower', hi: 'गोद भराई' },
      { en: 'Welcome, Little One', hi: 'नन्हे मेहमान का स्वागत' },
    ],
  },
  {
    id: 'thank-you',
    label: 'Thank you',
    en: 'Thank You',
    hi: 'हार्दिक धन्यवाद',
    messageEn: 'Thank you for your kindness, your help and for always being there.',
    messageHi: 'आपके स्नेह और सहयोग के लिए हृदय से धन्यवाद।',
    invitation: false,
    corner: 'floral',
    motif: 'flower',
  },
  {
    id: 'get-well',
    label: 'Get well soon',
    en: 'Get Well Soon',
    hi: 'शीघ्र स्वस्थ हों',
    messageEn: 'Sending you warm wishes for a speedy recovery. Rest well and feel better soon.',
    messageHi: 'ईश्वर से प्रार्थना है कि आप जल्द से जल्द पूरी तरह स्वस्थ हो जाएँ।',
    invitation: false,
    corner: 'floral',
    motif: 'sun',
  },
];

export function cardOccasion(id: string | undefined): CardOccasion {
  return CARD_OCCASIONS.find((item) => item.id === id) ?? CARD_OCCASIONS[0];
}

export function isCardOccasionId(id: string | undefined): id is CardOccasionId {
  return CARD_OCCASIONS.some((item) => item.id === id);
}

/** The starting message for an occasion in a language. */
export function defaultCardMessage(occasion: CardOccasion, language: CardLanguage) {
  if (language === 'en') return occasion.messageEn;
  if (language === 'hi') return occasion.messageHi;
  return `${occasion.messageHi}\n${occasion.messageEn}`;
}

export type InviteDetails = {
  /** e.g. "Rahul & Priya" or the baby's or host's name. */
  names: string;
  date: string;
  time: string;
  venue: string;
  rsvp: string;
};

export type CardInput = {
  occasion: CardOccasionId;
  language: CardLanguage;
  format: CardFormat;
  heading: string;
  headingHi: string;
  message: string;
  from: string;
  /** A data: URI, printed in black and white on the front. */
  photo?: string | null;
  invite?: InviteDetails | null;
  /** Defaults to 'classic'. */
  style?: CardStyle;
};

// ---------------------------------------------------------------------------
// Geometry helpers (all in mm)

/** Printable area of A4 with 8 mm margins, from the shared A4 page system. */
const { width: PAGE_W, height: PAGE_H } = printableBox();
const HALF_H = PAGE_H / 2;

function n(value: number) {
  return Math.round(value * 100) / 100;
}

function polar(cx: number, cy: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return [n(cx + r * Math.cos(a)), n(cy + r * Math.sin(a))] as const;
}

/** A pointed petal from (cx, cy) outwards at `deg`. */
function petal(cx: number, cy: number, deg: number, start: number, len: number, width: number) {
  const [x0, y0] = polar(cx, cy, start, deg);
  const [x1, y1] = polar(cx, cy, start + len, deg);
  const mid = start + len * 0.5;
  const [mx, my] = polar(cx, cy, mid, deg);
  const off = (deg * Math.PI) / 180 + Math.PI / 2;
  const ax = n(mx + Math.cos(off) * width);
  const ay = n(my + Math.sin(off) * width);
  const bx = n(mx - Math.cos(off) * width);
  const by = n(my - Math.sin(off) * width);
  return `M${x0} ${y0}Q${ax} ${ay} ${x1} ${y1}Q${bx} ${by} ${x0} ${y0}Z`;
}

function star(cx: number, cy: number, r: number, points = 5, inner = 0.45) {
  const parts: string[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? r : r * inner;
    const [x, y] = polar(cx, cy, radius, -90 + (i * 180) / points);
    parts.push(`${i === 0 ? 'M' : 'L'}${x} ${y}`);
  }
  return `${parts.join('')}Z`;
}

function heart(cx: number, cy: number, s: number) {
  const h = s / 2;
  return `M${n(cx)} ${n(cy + h * 0.9)}C${n(cx - h * 1.6)} ${n(cy - h * 0.1)} ${n(cx - h * 0.7)} ${n(cy - h * 1.3)} ${n(cx)} ${n(cy - h * 0.45)}C${n(cx + h * 0.7)} ${n(cy - h * 1.3)} ${n(cx + h * 1.6)} ${n(cy - h * 0.1)} ${n(cx)} ${n(cy + h * 0.9)}Z`;
}

function circle(cx: number, cy: number, r: number, attrs = '') {
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" ${attrs}/>`;
}

function path(d: string, attrs = '') {
  return `<path d="${d}" ${attrs}/>`;
}

const LINE = 'fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round"';
const INK = 'fill="#000"';

// ---------------------------------------------------------------------------
// Corner ornaments: drawn for the top-left corner in a c × c box, then rotated.

function cornerArt(kind: Corner, c: number, bottom: boolean) {
  const sw = n(c * 0.018);
  switch (kind) {
    case 'rangoli': {
      // Quarter rangoli centred on the corner: rings, petals and dots.
      const out: string[] = [];
      out.push(path(`M0 ${n(c * 0.34)}A${n(c * 0.34)} ${n(c * 0.34)} 0 0 0 ${n(c * 0.34)} 0`, `${LINE} stroke-width="${sw}"`));
      for (let deg = 7.5; deg < 90; deg += 15) out.push(path(petal(0, 0, deg, c * 0.36, c * 0.3, c * 0.06), `${LINE} stroke-width="${sw}"`));
      for (let deg = 15; deg < 90; deg += 15) out.push(circle(...polar(0, 0, c * 0.6, deg), c * 0.022, INK));
      out.push(path(`M0 ${n(c * 0.74)}A${n(c * 0.74)} ${n(c * 0.74)} 0 0 0 ${n(c * 0.74)} 0`, `${LINE} stroke-width="${sw}" stroke-dasharray="${n(c * 0.03)} ${n(c * 0.03)}"`));
      for (let deg = 0; deg <= 90; deg += 11.25) out.push(circle(...polar(0, 0, c * 0.84, deg), c * 0.03, `${LINE} stroke-width="${sw}"`));
      out.push(path(`M0 ${n(c * 0.16)}A${n(c * 0.16)} ${n(c * 0.16)} 0 0 0 ${n(c * 0.16)} 0Z`, INK));
      return out.join('');
    }
    case 'mandala': {
      const out: string[] = [];
      for (let deg = 0; deg <= 90; deg += 10) out.push(path(petal(0, 0, deg, c * 0.12, c * 0.38, c * 0.07), `${LINE} stroke-width="${sw}"`));
      for (let deg = 5; deg < 90; deg += 10) out.push(path(petal(0, 0, deg, c * 0.5, c * 0.22, c * 0.045), `${LINE} stroke-width="${sw}"`));
      // Scalloped outer edge.
      const scallops: string[] = [];
      const r = c * 0.82;
      for (let deg = 0; deg < 90; deg += 10) {
        const [x1, y1] = polar(0, 0, r, deg);
        const [x2, y2] = polar(0, 0, r, deg + 10);
        scallops.push(`M${x1} ${y1}A${n(r * 0.088)} ${n(r * 0.088)} 0 0 1 ${x2} ${y2}`);
      }
      out.push(path(scallops.join(''), `${LINE} stroke-width="${sw}"`));
      for (let deg = 5; deg < 90; deg += 10) out.push(circle(...polar(0, 0, c * 0.9, deg), c * 0.018, INK));
      out.push(path(`M0 ${n(c * 0.1)}A${n(c * 0.1)} ${n(c * 0.1)} 0 0 0 ${n(c * 0.1)} 0Z`, INK));
      return out.join('');
    }
    case 'floral': {
      const out: string[] = [];
      const f = c * 0.2;
      // Vines along both edges.
      out.push(path(`M${n(f)} ${n(f)}C${n(c * 0.45)} ${n(c * 0.02)} ${n(c * 0.7)} ${n(c * 0.28)} ${n(c)} ${n(c * 0.08)}`, `${LINE} stroke-width="${sw}"`));
      out.push(path(`M${n(f)} ${n(f)}C${n(c * 0.02)} ${n(c * 0.45)} ${n(c * 0.28)} ${n(c * 0.7)} ${n(c * 0.08)} ${n(c)}`, `${LINE} stroke-width="${sw}"`));
      const leaves: [number, number, number][] = [
        [0.45, 0.12, -40], [0.66, 0.16, 30], [0.86, 0.1, -30],
        [0.12, 0.45, 130], [0.16, 0.66, 60], [0.1, 0.86, 120],
      ];
      for (const [x, y, deg] of leaves) out.push(path(petal(c * x, c * y, deg, 0, c * 0.14, c * 0.04), `${LINE} stroke-width="${sw}"`));
      // The flower.
      for (let deg = 0; deg < 360; deg += 45) out.push(path(petal(f, f, deg, c * 0.03, c * 0.12, c * 0.045), `${LINE} stroke-width="${sw}"`));
      out.push(circle(f, f, c * 0.035, INK));
      out.push(circle(c * 0.97, c * 0.08, c * 0.02, INK));
      out.push(circle(c * 0.08, c * 0.97, c * 0.02, INK));
      return out.join('');
    }
    case 'stars':
      return [
        path(star(c * 0.2, c * 0.2, c * 0.14), `${LINE} stroke-width="${sw}"`),
        path(star(c * 0.52, c * 0.14, c * 0.07), INK),
        path(star(c * 0.14, c * 0.52, c * 0.07), INK),
        path(star(c * 0.44, c * 0.44, c * 0.05, 4, 0.35), INK),
        path(star(c * 0.8, c * 0.1, c * 0.045), `${LINE} stroke-width="${sw}"`),
        path(star(c * 0.1, c * 0.8, c * 0.045), `${LINE} stroke-width="${sw}"`),
        circle(c * 0.66, c * 0.3, c * 0.015, INK),
        circle(c * 0.3, c * 0.66, c * 0.015, INK),
      ].join('');
    case 'hearts':
      return [
        path(heart(c * 0.2, c * 0.2, c * 0.24), `${LINE} stroke-width="${sw}"`),
        path(heart(c * 0.48, c * 0.14, c * 0.12), INK),
        path(heart(c * 0.14, c * 0.48, c * 0.12), INK),
        path(heart(c * 0.72, c * 0.1, c * 0.08), `${LINE} stroke-width="${sw}"`),
        path(heart(c * 0.1, c * 0.72, c * 0.08), `${LINE} stroke-width="${sw}"`),
        circle(c * 0.4, c * 0.38, c * 0.016, INK),
      ].join('');
    case 'balloons': {
      if (bottom) return cornerArt('stars', c, true);
      const balloon = (x: number, y: number, r: number, tilt: number) => {
        const knotY = y + r * 1.2;
        return [
          `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r)}" ry="${n(r * 1.2)}" transform="rotate(${tilt} ${n(x)} ${n(knotY)})" ${LINE} stroke-width="${sw}"/>`,
          path(`M${n(x - r * 0.35)} ${n(y - r * 0.5)}Q${n(x - r * 0.5)} ${n(y)} ${n(x - r * 0.3)} ${n(y + r * 0.3)}`, `${LINE} stroke-width="${sw}"`),
          path(`M${n(x)} ${n(knotY)}l${n(-r * 0.15)} ${n(r * 0.2)}h${n(r * 0.3)}Z`, INK),
          path(`M${n(x)} ${n(knotY + r * 0.2)}q${n(r * 0.3)} ${n(r * 0.5)} 0 ${n(r)}t0 ${n(r)}`, `${LINE} stroke-width="${n(sw * 0.7)}"`),
        ].join('');
      };
      return [balloon(c * 0.22, c * 0.22, c * 0.13, -12), balloon(c * 0.5, c * 0.16, c * 0.1, 8), balloon(c * 0.12, c * 0.6, c * 0.08, -4), circle(c * 0.75, c * 0.12, c * 0.015, INK), path(star(c * 0.42, c * 0.5, c * 0.04), INK)].join('');
    }
  }
}

function cornerSize(w: number, h: number) {
  return Math.min(Math.min(w, h) * 0.28, 40);
}

function frameSvg(kind: Corner, w: number, h: number, extra = '') {
  const c = cornerSize(w, h);
  const inset = Math.min(w, h) * 0.035;
  const sw = n(Math.max(0.35, Math.min(w, h) * 0.006));
  // Mirrored (not rotated) so balloons and stars stay upright in every corner.
  const corner = (x: number, y: number, sx: number, sy: number, bottom: boolean) =>
    `<g transform="translate(${n(x)} ${n(y)}) scale(${sx} ${sy})">${cornerArt(kind, c, bottom)}</g>`;
  const i2 = inset + Math.min(w, h) * 0.018;
  return `<svg class="frame" viewBox="0 0 ${n(w)} ${n(h)}" width="${n(w)}mm" height="${n(h)}mm" xmlns="http://www.w3.org/2000/svg">
    <rect x="${n(inset)}" y="${n(inset)}" width="${n(w - inset * 2)}" height="${n(h - inset * 2)}" ${LINE} stroke-width="${n(sw * 2.2)}"/>
    <rect x="${n(i2)}" y="${n(i2)}" width="${n(w - i2 * 2)}" height="${n(h - i2 * 2)}" ${LINE} stroke-width="${sw}"/>
    ${corner(i2, i2, 1, 1, false)}
    ${corner(w - i2, i2, -1, 1, false)}
    ${corner(w - i2, h - i2, -1, -1, true)}
    ${corner(i2, h - i2, 1, -1, true)}
    ${extra}
  </svg>`;
}

// ---------------------------------------------------------------------------
// Style frames. Each returns the SVG behind the panel's text.

function svgWrap(w: number, h: number, body: string) {
  return `<svg class="frame" viewBox="0 0 ${n(w)} ${n(h)}" width="${n(w)}mm" height="${n(h)}mm" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

/** A scroll curl for the royal frame, drawn for the top-left corner in a c × c box. */
function royalCorner(c: number, sw: number) {
  const L = `${LINE} stroke-width="${n(sw)}"`;
  const spiral = (x: number, y: number, r: number, dir: 1 | -1) =>
    path(`M${n(x)} ${n(y)}a${n(r)} ${n(r)} 0 1 ${dir === 1 ? 1 : 0} ${n(-r * 1.2 * dir)} ${n(r * 0.9)}a${n(r * 0.55)} ${n(r * 0.55)} 0 1 ${dir === 1 ? 1 : 0} ${n(r * 0.7 * dir)} ${n(-r * 0.5)}`, L);
  return [
    path(`M0 ${n(c * 0.62)}C0 ${n(c * 0.2)} ${n(c * 0.2)} 0 ${n(c * 0.62)} 0`, L),
    path(`M${n(c * 0.1)} ${n(c * 0.9)}C${n(c * 0.1)} ${n(c * 0.36)} ${n(c * 0.36)} ${n(c * 0.1)} ${n(c * 0.9)} ${n(c * 0.1)}`, L),
    spiral(c * 0.9, c * 0.1, c * 0.06, 1),
    spiral(c * 0.1, c * 0.9, c * 0.06, -1),
    path(`M${n(c * 0.2)} ${n(c * 0.06)}L${n(c * 0.27)} ${n(c * 0.2)}L${n(c * 0.2)} ${n(c * 0.34)}L${n(c * 0.13)} ${n(c * 0.2)}Z`, INK),
    path(`M${n(c * 0.06)} ${n(c * 0.2)}L${n(c * 0.2)} ${n(c * 0.27)}L${n(c * 0.34)} ${n(c * 0.2)}L${n(c * 0.2)} ${n(c * 0.13)}Z`, INK),
    circle(c * 0.42, c * 0.42, c * 0.03, INK),
  ].join('');
}

/** A small crest that sits on the top and bottom border lines. */
function crest(cx: number, cy: number, s: number, sw: number, flip: boolean) {
  const L = `${LINE} stroke-width="${n(sw)}"`;
  const parts = [
    `<rect x="${n(-s * 5.2)}" y="${n(-s * 1.6)}" width="${n(s * 10.4)}" height="${n(s * 3.2)}" fill="#fff"/>`,
    path(`M0 ${n(-s * 1.3)}L${n(s * 1.1)} 0L0 ${n(s * 1.3)}L${n(-s * 1.1)} 0Z`, INK),
    path(`M${n(-s * 1.6)} 0C${n(-s * 2.6)} ${n(-s * 1.4)} ${n(-s * 4)} ${n(-s * 1.2)} ${n(-s * 4.8)} 0`, L),
    path(`M${n(s * 1.6)} 0C${n(s * 2.6)} ${n(-s * 1.4)} ${n(s * 4)} ${n(-s * 1.2)} ${n(s * 4.8)} 0`, L),
    circle(-s * 2.9, s * 0.6, s * 0.32, INK),
    circle(s * 2.9, s * 0.6, s * 0.32, INK),
  ];
  return `<g transform="translate(${n(cx)} ${n(cy)}) scale(1 ${flip ? -1 : 1})">${parts.join('')}</g>`;
}

function royalFrame(w: number, h: number) {
  const m = Math.min(w, h);
  const inset = m * 0.03;
  const i2 = inset + m * 0.016;
  const i3 = i2 + m * 0.012;
  const sw = Math.max(0.3, m * 0.005);
  const c = Math.min(m * 0.22, 32);
  const corner = (x: number, y: number, sx: number, sy: number) =>
    `<g transform="translate(${n(x)} ${n(y)}) scale(${sx} ${sy})">${royalCorner(c, sw * 1.2)}</g>`;
  const s = Math.min(m * 0.02, 3.2);
  return svgWrap(
    w,
    h,
    [
      `<rect x="${n(inset)}" y="${n(inset)}" width="${n(w - inset * 2)}" height="${n(h - inset * 2)}" ${LINE} stroke-width="${n(sw * 3)}"/>`,
      `<rect x="${n(i2)}" y="${n(i2)}" width="${n(w - i2 * 2)}" height="${n(h - i2 * 2)}" ${LINE} stroke-width="${n(sw)}"/>`,
      `<rect x="${n(i3)}" y="${n(i3)}" width="${n(w - i3 * 2)}" height="${n(h - i3 * 2)}" ${LINE} stroke-width="${n(sw * 1.4)}" stroke-dasharray="0.01 ${n(sw * 3)}"/>`,
      corner(i3, i3, 1, 1),
      corner(w - i3, i3, -1, 1),
      corner(w - i3, h - i3, -1, -1),
      corner(i3, h - i3, 1, -1),
      crest(w / 2, i2, s, sw * 1.2, false),
      crest(w / 2, h - i2, s, sw * 1.2, true),
    ].join('')
  );
}

function minimalFrame(w: number, h: number) {
  const m = Math.min(w, h);
  const inset = m * 0.05;
  const sw = Math.max(0.25, m * 0.0035);
  const tick = m * 0.04;
  const ticks = [
    [inset, inset, 1, 1],
    [w - inset, inset, -1, 1],
    [w - inset, h - inset, -1, -1],
    [inset, h - inset, 1, -1],
  ]
    .map(([x, y, sx, sy]) => path(`M${n(x + tick * sx)} ${n(y + tick * 0.35 * sy)}H${n(x + tick * 0.35 * sx)}V${n(y + tick * sy)}`, `${LINE} stroke-width="${n(sw * 2.2)}"`))
    .join('');
  return svgWrap(w, h, `<rect x="${n(inset)}" y="${n(inset)}" width="${n(w - inset * 2)}" height="${n(h - inset * 2)}" ${LINE} stroke-width="${n(sw)}"/>${ticks}`);
}

/** Width of the black band down the left edge of the modern style. */
function modernBand(w: number, h: number) {
  return Math.min(w, h) * 0.06;
}

function modernFrame(w: number, h: number) {
  const m = Math.min(w, h);
  const band = modernBand(w, h);
  const sw = Math.max(0.3, m * 0.005);
  const y = h - m * 0.07;
  const dots = Array.from({ length: 4 }, (_, i) => circle(w - m * 0.07 - i * m * 0.035, m * 0.07, m * 0.009, INK)).join('');
  return svgWrap(
    w,
    h,
    `<rect x="0" y="0" width="${n(band)}" height="${n(h)}" fill="#000"/>
    <rect x="${n(band + m * 0.012)}" y="0" width="${n(m * 0.006)}" height="${n(h)}" fill="#000"/>
    ${path(`M${n(band + m * 0.06)} ${n(y)}H${n(w - m * 0.06)}`, `${LINE} stroke-width="${n(sw * 1.6)}"`)}
    ${dots}`
  );
}

/** Garland swags hanging from the top edge (and a mirrored one on the bottom), with small flowers. */
function garland(w: number, h: number, c: number, y: number, sw: number) {
  const start = c * 0.9;
  const end = w - c * 0.9;
  const span = end - start;
  if (span < c) return '';
  const count = Math.max(2, Math.round(span / (c * 0.75)));
  const step = span / count;
  const sag = Math.min(step * 0.32, c * 0.22);
  const L = `${LINE} stroke-width="${n(sw)}"`;
  const one = (top: boolean) => {
    const parts: string[] = [];
    const dir = top ? 1 : -1;
    const base = top ? y : h - y;
    for (let i = 0; i < count; i += 1) {
      const x0 = start + i * step;
      const x1 = x0 + step;
      parts.push(path(`M${n(x0)} ${n(base)}Q${n((x0 + x1) / 2)} ${n(base + sag * 2 * dir)} ${n(x1)} ${n(base)}`, L));
      parts.push(path(petal((x0 + x1) / 2, base + sag * dir, 90 * dir, 0, sag * 0.9, sag * 0.22), L));
    }
    for (let i = 0; i <= count; i += 1) {
      const x = start + i * step;
      for (let deg = 0; deg < 360; deg += 72) parts.push(path(petal(x, base, deg + 18, sag * 0.08, sag * 0.36, sag * 0.13), L));
      parts.push(circle(x, base, sag * 0.09, INK));
    }
    return parts.join('');
  };
  return one(true) + one(false);
}

/** A toran (string of mango leaves and bells) along the top edge, and a dotted rangoli line at the bottom. */
function toran(w: number, h: number, c: number, y: number, sw: number) {
  const start = c * 0.95;
  const end = w - c * 0.95;
  const span = end - start;
  if (span < c * 0.5) return '';
  const leaf = Math.min(c * 0.28, 9);
  const count = Math.max(3, Math.round(span / (leaf * 0.9)));
  const step = span / count;
  const L = `${LINE} stroke-width="${n(sw)}"`;
  const parts = [path(`M${n(start)} ${n(y)}H${n(end)}`, `${LINE} stroke-width="${n(sw * 1.6)}"`)];
  for (let i = 0; i <= count; i += 1) {
    const x = start + i * step;
    if (i % 2 === 0) {
      parts.push(path(petal(x, y, 90, 0, leaf, leaf * 0.26), L));
      parts.push(path(`M${n(x)} ${n(y + leaf * 0.12)}V${n(y + leaf * 0.85)}`, `${LINE} stroke-width="${n(sw * 0.6)}"`));
    } else {
      parts.push(path(`M${n(x)} ${n(y)}V${n(y + leaf * 0.35)}`, L));
      parts.push(path(`M${n(x - leaf * 0.16)} ${n(y + leaf * 0.62)}Q${n(x - leaf * 0.16)} ${n(y + leaf * 0.35)} ${n(x)} ${n(y + leaf * 0.35)}Q${n(x + leaf * 0.16)} ${n(y + leaf * 0.35)} ${n(x + leaf * 0.16)} ${n(y + leaf * 0.62)}Z`, INK));
      parts.push(circle(x, y + leaf * 0.7, leaf * 0.05, INK));
    }
  }
  const by = h - y;
  const dots = Math.max(4, Math.round(span / (leaf * 0.45)));
  for (let i = 0; i <= dots; i += 1) {
    const x = start + (span * i) / dots;
    parts.push(i % 3 === 0 ? path(`M${n(x)} ${n(by - leaf * 0.24)}L${n(x + leaf * 0.17)} ${n(by)}L${n(x)} ${n(by + leaf * 0.24)}L${n(x - leaf * 0.17)} ${n(by)}Z`, INK) : circle(x, by, leaf * 0.08, INK));
  }
  return parts.join('');
}

/** A small flower of `count` petals around (cx, cy). */
function blossom(cx: number, cy: number, r: number, sw: number, count = 8) {
  const parts = [circle(cx, cy, r * 1.05, 'fill="#fff"')];
  for (let deg = 0; deg < 360; deg += 360 / count) parts.push(path(petal(cx, cy, deg, r * 0.22, r * 0.78, r * 0.2), `${LINE} stroke-width="${n(sw)}"`));
  parts.push(circle(cx, cy, r * 0.2, INK));
  return parts.join('');
}

/** Lace: a scalloped edge with eyelets, a dotted and a plain rule inside, blossoms on the corners. Thin, so the text gets more room. */
function laceFrame(w: number, h: number) {
  const m = Math.min(w, h);
  const inset = m * 0.035;
  const sw = Math.max(0.28, m * 0.0045);
  const target = m * 0.026;
  const L = `${LINE} stroke-width="${n(sw)}"`;
  const parts: string[] = [];
  // One row of scallops from (x0, y0) along a side; `out` points away from the card's middle.
  const side = (x0: number, y0: number, len: number, horizontal: boolean, out: 1 | -1) => {
    const count = Math.max(3, Math.round(len / (target * 2)));
    const r = len / count / 2;
    const arcs: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const a = i * 2 * r;
      const [sx, sy] = horizontal ? [x0 + a, y0] : [x0, y0 + a];
      const [ex, ey] = horizontal ? [sx + 2 * r, sy] : [sx, sy + 2 * r];
      const sweep = horizontal ? (out === -1 ? 1 : 0) : out === -1 ? 0 : 1;
      arcs.push(`M${n(sx)} ${n(sy)}A${n(r)} ${n(r)} 0 0 ${sweep} ${n(ex)} ${n(ey)}`);
      const [cx, cy] = horizontal ? [sx + r, sy + out * r * 0.42] : [sx + out * r * 0.42, sy + r];
      parts.push(circle(cx, cy, r * 0.28, L));
    }
    parts.push(path(arcs.join(''), L));
  };
  const b = inset + target;
  side(b, b, w - 2 * b, true, -1);
  side(b, h - b, w - 2 * b, true, 1);
  side(b, b, h - 2 * b, false, -1);
  side(w - b, b, h - 2 * b, false, 1);
  const rect = (at: number, attrs: string) => `<rect x="${n(at)}" y="${n(at)}" width="${n(w - 2 * at)}" height="${n(h - 2 * at)}" ${attrs}/>`;
  parts.push(rect(b, L));
  parts.push(rect(b + m * 0.014, `${LINE} stroke-width="${n(sw * 2)}" stroke-dasharray="0.01 ${n(sw * 4)}"`));
  parts.push(rect(b + m * 0.026, L));
  const br = m * 0.045;
  for (const [x, y] of [
    [b, b],
    [w - b, b],
    [b, h - b],
    [w - b, h - b],
  ]) {
    parts.push(blossom(x, y, br, sw));
  }
  return svgWrap(w, h, parts.join(''));
}

/** Where the jharokha arch sits, and the room it leaves for the text. */
function jharokhaGeometry(w: number, h: number) {
  const m = Math.min(w, h);
  const i2 = m * 0.035 + m * 0.018;
  const gap = m * 0.025;
  const pillar = m * 0.055;
  const xl = i2 + gap + pillar;
  const half = w / 2 - xl;
  // Wide panels get a lower arch so the text keeps its room.
  const wide = w > h * 1.2;
  const rise = wide ? h * 0.22 : Math.min(h * 0.3, half * 0.75);
  const apex = i2 + gap * 1.6;
  const spring = apex + rise;
  const base = h - i2 - gap;
  return {
    m, i2, gap, pillar, xl, rise, apex, spring, base, wide,
    side: xl + pillar * 0.35,
    top: apex + rise * (wide ? 0.16 : 0.25),
    bottom: h - base + gap * (wide ? 0.4 : 1.2),
  };
}

/** Jharokha: a cusped Mughal arch on two pillars, blossoms in the spandrels and a hanging bell. */
function jharokhaFrame(w: number, h: number) {
  const g = jharokhaGeometry(w, h);
  const { m, i2, gap, pillar, xl, rise, apex, spring, base, wide } = g;
  const sw = Math.max(0.3, m * 0.0055);
  const L = (k = 1) => `${LINE} stroke-width="${n(sw * k)}"`;
  const xr = w - xl;
  const cx = w / 2;
  // The left half of the arch is one cubic curve from the spring up to the pointed apex; the right half mirrors it.
  const curve = (inset: number) => {
    const x0 = xl + inset;
    const top = apex + inset * 1.4;
    const r = spring - top;
    const span = cx - x0;
    return [
      [x0, spring],
      [x0, spring - r * 0.72],
      [cx - span * 0.36, top + r * 0.1],
      [cx, top],
    ] as const;
  };
  const at = (c: ReturnType<typeof curve>, t: number) => {
    const u = 1 - t;
    const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [c.reduce((sum, p, i) => sum + p[0] * k[i], 0), c.reduce((sum, p, i) => sum + p[1] * k[i], 0)] as const;
  };
  const archPath = (inset: number, bottomY: number) => {
    const [p0, p1, p2, p3] = curve(inset);
    const m2 = (x: number) => n(w - x);
    return `M${n(p0[0])} ${n(bottomY)}V${n(p0[1])}C${n(p1[0])} ${n(p1[1])} ${n(p2[0])} ${n(p2[1])} ${n(p3[0])} ${n(p3[1])}C${m2(p2[0])} ${n(p2[1])} ${m2(p1[0])} ${n(p1[1])} ${m2(p0[0])} ${n(p0[1])}V${n(bottomY)}`;
  };
  const d = m * 0.016;
  const parts = [
    `<rect x="${n(m * 0.035)}" y="${n(m * 0.035)}" width="${n(w - m * 0.07)}" height="${n(h - m * 0.07)}" ${L(2.2)}/>`,
    `<rect x="${n(i2)}" y="${n(i2)}" width="${n(w - 2 * i2)}" height="${n(h - 2 * i2)}" ${L()}/>`,
    path(archPath(0, base), L(1.8)),
    path(archPath(d, base - d * 0.6), L(0.8)),
  ];
  // Cusps: small lobes hanging inside the inner arch, evenly spaced along it.
  const inner = curve(d);
  const samples = Array.from({ length: 41 }, (_, i) => at(inner, i / 40));
  const lengths = samples.map((p, i) => (i ? Math.hypot(p[0] - samples[i - 1][0], p[1] - samples[i - 1][1]) : 0));
  const total = lengths.reduce((sum, v) => sum + v, 0);
  const lobes = Math.max(4, Math.round((total * 0.8) / (m * 0.045)));
  const pts: (readonly [number, number])[] = [];
  for (let j = 0, run = 0, i = 0; j <= lobes; j += 1) {
    const want = total * 0.2 + (total * 0.8 * j) / lobes;
    while (i < samples.length - 1 && run + lengths[i + 1] < want) run += lengths[++i];
    const t = i < samples.length - 1 ? (want - run) / (lengths[i + 1] || 1) : 0;
    const [x0, y0] = samples[i];
    const [x1, y1] = samples[Math.min(i + 1, samples.length - 1)];
    pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
  }
  for (const left of [true, false]) {
    const segs = pts.slice(1).map(([x, y], i) => {
      const [px, py] = pts[i];
      const rr = Math.hypot(x - px, y - py) * 0.6;
      const [ax, bx] = left ? [px, x] : [w - px, w - x];
      return `M${n(ax)} ${n(py)}A${n(rr)} ${n(rr)} 0 0 ${left ? 0 : 1} ${n(bx)} ${n(y)}`;
    });
    parts.push(path(segs.join(''), L(0.8)));
  }
  // Pillars: an outer line, a chain of diamonds, a capital and a plinth.
  for (const [x0, x1] of [
    [i2 + gap, xl],
    [xr, w - i2 - gap],
  ]) {
    const mid = (x0 + x1) / 2;
    parts.push(path(`M${n(x0)} ${n(spring)}V${n(base)}`, L()));
    parts.push(`<rect x="${n(x0 - pillar * 0.25)}" y="${n(spring - pillar * 0.35)}" width="${n(x1 - x0 + pillar * 0.5)}" height="${n(pillar * 0.35)}" fill="#000"/>`);
    parts.push(`<rect x="${n(x0 - pillar * 0.25)}" y="${n(base - pillar * 0.45)}" width="${n(x1 - x0 + pillar * 0.5)}" height="${n(pillar * 0.45)}" ${L()}/>`);
    const step = pillar * 0.9;
    for (let y = spring + step; y < base - pillar * 0.7; y += step) {
      const s = pillar * 0.22;
      parts.push(path(`M${n(mid)} ${n(y - s)}L${n(mid + s)} ${n(y)}L${n(mid)} ${n(y + s)}L${n(mid - s)} ${n(y)}Z`, INK));
    }
  }
  parts.push(path(`M${n(i2 + gap)} ${n(base)}H${n(w - i2 - gap)}`, L(1.4)));
  // Spandrels: a blossom above each pillar.
  const sx = i2 + gap + pillar / 2;
  const sy = (i2 + spring - pillar * 0.35) / 2;
  const bloom = Math.min(pillar * 0.62, (spring - i2) * 0.24);
  parts.push(blossom(sx, sy, bloom, sw * 0.8), blossom(w - sx, sy, bloom, sw * 0.8));
  // A finial above the apex and, when there is room, a bell hanging below it.
  parts.push(path(petal(cx, apex - sw, -90, 0, apex - i2 - sw, (apex - i2) * 0.28), INK));
  if (wide) return svgWrap(w, h, parts.join(''));
  const bell = Math.min(rise * 0.1, m * 0.03);
  parts.push(path(`M${n(cx)} ${n(apex + d)}V${n(apex + d + bell * 1.6)}`, L(0.7)));
  parts.push(path(`M${n(cx - bell * 0.6)} ${n(apex + d + bell * 2.6)}Q${n(cx - bell * 0.6)} ${n(apex + d + bell * 1.5)} ${n(cx)} ${n(apex + d + bell * 1.5)}Q${n(cx + bell * 0.6)} ${n(apex + d + bell * 1.5)} ${n(cx + bell * 0.6)} ${n(apex + d + bell * 2.6)}Z`, INK));
  parts.push(circle(cx, apex + d + bell * 2.9, bell * 0.18, INK));
  return svgWrap(w, h, parts.join(''));
}

function styleFrame(style: CardStyle, corner: Corner, w: number, h: number) {
  const c = cornerSize(w, h);
  const m = Math.min(w, h);
  const i2 = m * 0.035 + m * 0.018;
  const sw = Math.max(0.3, m * 0.0055);
  switch (style) {
    case 'royal':
      return royalFrame(w, h);
    case 'modern':
      return modernFrame(w, h);
    case 'minimal':
      return minimalFrame(w, h);
    case 'floral':
      return frameSvg('floral', w, h, garland(w, h, c, i2, sw));
    case 'festive':
      return frameSvg('mandala', w, h, toran(w, h, c, i2, sw));
    case 'lace':
      return laceFrame(w, h);
    case 'jharokha':
      return jharokhaFrame(w, h);
    default:
      return frameSvg(corner, w, h);
  }
}

/** A small ornament between the heading and the rest, for styles that use one. */
function dividerBlock(style: CardStyle, w: number, scale: number) {
  const width = n(Math.min(w * 0.42, 70));
  const hgt = n(4 * scale);
  const mid = width / 2;
  const y = hgt / 2;
  const L = `${LINE} stroke-width="${n(0.35 * scale)}"`;
  let body = '';
  switch (style) {
    case 'royal':
      body = `${path(`M0 ${n(y)}H${n(mid - hgt * 0.7)}M${n(mid + hgt * 0.7)} ${n(y)}H${width}`, L)}${path(`M${n(mid)} ${n(y - hgt * 0.45)}L${n(mid + hgt * 0.45)} ${n(y)}L${n(mid)} ${n(y + hgt * 0.45)}L${n(mid - hgt * 0.45)} ${n(y)}Z`, INK)}${circle(n(mid - hgt * 1.1), y, hgt * 0.12, INK)}${circle(n(mid + hgt * 1.1), y, hgt * 0.12, INK)}`;
      break;
    case 'minimal':
      body = path(`M${n(mid - width * 0.18)} ${n(y)}H${n(mid + width * 0.18)}`, L);
      break;
    case 'floral': {
      const parts = [path(`M${n(width * 0.12)} ${n(y)}H${n(mid - hgt)}M${n(mid + hgt)} ${n(y)}H${n(width * 0.88)}`, L)];
      for (let deg = 0; deg < 360; deg += 60) parts.push(path(petal(mid, y, deg, hgt * 0.1, hgt * 0.42, hgt * 0.14), L));
      parts.push(path(petal(width * 0.12, y, 180, 0, hgt * 0.6, hgt * 0.18), L), path(petal(width * 0.88, y, 0, 0, hgt * 0.6, hgt * 0.18), L));
      body = parts.join('');
      break;
    }
    case 'festive': {
      const parts: string[] = [];
      for (let i = -3; i <= 3; i += 1) {
        const x = mid + i * hgt * 0.9;
        parts.push(i === 0 ? path(star(x, y, hgt * 0.45, 8, 0.5), INK) : circle(x, y, hgt * (0.16 - Math.abs(i) * 0.025), INK));
      }
      body = parts.join('');
      break;
    }
    case 'lace': {
      const parts = [circle(mid, y, hgt * 0.16, INK)];
      for (let i = 1; i <= 4; i += 1) {
        const r = hgt * 0.22;
        for (const dir of [-1, 1]) {
          const x = mid + dir * (hgt * 0.2 + (i - 1) * r * 2);
          parts.push(path(`M${n(x)} ${n(y)}A${n(r)} ${n(r)} 0 0 ${dir === 1 ? 0 : 1} ${n(x + dir * r * 2)} ${n(y)}`, L));
          parts.push(circle(x + dir * r, y - r * 0.4, r * 0.22, INK));
        }
      }
      parts.push(path(`M${n(mid - hgt * 2.4)} ${n(y)}H${n(mid - hgt * 3.6)}M${n(mid + hgt * 2.4)} ${n(y)}H${n(mid + hgt * 3.6)}`, L));
      body = parts.join('');
      break;
    }
    case 'jharokha': {
      const parts = [path(`M${n(width * 0.1)} ${n(y)}H${n(mid - hgt * 1.3)}M${n(mid + hgt * 1.3)} ${n(y)}H${n(width * 0.9)}`, L)];
      parts.push(path(petal(mid, y + hgt * 0.42, -90, 0, hgt * 0.85, hgt * 0.24), INK));
      parts.push(path(petal(mid - hgt * 0.2, y + hgt * 0.36, -150, 0, hgt * 0.6, hgt * 0.16), L), path(petal(mid + hgt * 0.2, y + hgt * 0.36, -30, 0, hgt * 0.6, hgt * 0.16), L));
      for (const dir of [-1, 1]) parts.push(circle(mid + dir * hgt * 1.7, y, hgt * 0.12, INK), circle(width / 2 + dir * width * 0.4, y, hgt * 0.1, INK));
      body = parts.join('');
      break;
    }
    default:
      return '';
  }
  return `<svg class="divider" viewBox="0 0 ${width} ${hgt}" width="${width}mm" height="${hgt}mm" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

// ---------------------------------------------------------------------------
// Centre motifs, drawn in a 100 × 100 box.

function motifArt(kind: Motif) {
  const L = `${LINE} stroke-width="3"`;
  const T = `${LINE} stroke-width="2"`;
  switch (kind) {
    case 'diya':
      return [
        path('M50 14C40 30 42 44 50 48C58 44 60 30 50 14Z', L),
        path('M50 28C46 36 47 42 50 44C53 42 54 36 50 28Z', INK),
        path('M14 56H86C82 76 68 84 50 84C32 84 18 76 14 56Z', L),
        path('M24 64H76', T),
        path('M34 72H66', T),
        path('M40 84L36 92H64L60 84', L),
        circle(28, 60, 1.6, INK),
        circle(72, 60, 1.6, INK),
      ].join('');
    case 'splash': {
      const out = [circle(50, 50, 16, L), circle(50, 50, 7, INK)];
      for (let deg = 0; deg < 360; deg += 30) {
        const [x1, y1] = polar(50, 50, 22, deg);
        const [x2, y2] = polar(50, 50, deg % 60 === 0 ? 40 : 32, deg);
        out.push(path(`M${x1} ${y1}L${x2} ${y2}`, L));
        out.push(circle(...polar(50, 50, deg % 60 === 0 ? 45 : 37, deg), deg % 60 === 0 ? 3.4 : 2.4, deg % 60 === 0 ? INK : T));
      }
      return out.join('');
    }
    case 'rakhi': {
      const out = [path('M4 50Q20 44 34 50', L), path('M66 50Q80 56 96 50', L), path('M4 50l-2 6M4 50l-2-6M96 50l2 6M96 50l2-6', T)];
      for (let deg = 0; deg < 360; deg += 30) out.push(path(petal(50, 50, deg, 8, 16, 5), T));
      out.push(circle(50, 50, 8, L), circle(50, 50, 3.5, INK));
      for (let deg = 15; deg < 360; deg += 30) out.push(circle(...polar(50, 50, 28, deg), 1.6, INK));
      return out.join('');
    }
    case 'crescent':
      return [
        path('M58 14A36 36 0 1 0 82 74A30 30 0 1 1 58 14Z', L),
        path(star(72, 36, 11), INK),
        path(star(26, 20, 4), INK),
        path(star(88, 86, 3.5), INK),
      ].join('');
    case 'tree':
      return [
        path(star(50, 13, 9), INK),
        path('M50 22L30 44H40L22 64H34L14 86H86L66 64H78L60 44H70Z', L),
        path('M44 86V96H56V86', L),
        circle(40, 56, 2.4, INK),
        circle(60, 70, 2.4, INK),
        circle(46, 76, 2.4, INK),
        circle(56, 40, 2, INK),
        path('M33 64Q50 70 66 62M26 80Q50 86 74 78', T),
      ].join('');
    case 'fireworks': {
      const burst = (cx: number, cy: number, r: number, rays: number) => {
        const out: string[] = [];
        for (let i = 0; i < rays; i += 1) {
          const deg = (i * 360) / rays;
          const [x1, y1] = polar(cx, cy, r * 0.3, deg);
          const [x2, y2] = polar(cx, cy, r * 0.85, deg);
          out.push(path(`M${x1} ${y1}L${x2} ${y2}`, T));
          out.push(circle(...polar(cx, cy, r, deg), r * 0.06, INK));
        }
        return out.join('');
      };
      return [burst(50, 40, 34, 16), burst(18, 78, 14, 10), burst(84, 80, 12, 10), circle(50, 40, 3, INK)].join('');
    }
    case 'om':
      return [
        circle(50, 50, 44, L),
        circle(50, 50, 38, T),
        `<text x="50" y="68" text-anchor="middle" font-size="52" font-weight="700" font-family="'Noto Sans Devanagari', sans-serif" fill="#000">ॐ</text>`,
      ].join('');
    case 'dandiya':
      return [
        path('M18 88L76 14', `${LINE} stroke-width="6"`),
        path('M82 88L24 14', `${LINE} stroke-width="6"`),
        path('M24 80l8 6M66 24l8 6M76 80l-8 6M34 24l-8 6', `${LINE} stroke-width="4"`),
        circle(50, 51, 6, INK),
        circle(50, 51, 12, T),
        path(star(14, 30, 5), INK),
        path(star(86, 30, 5), INK),
      ].join('');
    case 'cake':
      return [
        path('M30 26C27 20 30 14 33 10C36 14 39 20 36 26Z', INK),
        path('M50 22C47 16 50 10 53 6C56 10 59 16 56 22Z', INK),
        path('M70 26C67 20 70 14 73 10C76 14 79 20 76 26Z', INK),
        path('M33 26V40M53 22V40M73 26V40', L),
        `<rect x="22" y="40" width="58" height="20" rx="3" ${L}/>`,
        `<rect x="12" y="60" width="78" height="26" rx="3" ${L}/>`,
        path('M22 50Q30 56 37 50T51 50T65 50T80 50', T),
        path('M12 72Q20 80 28 72T44 72T60 72T76 72T90 72', T),
        path('M6 90H96', L),
      ].join('');
    case 'rings':
      return [
        circle(38, 58, 24, `${LINE} stroke-width="5"`),
        circle(62, 58, 24, `${LINE} stroke-width="5"`),
        path('M62 22l-6-8h12z', `${LINE} stroke-width="2.5"`),
        path('M56 14l6 8 6-8', T),
        path(heart(50, 14, 10), INK),
      ].join('');
    case 'kalash':
      return [
        path('M30 30Q20 18 26 8Q36 14 40 26', L),
        path('M70 30Q80 18 74 8Q64 14 60 26', L),
        path('M42 26Q46 10 50 6Q54 10 58 26', L),
        `<ellipse cx="50" cy="26" rx="14" ry="9" ${L}/>`,
        path('M30 36H70', L),
        path('M34 36C14 46 16 80 32 90H68C84 80 86 46 66 36', L),
        path('M24 58H76', T),
        path('M50 63V75M44 69H56M50 63h5M56 69v5M50 75h-5M44 69v-5', T),
        circle(46.5, 66, 1.1, INK),
        circle(53.5, 66, 1.1, INK),
        circle(46.5, 72, 1.1, INK),
        circle(53.5, 72, 1.1, INK),
        path('M28 92H72', L),
      ].join('');
    case 'rattle':
      return [
        circle(40, 38, 26, L),
        circle(40, 38, 18, T),
        path(star(40, 38, 8), INK),
        path('M58 56L84 86', `${LINE} stroke-width="7"`),
        circle(86, 88, 6, L),
        path(star(82, 18, 5), INK),
        path(star(18, 80, 4), INK),
      ].join('');
    case 'flower': {
      const out: string[] = [];
      for (let deg = 0; deg < 360; deg += 30) out.push(path(petal(50, 42, deg, 8, 26, 7), T));
      out.push(circle(50, 42, 9, INK), path('M50 76V98', L), path(petal(50, 88, -150, 0, 18, 5), T), path(petal(50, 84, -30, 0, 18, 5), T));
      return out.join('');
    }
    case 'sun': {
      const out = [circle(50, 50, 20, L), circle(44, 46, 2.2, INK), circle(56, 46, 2.2, INK), path('M42 56Q50 63 58 56', L)];
      for (let deg = 0; deg < 360; deg += 30) {
        const [x1, y1] = polar(50, 50, 27, deg);
        const [x2, y2] = polar(50, 50, deg % 60 === 0 ? 44 : 37, deg);
        out.push(path(`M${x1} ${y1}L${x2} ${y2}`, L));
      }
      return out.join('');
    }
  }
}

function motifSvg(kind: Motif, size: number) {
  return `<svg class="motif" viewBox="0 0 100 100" width="${n(size)}mm" height="${n(size)}mm" xmlns="http://www.w3.org/2000/svg">${motifArt(kind)}</svg>`;
}

// ---------------------------------------------------------------------------
// Text sizing

const DEVANAGARI = /[ऀ-ॿ]/;
const COMBINING = /[ऀ-ःऺ-ॏ॑-ॗॢॣ]/g;

/** Rough rendered width of the text in em. Devanagari vowel signs take no width of their own. */
function emWidth(text: string, bold = true) {
  if (DEVANAGARI.test(text)) {
    const base = text.replace(COMBINING, '').length;
    return base * 0.62;
  }
  let width = 0;
  for (const ch of text) {
    if (ch === ' ') width += 0.28;
    else if ('il.,:;\'!|'.includes(ch)) width += 0.3;
    else if ('mwMW'.includes(ch)) width += 0.9;
    else if (ch >= 'A' && ch <= 'Z') width += bold ? 0.7 : 0.66;
    else width += bold ? 0.56 : 0.52;
  }
  return width;
}

/** Font size in mm so the text fits `lines` lines of `width` mm. */
function fit(text: string, width: number, max: number, min: number, lines = 1) {
  const em = emWidth(text);
  if (!em) return max;
  const size = (width * lines * 0.92) / em;
  return n(Math.max(min, Math.min(max, size)));
}

function isHindi(text: string) {
  return DEVANAGARI.test(text);
}

function textClass(text: string) {
  return isHindi(text) ? 'hi' : 'en';
}

function lines(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// Panels

type PanelPart = 'front' | 'inside' | 'full';

type Ctx = {
  input: CardInput;
  occasion: CardOccasion;
  heading: string;
  headingHi: string;
};

const SIGN_OFF = {
  en: { greet: 'With warm wishes,', invite: 'With love from,' },
  hi: { greet: 'शुभकामनाओं सहित', invite: 'निवेदक' },
} as const;

const LABELS = {
  en: { date: 'Date', time: 'Time', venue: 'Venue', rsvp: 'RSVP' },
  hi: { date: 'दिनांक', time: 'समय', venue: 'स्थान', rsvp: 'संपर्क' },
} as const;

function headingBlock(ctx: Ctx, w: number, scale: number, big: boolean) {
  const { input } = ctx;
  const style = input.style ?? 'classic';
  // The modern heading sits in a padded black block; minimal uses a light, wide face.
  const width = w * (style === 'modern' ? 0.62 : style === 'minimal' ? 0.7 : 0.78);
  const parts: string[] = [];
  const primaryMax = (big ? 17 : 12) * scale;
  if (input.language !== 'en' && ctx.headingHi) {
    const size = fit(ctx.headingHi, width, primaryMax, 6 * scale, ctx.headingHi.length > 18 ? 2 : 1);
    parts.push(`<div class="heading hi" style="font-size:${size}mm">${escapeHtml(ctx.headingHi)}</div>`);
  }
  if (input.language !== 'hi' && ctx.heading) {
    const max = input.language === 'both' ? primaryMax * 0.62 : primaryMax;
    const size = fit(ctx.heading, width, max, 5 * scale, ctx.heading.length > 16 ? 2 : 1);
    parts.push(`<div class="heading en${input.language === 'both' ? ' second' : ''}" style="font-size:${size}mm">${escapeHtml(ctx.heading)}</div>`);
  }
  if (!parts.length) return '';
  const heading = style === 'modern' ? `<div class="headbox">${parts.join('')}</div>` : parts.join('');
  return heading + dividerBlock(style, w, scale);
}

function namesBlock(ctx: Ctx, w: number, scale: number) {
  const names = ctx.input.invite?.names.trim();
  if (!names) return '';
  const size = fit(names, w * 0.74, 10 * scale, 4.5 * scale, names.length > 22 ? 2 : 1);
  return `<div class="names ${textClass(names)}" style="font-size:${size}mm">${escapeHtml(names)}</div>`;
}

function messageBlock(ctx: Ctx, w: number, h: number, scale: number) {
  const text = lines(ctx.input.message);
  if (!text.length) return '';
  const total = text.join(' ').length;
  // Fewer words get bigger type; long messages shrink to fit about half the panel.
  const area = w * 0.74 * h * 0.34;
  const size = n(Math.max(3 * scale, Math.min(6.4 * scale, Math.sqrt(area / Math.max(total, 1)) * 0.95)));
  return `<div class="message" style="font-size:${size}mm">${text
    .map((line) => `<p class="${textClass(line)}">${escapeHtml(line)}</p>`)
    .join('')}</div>`;
}

function detailsBlock(ctx: Ctx, scale: number) {
  const invite = ctx.input.invite;
  if (!invite) return '';
  const lang = ctx.input.language === 'en' ? 'en' : 'hi';
  const label = (key: keyof (typeof LABELS)['en']) =>
    ctx.input.language === 'both' ? `${LABELS.hi[key]} · ${LABELS.en[key]}` : LABELS[lang][key];
  const when = [invite.date.trim(), invite.time.trim()].filter(Boolean);
  const rows: string[] = [];
  if (invite.date.trim()) rows.push(row(label('date'), invite.date.trim()));
  if (invite.time.trim()) rows.push(row(label('time'), invite.time.trim()));
  if (invite.venue.trim()) rows.push(row(label('venue'), invite.venue.trim()));
  if (invite.rsvp.trim()) rows.push(row(label('rsvp'), invite.rsvp.trim()));
  if (!rows.length && !when.length) return '';
  return `<table class="details" style="font-size:${n(4.1 * scale)}mm">${rows.join('')}</table>`;
}

function row(label: string, value: string) {
  return `<tr><th class="${textClass(label)}">${escapeHtml(label)}</th><td class="${textClass(value)}">${escapeHtml(value).replace(/\n/g, '<br/>')}</td></tr>`;
}

function fromBlock(ctx: Ctx, scale: number) {
  const from = ctx.input.from.trim();
  if (!from) return '';
  const lang = ctx.input.language === 'en' ? 'en' : 'hi';
  const sign = ctx.input.invite ? SIGN_OFF[lang].invite : SIGN_OFF[lang].greet;
  return `<div class="from" style="font-size:${n(4.2 * scale)}mm"><span class="${lang}">${escapeHtml(sign)}</span><b class="${textClass(from)}">${escapeHtml(from)}</b></div>`;
}

function blessingBlock(ctx: Ctx, scale: number) {
  if (!ctx.occasion.blessing) return '';
  return `<div class="blessing hi" style="font-size:${n(3.6 * scale)}mm">${ctx.occasion.blessing}</div>`;
}

function pictureBlock(ctx: Ctx, size: number) {
  if (ctx.input.photo) {
    return `<div class="photo" style="width:${n(size * 1.25)}mm;height:${n(size)}mm"><img src="${escapeHtml(ctx.input.photo)}" alt=""/></div>`;
  }
  return motifSvg(ctx.occasion.motif, size);
}

function panel(ctx: Ctx, w: number, h: number, part: PanelPart) {
  const style = ctx.input.style ?? 'classic';
  const scale = Math.min(w / 194, h / 140.5) * (part === 'full' && h > 200 ? 1.15 : 1);
  // Text under the jharokha arch runs a little smaller to clear the arch and pillars; the thin
  // lace edge leaves a fixed margin, and wide lace panels run their serif type a little smaller.
  const arch = style === 'jharokha' ? jharokhaGeometry(w, h) : null;
  const wide = w > h * 1.2;
  const lace = style === 'lace' ? Math.min(w, h) * 0.105 : 0;
  const s = Math.max(0.6, scale) * (arch ? (arch.wide ? 0.86 : 0.93) : lace && wide ? 0.88 : style === 'floral' && wide && part === 'full' ? 0.86 : 1);
  // Styles without corner art need less room around the text.
  const c = style === 'modern' || style === 'minimal' ? 0 : style === 'royal' ? Math.min(Math.min(w, h) * 0.22, 32) * 0.9 : cornerSize(w, h);
  const pad = Math.min(w, h) * (style === 'minimal' ? 0.13 : 0.1);
  const blocks: string[] = [];
  if (part === 'front') {
    blocks.push(blessingBlock(ctx, s));
    blocks.push(pictureBlock(ctx, Math.min(w, h) * (ctx.input.invite?.names ? 0.3 : 0.36)));
    blocks.push(headingBlock(ctx, w, s, true));
    blocks.push(namesBlock(ctx, w, s));
  } else if (part === 'inside') {
    blocks.push(motifSvg(ctx.occasion.motif, Math.min(w, h) * 0.12));
    blocks.push(messageBlock(ctx, w, h * 0.9, s));
    if (ctx.input.invite) blocks.push(namesBlock(ctx, w, s * 0.8));
    blocks.push(detailsBlock(ctx, s));
    blocks.push(fromBlock(ctx, s));
  } else {
    const tall = h > w * 1.2;
    const busy = Boolean(ctx.input.invite);
    const small = s * (tall ? 1 : 0.85);
    blocks.push(blessingBlock(ctx, s));
    blocks.push(pictureBlock(ctx, Math.min(w, h) * (tall ? (busy ? 0.24 : 0.32) : busy ? 0.16 : 0.22)));
    blocks.push(headingBlock(ctx, w, busy ? s * 0.85 : s, tall));
    blocks.push(namesBlock(ctx, w, s));
    blocks.push(messageBlock(ctx, w, h * (tall ? (busy ? 0.4 : 0.6) : busy ? 0.3 : 0.42), small));
    blocks.push(detailsBlock(ctx, small * (busy && !tall ? 0.9 : 1)));
    blocks.push(fromBlock(ctx, small));
  }
  // The jharokha arch sets its own room: under the arch and between the pillars.
  const side = n(arch ? arch.side : lace || Math.max(pad, c * 0.55));
  const left = style === 'modern' ? n(modernBand(w, h) + pad * 0.9) : side;
  const vertical = n(lace || Math.max(pad, c * (style === 'floral' || style === 'festive' ? 0.5 : 0.42)));
  const top = arch ? n(arch.top) : vertical;
  const bottom = arch ? n(arch.bottom) : vertical;
  const inner = `padding:${top}mm ${side}mm ${bottom}mm ${left}mm;gap:${n((style === 'minimal' ? 3.4 : 2.6) * s)}mm`;
  return `<div class="panel s-${style}" style="width:${n(w)}mm;height:${n(h)}mm">${styleFrame(style, ctx.occasion.corner, w, h)}<div class="inner" style="${inner}">${blocks.filter(Boolean).join('')}</div></div>`;
}

// ---------------------------------------------------------------------------
// Sheets

const CSS = `
  ${pageCss()}
  html, body { padding: 0; margin: 0; }
  body { font-family: system-ui, -apple-system, "Segoe UI", "Noto Sans Devanagari", sans-serif; color: #000; line-height: 1.2; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; box-sizing: border-box; }
  .page { width: ${PAGE_W}mm; height: ${PAGE_H}mm; overflow: hidden; position: relative; page-break-after: always; break-after: page; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  .hi { font-family: "Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif; }
  .panel { position: absolute; overflow: hidden; }
  .panel .frame { position: absolute; left: 0; top: 0; }
  .inner { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
  .heading { font-weight: 800; line-height: 1.1; letter-spacing: 0.01em; }
  .heading.hi { line-height: 1.35; font-weight: 700; }
  .heading.second { font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }
  .names { font-weight: 800; line-height: 1.2; }
  .blessing { font-weight: 600; letter-spacing: 0.04em; }
  .message p { margin: 0 0 0.35em; font-weight: 500; }
  .message p.hi { line-height: 1.5; }
  .message p:last-child { margin-bottom: 0; }
  .details { border-collapse: collapse; margin: 0 auto; }
  .details th, .details td { border: 0; padding: 0.4mm 1.4mm; vertical-align: top; }
  .details th { text-align: right; font-weight: 600; white-space: nowrap; border-right: 0.5mm solid #000; }
  .details td { text-align: left; font-weight: 700; }
  .from { display: flex; flex-direction: column; align-items: center; gap: 0.6mm; }
  .from span { font-weight: 500; font-style: italic; }
  .from span.hi { font-style: normal; }
  .from b { font-weight: 800; font-size: 1.2em; }
  .motif { flex: none; }
  .photo { flex: none; border: 0.8mm solid #000; border-radius: 3mm; overflow: hidden; padding: 1mm; }
  .photo img { width: 100%; height: 100%; object-fit: cover; border-radius: 2mm; filter: grayscale(1) contrast(1.1); display: block; }
  .rot { transform: rotate(180deg); }
  .fold { position: absolute; left: 0; right: 0; border-top: 0.35mm dashed #000; }
  .fold span { position: absolute; left: 50%; top: -2.2mm; transform: translateX(-50%); background: #fff; padding: 0 2mm; font-size: 2.8mm; letter-spacing: 0.08em; }
  .cutv { position: absolute; top: 0; bottom: 0; border-left: 0.3mm dashed #000; }
  .divider { flex: none; display: block; }
  /* Royal: serif English type, italic message. */
  .s-royal .heading.en, .s-royal .names.en, .s-royal .from b.en { font-family: Georgia, "Times New Roman", serif; font-weight: 700; }
  .s-royal .heading.second { letter-spacing: 0.12em; }
  .s-royal .message p.en { font-family: Georgia, "Times New Roman", serif; font-style: italic; }
  /* Modern: left aligned, heading in a solid black block. */
  .s-modern .inner { align-items: flex-start; text-align: left; justify-content: center; }
  .s-modern .headbox { background: #000; color: #fff; padding: 2.2mm 4mm; border-radius: 1.2mm; align-self: stretch; }
  .s-modern .heading { color: #fff; font-weight: 900; }
  .s-modern .heading.second { letter-spacing: 0.06em; }
  .s-modern .details { margin: 0; }
  .s-modern .details th { text-align: left; border-right: 0; padding-left: 0; }
  .s-modern .from { align-items: flex-start; }
  .s-modern .photo { border-radius: 0; }
  /* Minimal: light weights, generous spacing. */
  .s-minimal .heading { font-weight: 400; letter-spacing: 0.03em; }
  .s-minimal .heading.hi { font-weight: 500; }
  .s-minimal .heading.second { font-weight: 500; letter-spacing: 0.16em; }
  .s-minimal .names { font-weight: 600; }
  .s-minimal .message p { font-weight: 400; }
  .s-minimal .from b { font-weight: 700; font-size: 1.05em; }
  .s-minimal .photo { border-width: 0.3mm; border-radius: 0; padding: 0; }
  .s-minimal .details th { border-right-width: 0.25mm; font-weight: 500; }
  /* Floral and festive keep the classic type, slightly rounder. */
  .s-floral .heading.en { font-family: Georgia, "Times New Roman", serif; font-style: italic; }
  /* Lace: italic serif heading, like a lettered doily. */
  .s-lace .heading.en { font-family: Georgia, "Times New Roman", serif; font-style: italic; font-weight: 700; }
  .s-lace .heading.second { font-style: normal; letter-spacing: 0.06em; }
  .s-lace .photo { border-radius: 50%; }
  .s-lace .photo img { border-radius: 50%; }
  /* Jharokha: upright serif capitals under the arch. */
  .s-jharokha .heading.en, .s-jharokha .names.en, .s-jharokha .from b.en { font-family: Georgia, "Times New Roman", serif; font-weight: 700; }
  .s-jharokha .heading.second { letter-spacing: 0.16em; }
  .s-jharokha .photo { border-radius: 50% 50% 2mm 2mm / 32% 32% 2mm 2mm; }
  .s-jharokha .photo img { border-radius: 50% 50% 1mm 1mm / 32% 32% 1mm 1mm; }
`;

function ctxFor(input: CardInput): Ctx {
  const occasion = cardOccasion(input.occasion);
  return {
    input,
    occasion,
    heading: input.heading.trim(),
    headingHi: input.headingHi.trim(),
  };
}

export function cardHtml(input: CardInput) {
  const ctx = ctxFor(input);
  let body = '';
  if (input.format === 'folded') {
    // The front goes upside down on the top half: fold backwards (print outside) and it stands
    // the right way up, like a tent card. The bottom half carries the message.
    body = `<div class="page">
      <div class="rot" style="position:absolute;left:0;top:0;width:${PAGE_W}mm;height:${HALF_H}mm">${place(panel(ctx, PAGE_W, HALF_H - 1.5, 'front'), 0, 0)}</div>
      <div class="fold" style="top:${HALF_H}mm"><span>FOLD · PRINT SIDE OUT</span></div>
      ${place(panel(ctx, PAGE_W, HALF_H - 1.5, 'inside'), 0, HALF_H + 1.5)}
    </div>`;
  } else if (input.format === 'flat') {
    body = `<div class="page">${place(panel(ctx, PAGE_W, PAGE_H, 'full'), 0, 0)}</div>`;
  } else if (input.format === 'two') {
    const h = HALF_H - 2;
    body = `<div class="page">
      ${place(panel(ctx, PAGE_W, h, 'full'), 0, 0)}
      <div class="fold" style="top:${HALF_H}mm"><span>CUT</span></div>
      ${place(panel(ctx, PAGE_W, h, 'full'), 0, HALF_H + 2)}
    </div>`;
  } else {
    const w = PAGE_W / 2 - 2;
    const h = HALF_H - 2;
    const cells = [
      [0, 0],
      [PAGE_W / 2 + 2, 0],
      [0, HALF_H + 2],
      [PAGE_W / 2 + 2, HALF_H + 2],
    ]
      .map(([x, y]) => place(panel(ctx, w, h, 'full'), x, y))
      .join('');
    body = `<div class="page">${cells}
      <div class="fold" style="top:${HALF_H}mm"></div>
      <div class="cutv" style="left:${PAGE_W / 2}mm"></div>
    </div>`;
  }
  return input.format === 'flat' ? madeHere(wrapPrintHtml(body, CSS)) : wrapPrintHtml(body, CSS);
}

function place(html: string, x: number, y: number) {
  return html.replace(/class="(panel[^"]*)" style="/, (_, cls: string) => `class="${cls}" style="left:${n(x)}mm;top:${n(y)}mm;`);
}

/** How many cards one sheet makes. */
export function cardsPerSheet(format: CardFormat) {
  return format === 'four' ? 4 : format === 'two' ? 2 : 1;
}
