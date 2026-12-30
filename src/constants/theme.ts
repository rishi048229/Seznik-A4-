import '@/global.css';

import { Appearance, Platform } from 'react-native';

import { readThemeMode, type ThemeMode } from '@/lib/theme-store';

/**
 * Seznik brand palette (Brand Style Guide v1.0, Sept 2026), in a light and a dark set.
 * Primary green #00B451 (Pantone 7481 C), neutral greys, peach accent #FFB7A4.
 *
 * Every token object below (Brand, Colors.light, Glass, Gradients) reads the active scheme when a
 * property is read, so module-level styles made with `themedStyles` and inline colours follow the
 * theme. The app remounts its screens when the scheme changes (components/theme-ripple.tsx).
 */
export type Scheme = 'light' | 'dark';

let mode: ThemeMode = readThemeMode();
let scheme: Scheme = resolve(mode);
// Native parts (alerts, keyboard, date pickers) follow the chosen mode too.
setNativeScheme(mode);

function setNativeScheme(next: ThemeMode) {
  try {
    Appearance.setColorScheme(next === 'system' ? 'auto' : next);
  } catch {
    // Not available (web): only the app's own colours change.
  }
}

function resolve(next: ThemeMode): Scheme {
  if (next === 'light' || next === 'dark') return next;
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
}

export function currentScheme() {
  return scheme;
}

export function currentThemeMode() {
  return mode;
}

/** What the scheme would be under this mode (used before switching, to colour the ripple). */
export function schemeFor(next: ThemeMode) {
  // The phone's own setting is hidden while an override is on, so drop the override to read it.
  if (next === 'system') setNativeScheme('system');
  return resolve(next);
}

/** Only theme-ripple.tsx calls this: it remounts the screens right after. */
export function applyThemeMode(next: ThemeMode) {
  mode = next;
  setNativeScheme(next);
  scheme = resolve(next);
}

type Tokens<K extends string> = Record<K, string>;

/** An object whose every property returns the light or dark value of the active scheme. */
function tokens<K extends string>(light: Tokens<K>, dark: Tokens<K>): Tokens<K> {
  const out = {} as Tokens<K>;
  for (const key of Object.keys(light) as K[]) {
    Object.defineProperty(out, key, { enumerable: true, get: () => (scheme === 'dark' ? dark : light)[key] });
  }
  return out;
}

/**
 * Module-level styles that follow the theme: `const styles = themedStyles(() => StyleSheet.create({...}))`.
 * Each scheme's sheet is built once, the first time it is used.
 */
export function themedStyles<T extends object>(factory: () => T): T {
  const cache: Partial<Record<Scheme, T>> = {};
  const get = () => (cache[scheme] ??= factory());
  const out = {} as T;
  for (const key of Object.keys(get()) as (keyof T)[]) {
    Object.defineProperty(out, key, { enumerable: true, get: () => get()[key] });
  }
  return out;
}

/** Pick a value per scheme, at render time. */
export function byScheme<T>(light: T, dark: T): T {
  return scheme === 'dark' ? dark : light;
}

const BrandLight = {
  /** Fills and decoration only: never put text or white icons on it (2.75:1). */
  green: '#00B451',
  /** Green for text ≥18px and icons on white (4.81:1). */
  greenInk: '#007A36',
  /** Green for small text. */
  greenText: '#00652D',
  greenDeep: '#005426',
  mint: '#D9F1E3',
  mintStrong: '#B6E6CA',
  peach: '#FFB7A4',
  peachSoft: '#FFE2D9',
  grey900: '#2F3431',
  grey700: '#666D69',
  grey500: '#959C98',
  grey300: '#C3CAC6',
  grey200: '#DCE1DE',
  grey100: '#ECF0EE',
  white: '#FFFFFF',
  /** Body text: near-black with a hint of green. */
  ink: '#141B18',
  danger: '#C93D26',
};

const BrandDark: typeof BrandLight = {
  green: '#00B451',
  greenInk: '#00B451',
  greenText: '#00B451',
  greenDeep: '#00B451',
  // Neutral, not green: dark mode is black, and green is kept for what can be pressed or is chosen.
  mint: '#1C1C1C',
  mintStrong: '#2A2A2A',
  peach: '#FFB7A4',
  peachSoft: '#2E1F1A',
  grey900: '#DADADA',
  grey700: '#A8A8A8',
  grey500: '#8A8A8A',
  grey300: '#444444',
  grey200: '#2C2C2C',
  grey100: '#000000',
  white: '#FFFFFF',
  ink: '#F2F2F2',
  danger: '#FF7A62',
};

/** Text and icons on Seznik green, in both schemes: 7:1, where white would only reach 2.75:1. */
const OnGreen = '#04140A';

export const Brand = tokens(BrandLight, BrandDark);

/** Text that sits on peach or white paper stays dark in both schemes. */
export const InkOnLight = '#141B18';

