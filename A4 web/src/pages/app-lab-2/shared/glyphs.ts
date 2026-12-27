/* Seznik line glyphs, copied from src/components/live-icon.tsx (the phone app's own icons). */
export type Tone = 'line' | 'accentLine' | 'accentFill' | 'softFill';
export type Part = { d: string; tone?: Tone };
export type Layer = { parts: Part[]; motion?: string; origin?: [number, number]; idle?: boolean };
export type Glyph = { layers: Layer[]; loopMs?: number };

export const GLYPHS = {
  home: {
    layers: [
      { parts: [{ d: 'M3.5 10.6 12 3.8l8.5 6.8' }], motion: 'lift', origin: [12, 8] },
      { parts: [{ d: 'M6 9.4V19a1.2 1.2 0 0 0 1.2 1.2h9.6A1.2 1.2 0 0 0 18 19V9.4' }] },
      { parts: [{ d: 'M10 20.2v-5.4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5.4z', tone: 'accentFill' }], motion: 'pop', origin: [12, 20], idle: true },
    ],
  },
  tattoo: {
    layers: [
      {
        parts: [
          { d: 'M12 20c-4.8-3.3-8.3-6.4-8.3-10.4A4.1 4.1 0 0 1 8 5.3c1.6 0 3 .9 4 2.2 1-1.3 2.4-2.2 4-2.2a4.1 4.1 0 0 1 4.3 4.3c0 4-3.5 7.1-8.3 10.4z', tone: 'softFill' },
          { d: 'M12 20c-4.8-3.3-8.3-6.4-8.3-10.4A4.1 4.1 0 0 1 8 5.3c1.6 0 3 .9 4 2.2 1-1.3 2.4-2.2 4-2.2a4.1 4.1 0 0 1 4.3 4.3c0 4-3.5 7.1-8.3 10.4z' },
        ],
        motion: 'beat',
        origin: [12, 12],
        idle: true,
      },
      { parts: [{ d: 'M2.4 11.2h19.2l-1.5 2 1.5 2H2.4l1.5-2z', tone: 'accentFill' }], motion: 'swing', origin: [12, 13] },
    ],
    loopMs: 1800,
  },
  jobs: {
    layers: [
      { parts: [{ d: 'M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z', tone: 'softFill' }, { d: 'M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z' }] },
      { parts: [{ d: 'M12 12V7.2', tone: 'accentLine' }], motion: 'tick', origin: [12, 12], idle: true },
      { parts: [{ d: 'm12 12 3.2 2.1' }], motion: 'none' },
    ],
    loopMs: 6000,
  },
  me: {
    layers: [
      { parts: [{ d: 'M5 20.3c.4-3.6 3.3-6 7-6s6.6 2.4 7 6' }] },
      { parts: [{ d: 'M12 11.6a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4z', tone: 'softFill' }, { d: 'M12 11.6a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4z' }], motion: 'tilt', origin: [12, 11.6] },
    ],
  },
  plus: {
    layers: [{ parts: [{ d: 'M12 5v14M5 12h14' }], motion: 'spin', origin: [12, 12] }],
  },
  document: {
    layers: [
      { parts: [{ d: 'M7 3h7.2L19 7.8V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', tone: 'softFill' }, { d: 'M7 3h7.2L19 7.8V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z' }, { d: 'M14 3.2v4.8h4.8' }], motion: 'lift', origin: [12, 21] },
      { parts: [{ d: 'M8.6 12.5h6.8M8.6 16h4.4', tone: 'accentLine' }], motion: 'nudge', origin: [12, 14], idle: true },
    ],
  },
  text: {
    layers: [
      { parts: [{ d: 'M5 7V5h12v2M11 5v14M8.6 19h4.8' }], motion: 'pop', origin: [11, 12] },
      { parts: [{ d: 'M18.5 11.5V20', tone: 'accentLine' }], motion: 'blink', idle: true },
    ],
    loopMs: 1100,
  },
  photo: {
    layers: [
      { parts: [{ d: 'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z' }] },
      { parts: [{ d: 'm4.6 17.4 5-5.2 3.6 3.6 2.4-2.4 3.8 4v.6a1 1 0 0 1-1 1H5.6a1 1 0 0 1-1-1z', tone: 'accentFill' }] },
      { parts: [{ d: 'M15.5 7.4a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2z', tone: 'accentFill' }], motion: 'lift', origin: [15.5, 9], idle: true },
    ],
  },
  scan: {
    layers: [
      { parts: [{ d: 'M4 8.2V6a2 2 0 0 1 2-2h2.2M15.8 4H18a2 2 0 0 1 2 2v2.2M20 15.8V18a2 2 0 0 1-2 2h-2.2M8.2 20H6a2 2 0 0 1-2-2v-2.2' }], motion: 'pop', origin: [12, 12] },
      { parts: [{ d: 'M6.8 12h10.4', tone: 'accentLine' }], motion: 'sweep', idle: true },
    ],
    loopMs: 1600,
  },
  map: {
    layers: [
      { parts: [{ d: 'M9 4.2 15 6.6v13.2l-6-2.4z', tone: 'softFill' }, { d: 'M3.5 6.4 9 4.2l6 2.4 5.5-2.2v13.4L15 20l-6-2.4-5.5 2.2z' }, { d: 'M9 4.2v13.4M15 6.6V20' }], motion: 'squash', origin: [12, 12] },
      { parts: [{ d: 'M5.8 21.6h12.4M5.8 20.4v2.4M18.2 20.4v2.4', tone: 'accentLine' }], motion: 'none' },
    ],
  },
  label: {
    layers: [
      {
        parts: [{ d: 'M3.6 12.2V5.1a1.5 1.5 0 0 1 1.5-1.5h7.1l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.6 6.6a1.5 1.5 0 0 1-2.1 0z', tone: 'softFill' }, { d: 'M3.6 12.2V5.1a1.5 1.5 0 0 1 1.5-1.5h7.1l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.6 6.6a1.5 1.5 0 0 1-2.1 0z' }, { d: 'M8.3 6.9a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8z', tone: 'accentFill' }],
        motion: 'swing',
        origin: [8.3, 8.3],
        idle: true,
      },
    ],
    loopMs: 2400,
  },
  invoice: {
    layers: [
      { parts: [{ d: 'M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z', tone: 'softFill' }, { d: 'M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z' }], motion: 'lift', origin: [12, 21] },
      { parts: [{ d: 'M9 8h6M9 11.5h6M9 15h3.5', tone: 'accentLine' }] },
    ],
  },
  web: {
    layers: [
      { parts: [{ d: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z' }, { d: 'M3.6 9h16.8M3.6 15h16.8' }] },
      { parts: [{ d: 'M12 3.2c-2.6 2.5-3.8 5.5-3.8 8.8s1.2 6.3 3.8 8.8c2.6-2.5 3.8-5.5 3.8-8.8S14.6 5.7 12 3.2z', tone: 'accentLine' }], motion: 'squash', origin: [12, 12], idle: true },
    ],
    loopMs: 2600,
  },
  printer: {
    layers: [
      { parts: [{ d: 'M7.2 13.6h9.6v6.6a.8.8 0 0 1-.8.8H8a.8.8 0 0 1-.8-.8z', tone: 'softFill' }, { d: 'M7.2 13.6h9.6v6.6a.8.8 0 0 1-.8.8H8a.8.8 0 0 1-.8-.8z' }, { d: 'M9.6 16.6h4.8M9.6 18.8h3', tone: 'accentLine' }], motion: 'drop', origin: [12, 14], idle: true },
      { parts: [{ d: 'M6.8 9V4.4a.9.9 0 0 1 .9-.9h8.6a.9.9 0 0 1 .9.9V9' }, { d: 'M6.6 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-1.6' }] },
      { parts: [{ d: 'M17.4 11.4a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8z', tone: 'accentFill' }], motion: 'blink', idle: true },
    ],
    loopMs: 2200,
  },
  bluetooth: {
    layers: [
      { parts: [{ d: 'm7 7.5 10 9L12 21V3l5 4.5-10 9' }], motion: 'pop', origin: [12, 12] },
      { parts: [{ d: 'M19.6 9.4c.9 1.6.9 3.6 0 5.2M4.4 9.4c-.9 1.6-.9 3.6 0 5.2', tone: 'accentLine' }], motion: 'ripple', origin: [12, 12], idle: true },
    ],
    loopMs: 1500,
  },
  sliders: {
    layers: [
      { parts: [{ d: 'M4 7h16M4 12h16M4 17h16' }] },
      { parts: [{ d: 'M8 5.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM15 15.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z', tone: 'accentFill' }], motion: 'nudge', idle: true },
      { parts: [{ d: 'M13 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z', tone: 'accentFill' }], motion: 'drop' },
    ],
    loopMs: 2400,
  },
  check: {
    layers: [
      { parts: [{ d: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z', tone: 'softFill' }, { d: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z' }], motion: 'pop', origin: [12, 12] },
      { parts: [{ d: 'm8 12.3 2.7 2.7L16.2 9.4', tone: 'accentLine' }] },
    ],
  },
  search: {
    layers: [
      { parts: [{ d: 'M10.8 4a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6z', tone: 'softFill' }, { d: 'M10.8 4a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6z' }, { d: 'm15.8 15.8 4.4 4.4', tone: 'accentLine' }], motion: 'tilt', origin: [10.8, 10.8] },
    ],
  },
  heart: {
    layers: [
      {
        parts: [
          { d: 'M12 20c-4.8-3.3-8.3-6.4-8.3-10.4A4.1 4.1 0 0 1 8 5.3c1.6 0 3 .9 4 2.2 1-1.3 2.4-2.2 4-2.2a4.1 4.1 0 0 1 4.3 4.3c0 4-3.5 7.1-8.3 10.4z', tone: 'accentFill' },
        ],
        motion: 'beat',
        origin: [12, 12],
      },
    ],
  },
  upload: {
    layers: [
      { parts: [{ d: 'M4 15.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2.5' }] },
      { parts: [{ d: 'M12 15V4.5M7.8 8.5 12 4.3l4.2 4.2', tone: 'accentLine' }], motion: 'lift', idle: true },
    ],
    loopMs: 1600,
  },
  battery: {
    layers: [
      { parts: [{ d: 'M5 7h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM21 10.5v3' }] },
      { parts: [{ d: 'M6 9.6h7.5v4.8H6z', tone: 'accentFill' }], motion: 'blink' },
    ],
  },
  grid: {
    layers: [
      { parts: [{ d: 'M4 4h6.5v6.5H4zM13.5 13.5H20V20h-6.5z', tone: 'softFill' }, { d: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z' }], motion: 'pop', origin: [12, 12] },
    ],
  },
  close: {
    layers: [{ parts: [{ d: 'M6.5 6.5l11 11M17.5 6.5l-11 11' }], motion: 'spin', origin: [12, 12] }],
  },
  layers: {
    layers: [
      { parts: [{ d: 'M12 4 3.5 8.5 12 13l8.5-4.5z', tone: 'softFill' }, { d: 'M12 4 3.5 8.5 12 13l8.5-4.5z' }], motion: 'lift', origin: [12, 8.5] },
      { parts: [{ d: 'm3.5 12.5 8.5 4.5 8.5-4.5M3.5 16 12 20.5l8.5-4.5', tone: 'accentLine' }] },
    ],
  },
} satisfies Record<string, Glyph>;

export type GlyphName = keyof typeof GLYPHS;