const paletteLight = {
  text: BrandLight.ink,
  textSecondary: '#4F5753',
  background: BrandLight.grey100,
  backgroundElement: BrandLight.mint,
  backgroundSelected: BrandLight.mintStrong,
  primary: BrandLight.green,
  /** Small green text. */
  primaryDark: BrandLight.greenText,
  /** Large green text, icons and outlines. For a fill use `primarySolid`. */
  primaryInk: BrandLight.greenInk,
  /** Buttons, selected chips, tabs. Text and icons on it are `onPrimary`, never white. */
  primarySolid: BrandLight.green,
  primaryDeep: BrandLight.greenDeep,
  accent: BrandLight.peach,
  accentSoft: BrandLight.peachSoft,
  card: BrandLight.white,
  /** Solid panels: cards, inputs, rows. White in light, near-black on the black page in dark. */
  surface: '#FFFFFF',
  /** A raised surface on top of `surface` (chips, steppers inside cards). */
  surfaceRaised: '#F6F8F7',
  /** Printed-paper previews: always white, in both schemes. */
  paper: '#FFFFFF',
  /** Text and icons on `primarySolid` and the green cards. */
  onPrimary: OnGreen,
  /** Quieter text on the same green. */
  onPrimarySoft: 'rgba(4, 20, 10, 0.8)',
  border: BrandLight.grey200,
  borderStrong: BrandLight.grey300,
  white: '#FFFFFF',
  danger: BrandLight.danger,
  muted: '#6F7772',
  neutral: BrandLight.grey900,
};

const paletteDark: typeof paletteLight = {
  text: BrandDark.ink,
  textSecondary: '#ABABAB',
  background: BrandDark.grey100,
  backgroundElement: BrandDark.mint,
  backgroundSelected: BrandDark.mintStrong,
  primary: BrandDark.green,
  primaryDark: BrandDark.greenText,
  primaryInk: BrandDark.greenInk,
  primarySolid: BrandDark.green,
  primaryDeep: BrandDark.greenDeep,
  accent: BrandDark.peach,
  accentSoft: BrandDark.peachSoft,
  card: '#141414',
  surface: '#141414',
  surfaceRaised: '#212121',
  paper: '#FFFFFF',
  onPrimary: OnGreen,
  onPrimarySoft: 'rgba(4, 20, 10, 0.8)',
  border: BrandDark.grey200,
  borderStrong: BrandDark.grey300,
  white: '#FFFFFF',
  danger: BrandDark.danger,
  muted: BrandDark.grey500,
  neutral: BrandDark.grey900,
};

export type Palette = typeof paletteLight;

/** `Colors.light` is the active palette (the name is kept so existing code reads it unchanged). */
export const Colors = {
  get light(): Palette {
    return scheme === 'dark' ? paletteDark : paletteLight;
  },
  get dark(): Palette {
    return scheme === 'dark' ? paletteDark : paletteLight;
  },
};

export type ThemeColor = keyof Palette;

/**
 * Seznik Glass System (settled by design review):
 * T1 true glass (real blur): dock, + button, quick-create panel only.
 * T2 frost (no blur): cards and rows over the backdrop.
 * T3 solid: the A4 preview, settings, forms, device lists, errors.
 */
export const Glass = tokens(
  {
    // T1
    chromeFill: 'rgba(255, 255, 255, 0.55)',
    chromeVeil: 'rgba(236, 242, 239, 0.6)',
    chromeShadow: '0 16px 40px rgba(0, 84, 38, 0.22)',
    // T2
    fill: 'rgba(255, 255, 255, 0.8)',
    fillStrong: 'rgba(255, 255, 255, 0.92)',
    border: 'rgba(255, 255, 255, 0.95)',
    shadow: '0 4px 14px rgba(0, 84, 38, 0.11)',
    // T3
    solidBorder: 'rgba(0, 150, 68, 0.2)',
    borderTint: 'rgba(0, 150, 68, 0.2)',
    shadowStrong: '0 16px 40px rgba(0, 84, 38, 0.22)',
    greenFill: 'rgba(0, 180, 81, 0.14)',
  },
  {
    chromeFill: 'rgba(22, 22, 22, 0.72)',
    chromeVeil: 'rgba(0, 0, 0, 0.62)',
    chromeShadow: '0 16px 40px rgba(0, 0, 0, 0.55)',
    fill: 'rgba(20, 20, 20, 0.92)',
    fillStrong: 'rgba(20, 20, 20, 0.97)',
    border: 'rgba(255, 255, 255, 0.12)',
    shadow: '0 4px 14px rgba(0, 0, 0, 0.35)',
    solidBorder: 'rgba(255, 255, 255, 0.12)',
    borderTint: 'rgba(255, 255, 255, 0.12)',
    shadowStrong: '0 16px 40px rgba(0, 0, 0, 0.55)',
    greenFill: 'rgba(0, 180, 81, 0.2)',
  }
);

export const Gradients = tokens(
  {
    brand: 'linear-gradient(135deg, #00B451 0%, #00AA4C 100%)',
    brandDeep: `linear-gradient(160deg, ${BrandLight.greenDeep} 0%, #003618 100%)`,
    peach: `linear-gradient(135deg, #FFCDBE 0%, ${BrandLight.peach} 100%)`,
    mint: `linear-gradient(180deg, #E8F6EE 0%, ${BrandLight.mint} 100%)`,
  },
  {
    brand: 'linear-gradient(135deg, #00B451 0%, #00AA4C 100%)',
    brandDeep: 'linear-gradient(160deg, #1C1C1C 0%, #0A0A0A 100%)',
    peach: 'linear-gradient(135deg, #2E1F1A 0%, #1C1411 100%)',
    mint: 'linear-gradient(180deg, #222222 0%, #1C1C1C 100%)',
  }
);

/** Switzer, the brand typeface (Fontshare, ITF Free Font Licence). Loaded in app/_layout.tsx. */
export const BrandFonts = {
  regular: 'Switzer-Regular',
  medium: 'Switzer-Medium',
  semibold: 'Switzer-Semibold',
  bold: 'Switzer-Bold',
  black: 'Switzer-Black',
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const BottomTabInset = Platform.select({ ios: 112, android: 120, default: 96 }) ?? 96;
export const MaxContentWidth = 800;
export const A4_RATIO = 1 / 1.414;
