/**
 * Professional templates: Kids. Learning sheets, colouring pages, cut-and-fold toys, games, charts
 * and party printables. Every picture is our own line art, drawn in a 100 × 100 box and placed with
 * a fixed outline thickness in mm; puzzles are generated from a fixed seed and checked.
 */
import { scissorsArt } from './ornaments';
import { art, BLACK, box, field, fill, hline, icon, make, makePages, rbox, t, vline, WHITE, writingLines, type CanvasTemplate } from './template-kit';
import type { El, SvgEl, TextEl } from './types';

/** Single-stroke capitals and digits on a 100-unit cap height (y down); `w` is the advance. */
const GLYPHS: Record<string, { w: number; d: string }> = {
  A: { w: 64, d: 'M0 100 L32 0 L64 100 M13 62 H51' },
  B: { w: 58, d: 'M0 100 V0 H32 C46 0 54 10 54 24 C54 38 46 47 32 47 H0 M32 47 C48 47 58 58 58 73 C58 90 48 100 32 100 H0' },
  C: { w: 60, d: 'M60 20 C54 7 43 0 32 0 C13 0 0 22 0 50 C0 78 13 100 32 100 C43 100 54 93 60 80' },
  D: { w: 60, d: 'M0 0 V100 H24 C47 100 60 80 60 50 C60 20 47 0 24 0 Z' },
  E: { w: 52, d: 'M52 0 H0 V100 H52 M0 50 H42' },
  F: { w: 52, d: 'M52 0 H0 V100 M0 50 H42' },
  G: { w: 62, d: 'M60 20 C54 7 43 0 32 0 C13 0 0 22 0 50 C0 78 13 100 32 100 C50 100 62 86 62 62 V56 H36' },
  H: { w: 60, d: 'M0 0 V100 M60 0 V100 M0 50 H60' },
  I: { w: 36, d: 'M18 0 V100 M0 0 H36 M0 100 H36' },
  J: { w: 50, d: 'M14 0 H50 M38 0 V70 C38 90 30 100 18 100 C8 100 2 94 0 84' },
  K: { w: 56, d: 'M0 0 V100 M54 0 L0 62 M20 40 L56 100' },
  L: { w: 50, d: 'M0 0 V100 H50' },
  M: { w: 72, d: 'M0 100 V0 L36 64 L72 0 V100' },
  N: { w: 60, d: 'M0 100 V0 L60 100 V0' },
  O: { w: 64, d: 'M32 0 C50 0 64 22 64 50 C64 78 50 100 32 100 C14 100 0 78 0 50 C0 22 14 0 32 0 Z' },
  P: { w: 56, d: 'M0 100 V0 H32 C47 0 56 11 56 26 C56 41 47 52 32 52 H0' },
  Q: { w: 64, d: 'M32 0 C50 0 64 22 64 50 C64 78 50 100 32 100 C14 100 0 78 0 50 C0 22 14 0 32 0 Z M38 72 L64 104' },
  R: { w: 58, d: 'M0 100 V0 H32 C47 0 56 11 56 26 C56 41 47 52 32 52 H0 M28 52 L58 100' },
  S: { w: 56, d: 'M54 16 C48 5 39 0 28 0 C13 0 3 8 3 24 C3 40 17 44 28 47 C45 52 56 58 56 75 C56 92 44 100 28 100 C14 100 4 93 0 82' },
  T: { w: 60, d: 'M0 0 H60 M30 0 V100' },
  U: { w: 60, d: 'M0 0 V66 C0 88 12 100 30 100 C48 100 60 88 60 66 V0' },
  V: { w: 64, d: 'M0 0 L32 100 L64 0' },
  W: { w: 84, d: 'M0 0 L20 100 L42 28 L64 100 L84 0' },
  X: { w: 60, d: 'M0 0 L60 100 M60 0 L0 100' },
  Y: { w: 62, d: 'M0 0 L31 50 L62 0 M31 50 V100' },
  Z: { w: 58, d: 'M0 0 H58 L0 100 H58' },
  '0': { w: 52, d: 'M26 0 C41 0 52 22 52 50 C52 78 41 100 26 100 C11 100 0 78 0 50 C0 22 11 0 26 0 Z' },
  '1': { w: 30, d: 'M2 20 L26 0 V100' },
  '2': { w: 52, d: 'M2 22 C4 8 14 0 27 0 C41 0 51 10 51 24 C51 42 34 58 0 100 H52' },
  '3': { w: 50, d: 'M2 14 C8 4 16 0 25 0 C39 0 48 9 48 23 C48 37 38 46 22 46 C40 46 50 57 50 72 C50 89 39 100 25 100 C14 100 5 95 0 85' },
  '4': { w: 54, d: 'M40 100 V0 L0 68 H54' },
  '5': { w: 50, d: 'M46 0 H8 L4 44 C10 40 18 38 26 38 C40 38 50 50 50 68 C50 88 38 100 24 100 C13 100 5 95 0 86' },
  '6': { w: 52, d: 'M46 10 C41 3 34 0 27 0 C10 0 2 24 2 56 C2 84 12 100 27 100 C42 100 52 88 52 70 C52 52 41 42 27 42 C15 42 5 50 2 60' },
  '7': { w: 50, d: 'M0 0 H50 L18 100' },
  '8': { w: 50, d: 'M25 46 C12 46 4 37 4 23 C4 9 13 0 25 0 C37 0 46 9 46 23 C46 37 38 46 25 46 C10 46 0 56 0 73 C0 90 11 100 25 100 C39 100 50 90 50 73 C50 56 40 46 25 46 Z' },
  '9': { w: 52, d: 'M50 42 C47 52 37 58 25 58 C10 58 0 47 0 29 C0 12 11 0 25 0 C42 0 50 16 50 44 C50 76 40 100 22 100 C13 100 6 96 2 88' },
};

/** Scales and moves absolute path data (M L H V C Z only), so line widths stay in page units. */
function scalePath(d: string, s: number, dx: number, dy: number) {
  let axis = 0;
  let cmd = '';
  return d.replace(/[A-Za-z]|-?[\d.]+/g, (tok) => {
    if (/[A-Za-z]/.test(tok)) {
      cmd = tok;
      axis = 0;
      return tok;
    }
    const horizontal = cmd === 'H' || (cmd !== 'V' && axis % 2 === 0);
    axis += 1;
    return `${Math.round((+tok * s + (horizontal ? dx : dy)) * 100) / 100}`;
  });
}

/** Small stroke letters for drawings (bubbles, dice, boards), centred on (cx, cy), `h` tall. */
export function glyphs(word: string, cx: number, cy: number, h: number, more = '') {
  const s = h / 100;
  const total = [...word].reduce((a, ch) => a + (GLYPHS[ch]?.w ?? 40) + 14, -14);
  let x = cx - (total * s) / 2;
  let out = '';
  for (const ch of word) {
    const g = GLYPHS[ch];
    if (g) out += `<path d="${scalePath(g.d, s, x, cy - h / 2)}" ${more}/>`;
    x += ((g?.w ?? 40) + 14) * s;
  }
  return out;
}

/** Line drawings in a 100 × 100 box. Solid details use fill="#000"; the rest is outline. */
const PICS: Record<string, string> = {
  tomato: '<path d="M50 26 C74 14 96 32 94 56 C92 80 72 94 50 94 C28 94 8 80 6 56 C4 32 26 14 50 26Z"/><path d="M50 28 L36 18 L48 22 L50 6 L54 22 L66 17 L54 28 L62 38 L50 32 L38 39Z"/>',
  apple: '<path d="M50 32 C60 22 90 22 90 52 C90 76 72 96 60 94 C54 92 46 92 40 94 C28 96 10 76 10 52 C10 22 40 22 50 32Z"/><path d="M50 32 C50 22 48 14 42 8" fill="none"/><path d="M52 20 C58 6 74 4 82 8 C78 20 64 26 52 20Z"/><path d="M22 46 C23 40 27 36 32 35" fill="none"/>',
  mango: '<path d="M34 24 C54 6 86 22 90 50 C94 78 70 96 46 92 C20 88 6 70 12 52 C16 40 26 36 34 24Z"/><path d="M34 24 C32 18 34 12 38 8" fill="none"/><path d="M38 14 C48 2 66 2 76 8 C66 18 50 22 38 14Z"/><path d="M78 48 C78 40 72 34 66 32" fill="none"/>',
  banana: '<path d="M20 14 L30 10 C30 50 50 72 90 74 L92 84 C48 98 12 66 20 14Z"/><path d="M27 30 C30 58 52 78 84 80" fill="none"/>',
  grapes: '<path d="M50 24 C48 14 52 8 58 4" fill="none"/><path d="M54 18 C66 4 84 10 88 20 C76 26 62 26 54 18Z"/><circle cx="32" cy="34" r="9"/><circle cx="50" cy="34" r="9"/><circle cx="68" cy="34" r="9"/><circle cx="41" cy="49" r="9"/><circle cx="59" cy="49" r="9"/><circle cx="50" cy="64" r="9"/><circle cx="41" cy="78" r="9"/><circle cx="59" cy="78" r="9"/><circle cx="50" cy="91" r="9"/>',
  cat: '<path d="M20 46 L18 10 L40 24 C46 22 54 22 60 24 L82 10 L80 46 C88 70 72 92 50 92 C28 92 12 70 20 46Z"/><path d="M25 22 L26 34 L34 27Z"/><path d="M75 22 L74 34 L66 27Z"/><circle cx="36" cy="52" r="4.5" fill="#000"/><circle cx="64" cy="52" r="4.5" fill="#000"/><path d="M45 64 H55 L50 70Z" fill="#000"/><path d="M50 70 C50 78 42 80 38 76 M50 70 C50 78 58 80 62 76" fill="none"/><path d="M6 56 L26 62 M6 72 L26 69 M94 56 L74 62 M94 72 L74 69" fill="none"/>',
  dog: '<path d="M26 30 C34 16 66 16 74 30 C82 46 80 68 72 78 C64 92 36 92 28 78 C20 68 18 46 26 30Z"/><path d="M28 26 C12 20 4 36 8 60 C10 70 20 70 22 60 C22 48 24 38 30 32Z"/><path d="M72 26 C88 20 96 36 92 60 C90 70 80 70 78 60 C78 48 76 38 70 32Z"/><circle cx="39" cy="46" r="4.5" fill="#000"/><circle cx="61" cy="46" r="4.5" fill="#000"/><ellipse cx="50" cy="62" rx="8" ry="6" fill="#000"/><path d="M50 68 V74 M50 74 C44 82 36 80 34 74 M50 74 C56 82 64 80 66 74" fill="none"/><path d="M45 80 C45 92 56 92 56 80" fill="none"/>',
  lion: '<circle cx="85" cy="50" r="11"/><circle cx="81.5" cy="65.2" r="11"/><circle cx="71.8" cy="77.4" r="11"/><circle cx="57.8" cy="84.1" r="11"/><circle cx="42.2" cy="84.1" r="11"/><circle cx="28.2" cy="77.4" r="11"/><circle cx="18.5" cy="65.2" r="11"/><circle cx="15" cy="50" r="11"/><circle cx="18.5" cy="34.8" r="11"/><circle cx="28.2" cy="22.6" r="11"/><circle cx="42.2" cy="15.9" r="11"/><circle cx="57.8" cy="15.9" r="11"/><circle cx="71.8" cy="22.6" r="11"/><circle cx="81.5" cy="34.8" r="11"/><circle cx="28" cy="26" r="8"/><circle cx="72" cy="26" r="8"/><circle cx="50" cy="50" r="30"/><circle cx="39" cy="44" r="4" fill="#000"/><circle cx="61" cy="44" r="4" fill="#000"/><path d="M43 54 H57 L50 62Z" fill="#000"/><path d="M50 62 V66 C46 74 38 72 36 68 M50 66 C54 74 62 72 64 68" fill="none"/><circle cx="33" cy="60" r="1.4" fill="#000"/><circle cx="30" cy="56" r="1.4" fill="#000"/><circle cx="67" cy="60" r="1.4" fill="#000"/><circle cx="70" cy="56" r="1.4" fill="#000"/>',
  elephant: '<path d="M32 28 C50 20 82 22 88 44 C92 56 90 72 88 90 H74 V72 H54 V90 H40 V70 C36 68 32 64 30 60"/><path d="M88 44 C96 48 96 58 93 64" fill="none"/><path d="M34 26 C14 18 4 36 8 54 C10 70 8 80 14 86 C20 92 28 86 26 80 C20 82 18 76 20 66 C30 66 38 58 38 46Z"/><path d="M34 24 C54 16 62 40 50 56 C44 62 36 58 35 50 C34 42 36 34 34 24Z"/><circle cx="21" cy="40" r="3.2" fill="#000"/><path d="M20 60 C24 66 30 66 33 64" fill="none"/>',
  rabbit: '<path d="M38 40 C26 26 24 4 34 4 C44 4 46 24 46 38Z"/><path d="M62 40 C74 26 76 4 66 4 C56 4 54 24 54 38Z"/><path d="M37 30 C33 22 32 14 35 11 M63 30 C67 22 68 14 65 11" fill="none"/><circle cx="50" cy="64" r="30"/><circle cx="39" cy="58" r="4" fill="#000"/><circle cx="61" cy="58" r="4" fill="#000"/><path d="M45 68 H55 L50 73Z" fill="#000"/><path d="M50 73 C50 80 42 80 40 77 M50 73 C50 80 58 80 60 77" fill="none"/><path d="M46 80 V87 H54 V80"/><path d="M50 80 V87" fill="none"/><path d="M12 64 L30 68 M12 76 L30 74 M88 64 L70 68 M88 76 L70 74" fill="none"/>',
  fish: '<path d="M8 50 C20 22 54 18 72 46 L94 26 C90 42 90 58 94 74 L72 54 C54 82 20 78 8 50Z"/><circle cx="26" cy="44" r="4" fill="#000"/><path d="M38 32 C46 42 46 58 38 68" fill="none"/><path d="M50 40 C54 44 54 48 50 50 M50 52 C54 56 54 60 50 62 M60 46 C63 49 63 53 60 56" fill="none"/><path d="M34 27 C42 10 54 14 58 30"/><path d="M10 54 C14 56 17 56 19 54" fill="none"/>',
  bird: '<path d="M18 44 C18 26 40 18 52 32 C60 42 74 44 92 36 C90 66 70 82 46 80 C26 78 18 62 18 44Z"/><path d="M19 42 L4 48 L20 53Z"/><circle cx="32" cy="40" r="3.6" fill="#000"/><path d="M44 52 C56 48 70 52 78 50 C74 66 56 72 46 64Z"/><path d="M42 80 V94 M36 94 H47 M54 80 V94 M48 94 H60" fill="none"/>',
  owl: '<path d="M20 22 C16 12 18 6 20 6 C30 14 40 14 50 14 C60 14 70 14 80 6 C82 6 84 12 80 22 C90 44 88 94 50 94 C12 94 10 44 20 22Z"/><circle cx="35" cy="36" r="14"/><circle cx="65" cy="36" r="14"/><circle cx="36" cy="37" r="6" fill="#000"/><circle cx="64" cy="37" r="6" fill="#000"/><path d="M45 46 H55 L50 56Z" fill="#000"/><path d="M18 54 C22 70 24 80 32 88 M82 54 C78 70 76 80 68 88" fill="none"/><path d="M40 64 L44 69 L48 64 M52 64 L56 69 L60 64 M46 74 L50 79 L54 74 M36 74 L40 79 L44 74 M56 74 L60 79 L64 74" fill="none"/>',
  butterfly: '<path d="M49 42 C36 8 4 8 6 34 C8 52 30 56 48 52Z"/><path d="M51 42 C64 8 96 8 94 34 C92 52 70 56 52 52Z"/><path d="M48 54 C26 54 12 66 20 82 C30 96 46 78 49 60Z"/><path d="M52 54 C74 54 88 66 80 82 C70 96 54 78 51 60Z"/><circle cx="24" cy="32" r="8"/><circle cx="76" cy="32" r="8"/><circle cx="31" cy="72" r="5"/><circle cx="69" cy="72" r="5"/><ellipse cx="50" cy="56" rx="4" ry="24"/><path d="M49 32 C46 20 40 14 34 14 M51 32 C54 20 60 14 66 14" fill="none"/><circle cx="34" cy="14" r="2" fill="#000"/><circle cx="66" cy="14" r="2" fill="#000"/>',
  turtle: '<path d="M78 56 C90 42 100 56 92 66 C88 70 82 70 76 68Z"/><circle cx="89" cy="58" r="2.4" fill="#000"/><path d="M24 70 C20 82 26 88 34 84 L36 72Z M62 72 L66 84 C74 88 80 82 76 70Z"/><path d="M18 68 L6 74 L20 74Z"/><path d="M16 70 C14 36 36 24 50 24 C64 24 82 36 82 70Z"/><path d="M50 36 L62 45 L58 59 H42 L38 45Z"/><path d="M50 36 V24 M62 45 L74 38 M58 59 L63 70 M42 59 L37 70 M38 45 L26 38" fill="none"/>',
  snail: '<path d="M8 88 C2 88 4 80 10 78 C16 70 16 56 18 46 C20 38 32 40 32 50 C32 62 32 70 40 74 L88 78 C96 82 96 88 90 88Z"/><circle cx="62" cy="54" r="28"/><path d="M62 54 C66 50 70 56 64 60 C56 64 48 56 52 48 C58 38 76 42 76 56 C76 68 64 74 54 70" fill="none"/><path d="M21 42 L14 26 M28 41 L32 26" fill="none"/><circle cx="14" cy="24" r="2.8" fill="#000"/><circle cx="32" cy="24" r="2.8" fill="#000"/><path d="M17 54 C20 57 23 57 25 55" fill="none"/>',
  bee: '<ellipse cx="42" cy="26" rx="11" ry="19" transform="rotate(-20 42 26)"/><ellipse cx="64" cy="26" rx="11" ry="19" transform="rotate(20 64 26)"/><path d="M20 60 C20 40 38 36 54 36 C76 36 90 48 90 60 C90 72 76 84 54 84 C38 84 20 80 20 60Z"/><path d="M42 37 C38 50 38 70 42 83 H52 C48 70 48 50 52 36Z" fill="#000"/><path d="M64 37 C60 50 60 70 64 83 H74 C70 70 70 50 74 41Z" fill="#000"/><path d="M90 60 L98 60" fill="none"/><circle cx="29" cy="54" r="3" fill="#000"/><path d="M24 66 C27 70 31 70 33 68" fill="none"/><path d="M28 42 C24 34 20 30 14 30 M34 39 C32 30 30 26 26 22" fill="none"/>',
  duck: '<path d="M34 50 C22 48 20 24 38 18 C54 14 64 28 58 42 C56 50 66 50 76 48 C86 46 92 40 96 36 C98 64 84 86 54 86 C26 86 20 66 34 50Z"/><path d="M24 30 C14 30 6 34 4 38 C10 42 18 42 25 40Z"/><circle cx="38" cy="31" r="3.4" fill="#000"/><path d="M46 60 C56 54 72 58 80 56 C76 72 58 78 48 70Z"/>',
  cow: '<path d="M24 30 C8 24 2 34 6 42 C12 48 20 46 26 42Z M76 30 C92 24 98 34 94 42 C88 48 80 46 74 42Z"/><path d="M30 24 C22 20 22 10 26 4 C30 12 36 16 42 18 M70 24 C78 20 78 10 74 4 C70 12 64 16 58 18"/><path d="M26 28 C34 14 66 14 74 28 C78 44 74 58 72 66 C72 84 62 94 50 94 C38 94 28 84 28 66 C26 58 22 44 26 28Z"/><path d="M58 18 C70 20 76 32 73 46 C64 48 56 38 58 18Z" fill="#000"/><circle cx="38" cy="44" r="4" fill="#000"/><circle cx="64" cy="44" r="8"/><circle cx="64" cy="44" r="3.6" fill="#000"/><path d="M29 66 C38 58 62 58 71 66" fill="none"/><ellipse cx="42" cy="74" rx="3" ry="4.4" fill="#000"/><ellipse cx="58" cy="74" rx="3" ry="4.4" fill="#000"/><path d="M42 85 C47 89 53 89 58 85" fill="none"/>',
  mouse: '<circle cx="24" cy="26" r="18"/><circle cx="76" cy="26" r="18"/><circle cx="24" cy="26" r="10"/><circle cx="76" cy="26" r="10"/><path d="M50 20 C76 20 84 48 76 66 C70 80 60 90 50 90 C40 90 30 80 24 66 C16 48 24 20 50 20Z"/><circle cx="38" cy="50" r="4" fill="#000"/><circle cx="62" cy="50" r="4" fill="#000"/><circle cx="50" cy="70" r="5" fill="#000"/><path d="M50 75 V80 M50 80 C46 84 42 83 41 80 M50 80 C54 84 58 83 59 80" fill="none"/><path d="M8 62 L30 68 M8 78 L31 74 M92 62 L70 68 M92 78 L69 74" fill="none"/>',
  monkey: '<circle cx="15" cy="46" r="12"/><circle cx="85" cy="46" r="12"/><circle cx="50" cy="46" r="37"/><path d="M50 30 C40 16 20 30 26 48 C14 64 30 82 50 82 C70 82 86 64 74 48 C80 30 60 16 50 30Z"/><circle cx="38" cy="44" r="4.5" fill="#000"/><circle cx="62" cy="44" r="4.5" fill="#000"/><circle cx="47" cy="58" r="1.8" fill="#000"/><circle cx="53" cy="58" r="1.8" fill="#000"/><path d="M34 66 C42 76 58 76 66 66" fill="none"/><path d="M42 9 C46 2 50 2 50 9 C54 1 60 3 58 10"/>',
  frog: '<circle cx="28" cy="26" r="15"/><circle cx="72" cy="26" r="15"/><circle cx="28" cy="26" r="7" fill="#000"/><circle cx="72" cy="26" r="7" fill="#000"/><path d="M16 34 C28 24 72 24 84 34 C98 54 92 86 50 88 C8 86 2 54 16 34Z"/><circle cx="28" cy="26" r="15"/><circle cx="72" cy="26" r="15"/><circle cx="28" cy="26" r="7" fill="#000"/><circle cx="72" cy="26" r="7" fill="#000"/><path d="M18 58 C32 76 68 76 82 58" fill="none"/><circle cx="46" cy="46" r="1.8" fill="#000"/><circle cx="54" cy="46" r="1.8" fill="#000"/>',
  chick: '<circle cx="50" cy="58" r="34"/><path d="M44 26 C42 16 46 12 50 8 C52 12 56 16 56 26" fill="none"/><circle cx="38" cy="50" r="4" fill="#000"/><circle cx="62" cy="50" r="4" fill="#000"/><path d="M43 58 H57 L50 68Z"/><path d="M17 54 C6 60 8 72 20 70 M83 54 C94 60 92 72 80 70" fill="none"/><path d="M42 91 V96 M36 96 H46 M58 91 V96 M54 96 H64" fill="none"/>',
  sun: '<path d="M80.4 43.8L97.0 50.0L80.4 56.2Z"/><path d="M79.4 59.9L90.7 73.5L73.2 70.5Z"/><path d="M70.5 73.2L73.5 90.7L59.9 79.4Z"/><path d="M56.2 80.4L50.0 97.0L43.8 80.4Z"/><path d="M40.1 79.4L26.5 90.7L29.5 73.2Z"/><path d="M26.8 70.5L9.3 73.5L20.6 59.9Z"/><path d="M19.6 56.2L3.0 50.0L19.6 43.8Z"/><path d="M20.6 40.1L9.3 26.5L26.8 29.5Z"/><path d="M29.5 26.8L26.5 9.3L40.1 20.6Z"/><path d="M43.8 19.6L50.0 3.0L56.2 19.6Z"/><path d="M59.9 20.6L73.5 9.3L70.5 26.8Z"/><path d="M73.2 29.5L90.7 26.5L79.4 40.1Z"/><circle cx="50" cy="50" r="27"/><circle cx="41" cy="46" r="3" fill="#000"/><circle cx="59" cy="46" r="3" fill="#000"/><path d="M38 56 C44 66 56 66 62 56" fill="none"/>',
  cloud: '<path d="M24 78 C4 78 2 52 20 50 C18 30 42 24 50 38 C60 20 86 30 80 50 C98 52 96 78 78 78Z"/>',
  star: '<path d="M50 6 L63 37 L96 40 L71 62 L79 94 L50 77 L21 94 L29 62 L4 40 L37 37Z"/>',
  moon: '<path d="M62 6 C34 6 12 26 12 52 C12 78 34 96 60 94 C74 93 84 86 90 78 C60 80 44 62 44 42 C44 26 52 14 62 6Z"/><path d="M78 20 L81 28 L89 29 L83 35 L85 43 L78 39 L71 43 L73 35 L67 29 L75 28Z"/>',
  tree: '<path d="M42 62 V94 H58 V62"/><path d="M50 6 C68 4 76 18 74 28 C90 30 94 52 80 60 C74 72 58 70 50 66 C42 70 26 72 20 60 C6 52 10 30 26 28 C24 18 32 4 50 6Z"/><circle cx="36" cy="40" r="4"/><circle cx="60" cy="30" r="4"/><circle cx="64" cy="52" r="4"/>',
  flower: '<path d="M50 66 V98" fill="none"/><path d="M50 88 C60 72 74 74 80 78 C74 90 60 92 50 88Z"/><ellipse cx="50" cy="18" rx="11" ry="16" transform="rotate(0 50 40)"/><ellipse cx="50" cy="18" rx="11" ry="16" transform="rotate(45 50 40)"/><ellipse cx="50" cy="18" rx="11" ry="16" transform="rotate(90 50 40)"/><ellipse cx="50" cy="18" rx="11" ry="16" transform="rotate(135 50 40)"/><ellipse cx="50" cy="18" rx="11" ry="16" transform="rotate(180 50 40)"/><ellipse cx="50" cy="18" rx="11" ry="16" transform="rotate(225 50 40)"/><ellipse cx="50" cy="18" rx="11" ry="16" transform="rotate(270 50 40)"/><ellipse cx="50" cy="18" rx="11" ry="16" transform="rotate(315 50 40)"/><circle cx="50" cy="40" r="12"/>',
  house: '<path d="M14 46 V94 H86 V46"/><path d="M4 50 L50 10 L96 50Z"/><path d="M68 18 V8 H78 V34"/><path d="M42 94 V68 H58 V94"/><circle cx="54" cy="82" r="1.6" fill="#000"/><rect x="22" y="58" width="13" height="13"/><rect x="65" y="58" width="13" height="13"/><path d="M28.5 58 V71 M22 64.5 H35 M71.5 58 V71 M65 64.5 H78" fill="none"/>',
  car: '<path d="M6 68 C6 54 14 50 24 48 L36 28 H66 L80 48 C92 50 96 56 94 70 H6Z"/><path d="M32 48 L41 34 H50 V48Z M55 34 H63 L72 48 H55Z"/><circle cx="28" cy="72" r="12"/><circle cx="72" cy="72" r="12"/><circle cx="28" cy="72" r="4.5"/><circle cx="72" cy="72" r="4.5"/><path d="M54 56 H60" fill="none"/>',
  bus: '<rect x="6" y="22" width="88" height="54" rx="8"/><rect x="14" y="32" width="15" height="16"/><rect x="34" y="32" width="15" height="16"/><rect x="54" y="32" width="15" height="16"/><rect x="75" y="32" width="12" height="36"/><path d="M6 56 H75" fill="none"/><circle cx="26" cy="77" r="10"/><circle cx="68" cy="77" r="10"/><circle cx="26" cy="77" r="3.6"/><circle cx="68" cy="77" r="3.6"/>',
  boat: '<path d="M8 68 H92 L78 90 H22Z"/><path d="M48 62 V6" fill="none"/><path d="M52 8 C74 20 84 40 84 60 H52Z"/><path d="M44 20 L16 60 H44Z"/><path d="M2 96 C10 91 16 99 24 95 C32 91 38 99 46 95 C54 91 60 99 68 95 C76 91 84 99 96 95" fill="none"/>',
  rocket: '<path d="M34 56 L16 76 L20 88 L36 76Z M66 56 L84 76 L80 88 L64 76Z"/><path d="M50 4 C68 20 72 48 64 80 H36 C28 48 32 20 50 4Z"/><circle cx="50" cy="38" r="9"/><path d="M37 24 H63" fill="none"/><path d="M42 80 C42 90 48 92 50 98 C52 92 58 90 58 80Z"/>',
  kite: '<path d="M52 4 L84 38 L44 72 L20 26Z"/><path d="M52 4 L44 72 M20 26 L84 38" fill="none"/><path d="M44 72 C36 80 52 84 44 90 C40 94 34 94 30 98" fill="none"/><path d="M46 76 L54 74 L50 82Z M42 90 L34 86 L36 94Z"/>',
  balloon: '<path d="M50 4 C72 4 82 22 80 38 C78 54 62 68 50 70 C38 68 22 54 20 38 C18 22 28 4 50 4Z"/><path d="M45 76 L50 69 L55 76Z"/><path d="M50 76 C42 84 58 88 50 98" fill="none"/><path d="M30 32 C31 22 37 16 44 15" fill="none"/>',
  cake: '<rect x="12" y="56" width="76" height="32" rx="3"/><rect x="24" y="34" width="52" height="22" rx="3"/><path d="M12 64 C18 74 24 74 31 64 C37 74 44 74 50 64 C56 74 63 74 69 64 C76 74 82 74 88 64" fill="none"/><path d="M24 41 C29 49 35 49 41 41 C47 49 53 49 59 41 C65 49 71 49 76 41" fill="none"/><rect x="33" y="18" width="5" height="16"/><rect x="48" y="18" width="5" height="16"/><rect x="63" y="18" width="5" height="16"/><path d="M35.5 4 C39.5 10 38.5 15 35.5 15 C32.5 15 31.5 10 35.5 4Z"/><path d="M50.5 4 C54.5 10 53.5 15 50.5 15 C47.5 15 46.5 10 50.5 4Z"/><path d="M65.5 4 C69.5 10 68.5 15 65.5 15 C62.5 15 61.5 10 65.5 4Z"/><path d="M4 92 H96" fill="none"/>',
  gift: '<rect x="12" y="44" width="76" height="48"/><rect x="6" y="30" width="88" height="15"/><rect x="43" y="30" width="14" height="62"/><path d="M50 30 C40 6 18 6 22 20 C24 28 40 30 50 30Z M50 30 C60 6 82 6 78 20 C76 28 60 30 50 30Z"/>',
  icecream: '<path d="M28 48 L50 96 L72 48Z"/><path d="M36 64 L62 50 M42 78 L68 56 M64 64 L38 50 M58 78 L32 56" fill="none"/><path d="M22 46 C10 38 18 22 30 24 C32 6 66 4 70 24 C84 22 90 38 78 46 C74 54 66 46 62 50 C58 56 50 46 46 50 C40 56 34 46 30 50 C26 52 24 50 22 46Z"/><circle cx="50" cy="8" r="5"/>',
  umbrella: '<path d="M50 44 V84 C50 96 34 96 34 84" fill="none"/><path d="M6 48 C8 20 30 8 50 8 C70 8 92 20 94 48 C86 40 74 40 66 48 C60 40 42 40 35 48 C27 40 14 40 6 48Z"/><path d="M50 8 C38 18 34 32 35 48 M50 8 C62 18 66 32 66 48 M50 8 V3" fill="none"/>',
  ball: '<circle cx="50" cy="50" r="43"/><path d="M50 7 C34 26 34 74 50 93 M50 7 C78 24 78 76 50 93 M50 7 C22 24 14 60 24 84 M7 50 C30 60 70 60 93 50" fill="none"/>',
  cup: '<path d="M16 32 H74 L68 88 H22Z"/><path d="M73 42 C94 38 96 70 70 70 M72 50 C84 48 84 62 71 62" fill="none"/><path d="M32 24 C28 18 38 14 34 6 M46 24 C42 18 52 14 48 6 M60 24 C56 18 66 14 62 6" fill="none"/>',
  book: '<path d="M50 24 C38 14 18 14 6 18 V82 C18 78 38 78 50 88 C62 78 82 78 94 82 V18 C82 14 62 14 50 24Z"/><path d="M50 24 V88" fill="none"/><path d="M15 32 C25 30 34 32 41 36 M15 46 C25 44 34 46 41 50 M15 60 C25 58 34 60 41 64 M85 32 C75 30 66 32 59 36 M85 46 C75 44 66 46 59 50 M85 60 C75 58 66 60 59 64" fill="none"/>',
  pencil: '<path d="M14 72 L68 18 L84 34 L30 88 L8 94Z"/><path d="M14 72 L30 88 M60 26 L76 42 M66 20 L82 36 M22 80 L72 30" fill="none"/><path d="M68 18 C74 10 92 26 84 34Z"/><path d="M8 94 L16 92 L10 86Z" fill="#000"/>',
  bell: '<path d="M50 12 C72 12 78 30 78 48 C78 64 84 72 90 78 H10 C16 72 22 64 22 48 C22 30 28 12 50 12Z"/><circle cx="50" cy="86" r="7"/><circle cx="50" cy="9" r="5"/><path d="M22 62 H78" fill="none"/><path d="M33 42 C33 32 38 26 44 24" fill="none"/>',
  hat: '<path d="M50 10 L82 84 H18Z"/><path d="M14 84 C26 76 74 76 86 84 C74 96 26 96 14 84Z"/><circle cx="50" cy="10" r="7"/><circle cx="48" cy="36" r="5"/><circle cx="40" cy="58" r="5"/><circle cx="60" cy="58" r="5"/><circle cx="52" cy="72" r="4"/>',
  diya: '<path d="M8 56 C20 62 80 62 92 50 C92 76 72 88 50 88 C28 88 10 78 8 56Z"/><ellipse cx="50" cy="55" rx="41" ry="7"/><path d="M50 8 C64 24 62 44 50 48 C38 44 36 24 50 8Z"/><path d="M50 26 C55 34 54 41 50 43 C46 41 45 34 50 26Z" fill="#000"/><path d="M22 72 C26 78 30 72 34 78 C38 72 42 78 46 74 C50 80 54 74 58 78 C62 72 66 78 70 74 C74 76 76 70 80 70" fill="none"/><path d="M34 88 L30 95 H70 L66 88Z"/>',
  leaf: '<path d="M8 92 C4 40 38 6 94 6 C96 60 62 98 8 92Z"/><path d="M8 92 L76 24 M28 72 L30 44 M28 72 L56 72 M46 54 L48 28 M46 54 L74 52" fill="none"/>',
  key: '<circle cx="28" cy="30" r="20"/><circle cx="28" cy="30" r="9"/><path d="M41 45 L88 90 L94 84 L88 78 L84 82 L78 76 L82 72 L76 66 L70 70 L46 41Z"/>',
  toothbrush: '<path d="M6 78 L62 34 L68 42 L12 86 C6 88 2 82 6 78Z"/><path d="M62 34 L80 20 C86 16 92 24 86 28 L68 42Z"/><path d="M62 32 L56 24 M67 28 L61 20 M72 24 L66 16 M77 20 L71 12" fill="none"/><circle cx="22" cy="30" r="6"/><circle cx="36" cy="18" r="4"/><circle cx="42" cy="32" r="3"/>',
  bed: '<path d="M8 20 V88 M92 46 V88" fill="none"/><rect x="8" y="56" width="84" height="18"/><path d="M34 56 C34 40 60 40 92 44 V56Z"/><path d="M12 56 C10 44 16 42 28 42 C34 44 34 52 32 56Z"/><path d="M60 42 V56 M76 43 V56" fill="none"/>',
  tap: '<path d="M8 24 H50 C66 24 70 36 70 50 H54 C54 44 52 42 46 42 H8Z"/><path d="M30 24 V14 M20 14 H40" fill="none"/><path d="M8 18 V48" fill="none"/><path d="M62 56 C68 66 70 72 62 74 C54 72 56 66 62 56Z"/><path d="M44 96 C32 92 32 82 44 80 H80 C92 82 92 92 80 96Z"/>',
  plate: '<circle cx="50" cy="50" r="32"/><circle cx="50" cy="50" r="21"/><path d="M8 14 V34 C8 42 16 42 16 34 V14 M12 14 V90 M88 90 V14 C80 24 80 44 84 52 H88" fill="none"/>',
  bag: '<path d="M34 22 C34 4 66 4 66 22" fill="none"/><path d="M20 38 C20 24 28 20 50 20 C72 20 80 24 80 38 V90 H20Z"/><rect x="30" y="56" width="40" height="26" rx="4"/><path d="M20 42 C34 50 66 50 80 42 M44 46 V54 H56 V46 M30 64 H70" fill="none"/><path d="M20 58 C10 58 10 84 20 84 M80 58 C90 58 90 84 80 84"/>',
  shirt: '<path d="M34 10 C40 20 60 20 66 10 L94 28 L82 48 L74 42 V92 H26 V42 L18 48 L6 28Z"/><path d="M34 10 L44 30 L50 20 L56 30 L66 10" fill="none"/><path d="M50 20 V92" fill="none"/><circle cx="50" cy="40" r="2" fill="#000"/><circle cx="50" cy="56" r="2" fill="#000"/><circle cx="50" cy="72" r="2" fill="#000"/>',
  egg: '<path d="M50 8 C72 8 86 42 84 62 C82 82 68 92 50 92 C32 92 18 82 16 62 C14 42 28 8 50 8Z"/><path d="M18 50 L28 42 L39 52 L50 42 L61 52 L72 42 L82 50 M18 68 C26 62 32 74 40 68 C46 62 54 74 60 68 C68 62 74 74 82 68" fill="none"/>',
  train: '<rect x="52" y="14" width="38" height="58"/><rect x="48" y="8" width="46" height="8"/><rect x="60" y="24" width="22" height="20"/><rect x="10" y="40" width="42" height="32" rx="4"/><path d="M18 40 V26 H14 V18 H32 V26 H28 V40"/><circle cx="24" cy="76" r="12"/><circle cx="50" cy="80" r="8"/><circle cx="76" cy="76" r="12"/><circle cx="24" cy="76" r="3"/><circle cx="76" cy="76" r="3"/><path d="M2 72 H10 L2 86Z"/><path d="M0 90 H100" fill="none"/>',
  plane: '<path d="M6 46 C20 38 60 38 80 42 L92 22 H98 L94 50 C90 60 30 62 14 58 C6 56 2 50 6 46Z"/><path d="M40 50 L62 82 H72 L62 50Z"/><path d="M44 40 L58 20 H66 L60 40Z"/><circle cx="24" cy="48" r="2.6"/><circle cx="34" cy="47" r="2.6"/><circle cx="44" cy="46.5" r="2.6"/><circle cx="54" cy="46.5" r="2.6"/><circle cx="64" cy="46.5" r="2.6"/>',
  candle: '<path d="M36 40 H64 V90 H36Z"/><path d="M50 40 V34" fill="none"/><path d="M50 6 C60 20 58 32 50 34 C42 32 40 20 50 6Z"/><path d="M36 48 C42 56 44 46 50 52 C56 60 58 46 64 50" fill="none"/><path d="M22 90 H78 L72 98 H28Z"/>',
  jug: '<path d="M28 14 H66 L78 8 L72 28 C84 44 84 84 70 92 H30 C16 84 16 44 28 28Z"/><path d="M26 32 C4 34 4 76 24 76 M25 42 C14 44 14 66 22 66" fill="none"/><path d="M20 56 C34 50 62 62 80 54" fill="none"/>',
  drum: '<ellipse cx="50" cy="28" rx="40" ry="14"/><path d="M10 28 V72 C10 92 90 92 90 72 V28" fill="none"/><path d="M10 30 L24 80 L38 42 L50 87 L62 42 L76 80 L90 30" fill="none"/><path d="M14 6 L46 26 M86 6 L56 26" fill="none"/><circle cx="47" cy="27" r="3"/><circle cx="55" cy="27" r="3"/>',
  ant: '<circle cx="20" cy="46" r="13"/><ellipse cx="46" cy="50" rx="14" ry="11"/><ellipse cx="78" cy="48" rx="19" ry="16"/><circle cx="15" cy="42" r="2.6" fill="#000"/><path d="M14 34 L6 20 M24 33 L26 18 M38 59 L30 78 L24 78 M47 61 L46 80 L40 80 M55 58 L64 78 L70 78" fill="none"/>',
  zebra: '<path d="M28 16 L30 4 L40 14 C52 12 62 18 66 30 L74 62 C78 78 68 94 54 94 C42 94 36 84 36 74 C30 58 24 36 28 16Z"/><path d="M44 14 L56 6 L54 17Z"/><path d="M58 18 C72 18 82 40 88 64 L74 62 L66 30Z"/><path d="M62 20 L70 30 M70 26 L78 42 M74 40 L84 54" fill="none"/><circle cx="42" cy="40" r="3.6" fill="#000"/><path d="M38 76 C48 68 64 66 75 70" fill="none"/><circle cx="50" cy="80" r="2.4" fill="#000"/><circle cx="62" cy="78" r="2.4" fill="#000"/><path d="M30 26 L40 28 M31 40 L37 46 M33 52 L42 54 M36 64 L46 62 M68 42 L58 44 M71 54 L60 54 M46 16 L48 26" fill="none"/>',
  vase: '<path d="M34 40 H66 C62 50 78 60 74 76 C72 88 64 94 50 94 C36 94 28 88 26 76 C22 60 38 50 34 40Z"/><path d="M26 70 C40 62 60 78 75 68" fill="none"/><path d="M50 40 V26 M42 40 C40 30 34 26 30 24 M58 40 C60 30 66 26 70 24" fill="none"/><circle cx="50" cy="16" r="9"/><circle cx="26" cy="20" r="8"/><circle cx="74" cy="20" r="8"/><circle cx="50" cy="16" r="3"/><circle cx="26" cy="20" r="3"/><circle cx="74" cy="20" r="3"/>',
  nest: '<path d="M8 52 H92 C90 78 72 90 50 90 C28 90 10 78 8 52Z"/><ellipse cx="34" cy="44" rx="10" ry="13"/><ellipse cx="50" cy="40" rx="10" ry="14"/><ellipse cx="66" cy="44" rx="10" ry="13"/><path d="M8 52 H92 C90 78 72 90 50 90 C28 90 10 78 8 52Z"/><path d="M14 60 L34 72 M30 56 L54 74 M52 57 L76 70 M70 56 L84 64 M24 80 L44 64 M44 84 L68 62 M64 84 L82 68" fill="none"/>',
  queen: '<path d="M26 40 C18 60 22 80 28 88 H72 C78 80 82 60 74 40Z"/><path d="M50 26 C68 26 72 40 70 54 C68 70 60 78 50 78 C40 78 32 70 30 54 C28 40 32 26 50 26Z"/><path d="M26 32 L22 8 L37 20 L50 4 L63 20 L78 8 L74 32 C60 26 40 26 26 32Z"/><circle cx="41" cy="50" r="3" fill="#000"/><circle cx="59" cy="50" r="3" fill="#000"/><path d="M42 62 C46 67 54 67 58 62" fill="none"/><circle cx="50" cy="20" r="2.6"/><path d="M40 78 C34 84 26 88 24 96 H76 C74 88 66 84 60 78"/>',
  melon: '<path d="M6 34 C10 92 90 92 94 34Z"/><path d="M15 34 C20 78 80 78 85 34Z"/><circle cx="34" cy="46" r="2.4" fill="#000"/><circle cx="50" cy="44" r="2.4" fill="#000"/><circle cx="66" cy="46" r="2.4" fill="#000"/><circle cx="40" cy="58" r="2.4" fill="#000"/><circle cx="58" cy="59" r="2.4" fill="#000"/>',
  xylophone: '<path d="M8 24 L92 38 V62 L8 78Z"/><path d="M22 18 V84 M36 21 V81 M50 24 V77 M64 27 V74 M78 30 V71" stroke-width="7"/><path d="M60 92 L90 76" fill="none"/><circle cx="58" cy="93" r="4"/>',
  yoyo: '<circle cx="54" cy="62" r="32"/><circle cx="54" cy="62" r="20"/><path d="M54 52 L57 59 L64 60 L59 65 L60 72 L54 68 L48 72 L49 65 L44 60 L51 59Z"/><path d="M54 30 C54 12 26 22 28 6" fill="none"/><circle cx="28" cy="6" r="4"/>',
  carrot: '<path d="M50 34 C44 14 30 12 26 16 C30 22 38 28 46 36 M50 34 C48 12 54 4 58 4 C62 14 58 26 54 36 M52 36 C60 18 74 14 78 20 C74 28 64 32 56 38"/><path d="M34 38 C42 30 62 30 68 38 C70 58 58 84 48 97 C38 84 30 58 34 38Z"/><path d="M35 50 L46 52 M67 48 L57 50 M39 68 L48 70 M60 66 L53 68" fill="none"/>',
  octopus: '<path d="M30 56 C20 24 34 8 50 8 C66 8 80 24 70 56 C76 70 92 66 92 78 C92 88 80 86 82 80 C76 82 66 78 62 70 C62 84 72 86 68 94 C62 98 56 90 54 76 C53 74 47 74 46 76 C44 90 38 98 32 94 C28 86 38 84 38 70 C34 78 24 82 18 80 C20 86 8 88 8 78 C8 66 24 70 30 56Z"/><circle cx="41" cy="38" r="4" fill="#000"/><circle cx="59" cy="38" r="4" fill="#000"/><path d="M42 50 C46 56 54 56 58 50" fill="none"/><circle cx="40" cy="20" r="3"/><circle cx="60" cy="18" r="2.4"/>',
  crab: '<path d="M22 60 C22 40 78 40 78 60 C78 80 22 80 22 60Z"/><path d="M26 50 C14 46 10 36 14 28 M74 50 C86 46 90 36 86 28" fill="none"/><path d="M14 30 C2 26 4 10 14 8 L14 18 L22 12 C26 22 22 30 14 30Z M86 30 C98 26 96 10 86 8 L86 18 L78 12 C74 22 78 30 86 30Z"/><path d="M26 70 L12 78 M30 74 L18 88 M74 70 L88 78 M70 74 L82 88 M42 46 V36 M58 46 V36" fill="none"/><circle cx="42" cy="33" r="4.5"/><circle cx="58" cy="33" r="4.5"/><circle cx="42" cy="33" r="1.6" fill="#000"/><circle cx="58" cy="33" r="1.6" fill="#000"/><path d="M40 62 C46 68 54 68 60 62" fill="none"/>',
  starfish: '<path d="M50 6 C56 20 58 32 62 36 C72 38 86 36 96 40 C86 50 76 56 72 62 C74 72 80 86 78 94 C66 90 58 80 50 78 C42 80 34 90 22 94 C20 86 26 72 28 62 C24 56 14 50 4 40 C14 36 28 38 38 36 C42 32 44 20 50 6Z"/><circle cx="43" cy="48" r="3" fill="#000"/><circle cx="57" cy="48" r="3" fill="#000"/><path d="M42 58 C46 64 54 64 58 58" fill="none"/><circle cx="50" cy="24" r="2.4"/><circle cx="76" cy="44" r="2.4"/><circle cx="24" cy="44" r="2.4"/><circle cx="32" cy="80" r="2.4"/><circle cx="68" cy="80" r="2.4"/>',
  bone: '<path d="M22 36 C10 26 2 40 10 48 C0 56 12 72 24 62 L76 62 C88 72 100 56 90 48 C98 40 90 26 78 36Z"/>',
  pot: '<path d="M30 20 H70 C72 26 68 30 66 32 C86 40 90 62 80 80 C74 92 26 92 20 80 C10 62 14 40 34 32 C32 30 28 26 30 20Z"/><path d="M15 58 C30 66 70 66 85 58 M17 68 C32 76 68 76 83 68" fill="none"/><path d="M26 62 L32 72 L38 65 L44 74 L50 66 L56 74 L62 65 L68 72 L74 62" fill="none"/>',
  cheese: '<path d="M8 48 L70 18 L92 40 V80 H8Z"/><path d="M8 48 L92 40" fill="none"/><circle cx="30" cy="62" r="7"/><circle cx="54" cy="70" r="5"/><circle cx="72" cy="56" r="8"/><circle cx="60" cy="32" r="4"/>',
  web: '<path d="M50 4 V96 M4 50 H96 M17 17 L83 83 M83 17 L17 83" fill="none"/><path d="M50 14 C44 26 36 30 25 25 C30 36 26 44 14 50 C26 56 30 64 25 75 C36 70 44 74 50 86 C56 74 64 70 75 75 C70 64 74 56 86 50 C74 44 70 36 75 25 C64 30 56 26 50 14Z M50 30 C47 36 42 38 36 36 C38 42 36 47 30 50 C36 53 38 58 36 64 C42 62 47 64 50 70 C53 64 58 62 64 64 C62 58 64 53 70 50 C64 47 62 42 64 36 C58 38 53 36 50 30Z" fill="none"/>',
  spider: '<path d="M34 46 C20 30 14 34 8 46 M34 52 C18 46 10 52 6 64 M36 60 C24 60 16 68 14 82 M66 46 C80 30 86 34 92 46 M66 52 C82 46 90 52 94 64 M64 60 C76 60 84 68 86 82 M50 4 V30" fill="none"/><circle cx="50" cy="58" r="20"/><circle cx="50" cy="38" r="13"/><circle cx="45" cy="36" r="3" fill="#000"/><circle cx="55" cy="36" r="3" fill="#000"/><path d="M45 44 C48 47 52 47 55 44" fill="none"/>',
  kennel: '<path d="M14 44 V90 H86 V44"/><path d="M4 48 L50 10 L96 48 L90 54 L50 22 L10 54Z"/><path d="M34 90 V66 C34 46 66 46 66 66 V90Z"/><path d="M40 38 H60 V45 H40Z"/>',
  hive: '<path d="M50 8 C66 8 72 18 70 24 C82 28 84 40 78 44 C90 50 90 64 82 68 C88 76 84 88 74 90 H26 C16 88 12 76 18 68 C10 64 10 50 22 44 C16 40 18 28 30 24 C28 18 34 8 50 8Z"/><path d="M30 24 H70 M22 44 H78 M18 68 H82" fill="none"/><path d="M42 68 C42 54 58 54 58 68Z" fill="#000"/>',
  pond: '<path d="M4 62 C4 46 30 42 50 42 C76 42 96 48 96 62 C96 78 74 84 48 84 C22 84 4 78 4 62Z"/><path d="M18 60 C24 56 30 62 36 58 M56 70 C62 66 68 72 74 68" fill="none"/><ellipse cx="66" cy="56" rx="12" ry="5"/><path d="M66 56 L76 53" fill="none"/><path d="M20 50 V22 M28 48 V28" fill="none"/><ellipse cx="20" cy="20" rx="3" ry="9" fill="#000"/><ellipse cx="28" cy="26" rx="3" ry="8" fill="#000"/>',
};

const PIC_NAMES: Record<string, string> = { icecream: 'Ice cream', yoyo: 'Yo-yo', melon: 'Watermelon' };

/** One of the drawings, `size` mm square with an `sw` mm outline. */
export function pic(name: string, x: number, y: number, size: number, sw = 0.6) {
  const w = Math.round(((sw * 100) / size) * 100) / 100;
  return art(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="#fff" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${PICS[name]}</g></svg>`,
    x,
    y,
    size,
    size,
    { name: PIC_NAMES[name] ?? name[0].toUpperCase() + name.slice(1) }
  );
}

/* ---------------- small helpers ---------------- */

type TO = Partial<TextEl>;
const r2 = (n: number) => Math.round(n * 100) / 100;
const B: TO = { bold: true };
const C: TO = { align: 'center' };
const BC: TO = { bold: true, align: 'center' };
const FUN: TO = { bold: true, font: 'casual' };
const FUNC: TO = { bold: true, font: 'casual', align: 'center' };

/** Text centred on the height `cy` (explicit line breaks only). */
function tc(text: string, x: number, cy: number, w: number, size: number, o: TO = {}): TextEl {
  const h = text.split('\n').length * size * 0.3528 * (o.lineHeight ?? 1.15);
  return t(text, x, cy - h / 2, w, size, { ...o, h });
}

/** An SVG drawn in millimetres, placed at (x, y). */
function mm(x: number, y: number, w: number, h: number, body: string, name = 'Drawing', o: Partial<SvgEl> = {}) {
  return art(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r2(w)} ${r2(h)}">${body}</svg>`, x, y, w, h, { name, ...o });
}
const g = (body: string, sw = 0.5, more = '') => `<g fill="none" stroke="#000" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${more}>${body}</g>`;
/** White-filled outline art. */
const gw = (body: string, sw = 0.6, more = '') => `<g fill="#fff" stroke="#000" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${more}>${body}</g>`;
const P = (d: string, more = '') => `<path d="${d}" ${more}/>`;

/** Fat outlined capitals to colour in, centred on (cx, cy). */
function bubble(word: string, cx: number, cy: number, h: number, o: { thick?: number; line?: number; gap?: number; w?: number } = {}) {
  const th = h * (o.thick ?? 0.26);
  const line = o.line ?? 0.8;
  const cap = h - th;
  const s = cap / 100;
  const gap = th + h * (o.gap ?? 0.05);
  const widths = [...word].map((ch) => (ch === ' ' ? h * 0.3 : (GLYPHS[ch]?.w ?? 40) * s));
  const total = widths.reduce((a, b) => a + b + gap, -gap);
  let x = th / 2;
  let out = '';
  [...word].forEach((ch, i) => {
    const d = GLYPHS[ch] ? scalePath(GLYPHS[ch].d, s, x, th / 2) : '';
    if (d) out += `<path d="${d}" stroke="#000" stroke-width="${r2(th)}"/><path d="${d}" stroke="#fff" stroke-width="${r2(th - line * 2)}"/>`;
    x += widths[i] + gap;
  });
  const W = total + th;
  return mm(cx - W / 2, cy - h / 2, W, h, `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${out}</g>`, word);
}

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
function shuffled<T>(list: readonly T[], rnd: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const nameRow = (y: number, x = 14, w = 182): El[] => [...field('Name', x, y, w * 0.62, 12.5), ...field('Date', x + w * 0.66, y, w * 0.34, 12.5)];
const scissors = (x: number, y: number, w = 9, rot = 0) => art(scissorsArt(), x, y, w, undefined, { name: 'Scissors', rot });

/* ---------------- puzzle makers ---------------- */

/** A perfect maze: every cell joined by exactly one path. right/down[r][c] = open to that side. */
function makeMaze(cols: number, rows: number, seed: number) {
  const rnd = rng(seed);
  const right = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
  const down = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
  const seen = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
  const stack: [number, number][] = [[0, 0]];
  seen[0][0] = true;
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const next = shuffled([[0, 1], [0, -1], [1, 0], [-1, 0]] as const, rnd).find(([dr, dc]) => r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols && !seen[r + dr][c + dc]);
    if (!next) {
      stack.pop();
      continue;
    }
    const [dr, dc] = next;
    if (dc === 1) right[r][c] = true;
    if (dc === -1) right[r][c - 1] = true;
    if (dr === 1) down[r][c] = true;
    if (dr === -1) down[r - 1][c] = true;
    seen[r + dr][c + dc] = true;
    stack.push([r + dr, c + dc]);
  }
  return { cols, rows, right, down };
}

/** The maze's walls as path data, `u` mm a cell, open at the top left and bottom right. */
function mazePath(m: ReturnType<typeof makeMaze>, u: number) {
  let d = `M${u} 0H${m.cols * u}V${m.rows * u}M${(m.cols - 1) * u} ${m.rows * u}H0V0`;
  for (let r = 0; r < m.rows; r += 1)
    for (let c = 0; c < m.cols; c += 1) {
      if (c < m.cols - 1 && !m.right[r][c]) d += `M${r2((c + 1) * u)} ${r2(r * u)}v${u}`;
      if (r < m.rows - 1 && !m.down[r][c]) d += `M${r2(c * u)} ${r2((r + 1) * u)}h${u}`;
    }
  return d;
}

/** A round maze: ring k has counts[k] cells. Links are stored as "k:i>k:j". */
function makeRoundMaze(seed: number) {
  const counts = [1, 8, 16, 16, 32, 32, 32, 32];
  const rnd = rng(seed);
  const near = (k: number, i: number): [number, number][] => {
    const n = counts[k];
    const out: [number, number][] = [];
    if (n > 1) out.push([k, (i + 1) % n], [k, (i + n - 1) % n]);
    if (k > 0) out.push([k - 1, Math.floor((i * counts[k - 1]) / n)]);
    if (k < counts.length - 1) {
      const f = counts[k + 1] / n;
      for (let j = 0; j < f; j += 1) out.push([k + 1, i * f + j]);
    }
    return out;
  };
  const key = (a: readonly [number, number]) => `${a[0]}:${a[1]}`;
  const seen = new Set<string>(['7:0']);
  const links = new Set<string>();
  const stack: [number, number][] = [[7, 0]];
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const next = shuffled(near(cur[0], cur[1]), rnd).find((p) => !seen.has(key(p)) && (p[0] !== 0 || rnd() < 0.15));
    if (!next) {
      stack.pop();
      if (!stack.length && !seen.has('0:0')) {
        links.add('0:0>1:3').add('1:3>0:0');
        seen.add('0:0');
      }
      continue;
    }
    links.add(`${key(cur)}>${key(next)}`).add(`${key(next)}>${key(cur)}`);
    seen.add(key(next));
    if (next[0] !== 0) stack.push(next);
  }
  return { counts, links, cells: seen.size };
}

const SEARCH_WORDS = ['ELEPHANT', 'MONKEY', 'PARROT', 'RABBIT', 'TIGER', 'ZEBRA', 'CAMEL', 'HORSE', 'SNAKE', 'GOAT', 'LION', 'DEER'];

/** Hides the words right, down or slanting down; the rest is filled with consonants only. */
function makeWordSearch(size: number, words: readonly string[], seed: number) {
  const rnd = rng(seed);
  const grid = Array.from({ length: size }, () => Array<string>(size).fill(''));
  const placed: { word: string; r: number; c: number; dr: number; dc: number }[] = [];
  words.forEach((word, n) => {
    for (let tries = 0; tries < 4000; tries += 1) {
      const [dr, dc] = ([[0, 1], [1, 0], [1, 1]] as const)[(n + tries) % 3];
      const r = Math.floor(rnd() * (size - dr * (word.length - 1)));
      const c = Math.floor(rnd() * (size - dc * (word.length - 1)));
      if (![...word].every((ch, i) => ['', ch].includes(grid[r + dr * i][c + dc * i]))) continue;
      [...word].forEach((ch, i) => (grid[r + dr * i][c + dc * i] = ch));
      placed.push({ word, r, c, dr, dc });
      return;
    }
  });
  const spare = 'BCDFGHJKLMNPQRSTVWXYZ';
  return { grid: grid.map((row) => row.map((ch) => ch || spare[Math.floor(rnd() * spare.length)])), placed };
}

const CROSS_WORDS: [string, string][] = [['UMBRELLA', 'umbrella'], ['ELEPHANT', 'elephant'], ['BALLOON', 'balloon'], ['TURTLE', 'turtle'], ['RABBIT', 'rabbit'], ['APPLE', 'apple'], ['KITE', 'kite'], ['LION', 'lion'], ['CAKE', 'cake'], ['BEE', 'bee']];

/** Lays the words out as a crossword, each crossing an earlier one. */
function makeCrossword(words: readonly string[], maxW: number, maxH: number) {
  type Put = { word: string; r: number; c: number; across: boolean; n: number };
  const at = new Map<string, string>();
  const puts: Put[] = [];
  const k = (r: number, c: number) => `${r},${c}`;
  let box4 = [0, 0, 0, 0];
  const grow = (r: number, c: number, across: boolean, len: number) => [Math.min(box4[0], r), Math.min(box4[1], c), Math.max(box4[2], across ? r : r + len - 1), Math.max(box4[3], across ? c + len - 1 : c)];
  const fits = (word: string, r: number, c: number, across: boolean) => {
    const [dr, dc] = across ? [0, 1] : [1, 0];
    if (at.has(k(r - dr, c - dc)) || at.has(k(r + dr * word.length, c + dc * word.length))) return -1;
    let cross = 0;
    for (let i = 0; i < word.length; i += 1) {
      const rr = r + dr * i;
      const cc = c + dc * i;
      const have = at.get(k(rr, cc));
      if (have) {
        if (have !== word[i]) return -1;
        cross += 1;
      } else if (at.has(k(rr + dc, cc + dr)) || at.has(k(rr - dc, cc - dr))) return -1;
    }
    const b = grow(r, c, across, word.length);
    return b[2] - b[0] >= maxH || b[3] - b[1] >= maxW ? -1 : cross;
  };
  const put = (word: string, r: number, c: number, across: boolean) => {
    box4 = puts.length ? grow(r, c, across, word.length) : [r, c, across ? r : r + word.length - 1, across ? c + word.length - 1 : c];
    [...word].forEach((ch, i) => at.set(k(across ? r : r + i, across ? c + i : c), ch));
    puts.push({ word, r, c, across, n: 0 });
  };
  put(words[0], 0, 0, true);
  const wait = [...words.slice(1)];
  for (let round = 0; round < 4 && wait.length; round += 1)
    for (const word of [...wait]) {
      let best: { score: number; r: number; c: number; across: boolean } | null = null;
      for (const [pos, ch] of at) {
        const [r, c] = pos.split(',').map(Number);
        [...word].forEach((w, i) => {
          if (w !== ch) return;
          for (const across of [true, false]) {
            const rr = across ? r : r - i;
            const cc = across ? c - i : c;
            const cross = fits(word, rr, cc, across);
            if (cross < 1) continue;
            const b = grow(rr, cc, across, word.length);
            const score = cross * 6 - (b[2] - b[0]) - (b[3] - b[1]) + (across === puts.length % 2 > 0 ? 1 : 0);
            if (!best || score > best.score) best = { score, r: rr, c: cc, across };
          }
        });
      }
      const found = best as { r: number; c: number; across: boolean } | null;
      if (found) {
        put(word, found.r, found.c, found.across);
        wait.splice(wait.indexOf(word), 1);
      }
    }
  const [r0, c0] = box4;
  for (const p of puts) {
    p.r -= r0;
    p.c -= c0;
  }
  const starts = [...new Set(puts.map((p) => p.r * 100 + p.c))].sort((a, b) => a - b);
  for (const p of puts) p.n = starts.indexOf(p.r * 100 + p.c) + 1;
  const cellsOut = new Map([...at].map(([pos, ch]) => {
    const [r, c] = pos.split(',').map(Number);
    return [`${r - r0},${c - c0}`, ch] as const;
  }));
  return { puts, cells: cellsOut, rows: box4[2] - r0 + 1, cols: box4[3] - c0 + 1, left: wait };
}

/** Solutions of a small sudoku (0 = empty), stopping at two. Boxes are bw wide and bh high. */
function sudokuCount(s: number[][], bw: number, bh: number): number {
  const n = s.length;
  for (let r = 0; r < n; r += 1)
    for (let c = 0; c < n; c += 1) {
      if (s[r][c]) continue;
      let count = 0;
      for (let v = 1; v <= n && count < 2; v += 1) {
        const clash = s[r].includes(v) || s.some((row) => row[c] === v) || s.some((row, rr) => Math.floor(rr / bh) === Math.floor(r / bh) && row.some((x, cc) => x === v && Math.floor(cc / bw) === Math.floor(c / bw)));
        if (clash) continue;
        s[r][c] = v;
        count += sudokuCount(s, bw, bh);
        s[r][c] = 0;
      }
      return count;
    }
  return 1;
}
function makeSudoku(n: number, bw: number, bh: number, clues: number, seed: number) {
  const rnd = rng(seed);
  const digits = shuffled(Array.from({ length: n }, (_, i) => i + 1), rnd);
  const rowsOrder = shuffled(Array.from({ length: n / bh }, (_, i) => i), rnd).flatMap((b) => shuffled(Array.from({ length: bh }, (_, i) => b * bh + i), rnd));
  const full = rowsOrder.map((r) => Array.from({ length: n }, (_, c) => digits[(Math.floor(r / bh) + (r % bh) * bw + c) % n]));
  const puzzle = full.map((r) => [...r]);
  let left = n * n;
  for (const k of shuffled(Array.from({ length: n * n }, (_, i) => i), rnd)) {
    if (left <= clues) break;
    const [r, c] = [Math.floor(k / n), k % n];
    const keep = puzzle[r][c];
    puzzle[r][c] = 0;
    if (sudokuCount(puzzle, bw, bh) !== 1) puzzle[r][c] = keep;
    else left -= 1;
  }
  return { puzzle, full, bw, bh };
}
const SUDOKUS = () => [[4, 2, 2, 6, 5], [4, 2, 2, 5, 12], [6, 3, 2, 15, 31], [6, 3, 2, 13, 47]].map((a) => makeSudoku(a[0], a[1], a[2], a[3], a[4]));

/** A housie ticket: 15 numbers, five a row, each column in its own range and in order. */
function makeTicket(seed: number) {
  const rnd = rng(seed);
  for (;;) {
    const rows = [0, 1, 2].map(() => shuffled([0, 1, 2, 3, 4, 5, 6, 7, 8], rnd).slice(0, 5));
    if ([0, 1, 2, 3, 4, 5, 6, 7, 8].some((c) => !rows.some((r) => r.includes(c)))) continue;
    const grid = rows.map(() => Array<number>(9).fill(0));
    for (let c = 0; c < 9; c += 1) {
      const lo = c === 0 ? 1 : c * 10;
      const hi = c === 8 ? 90 : c * 10 + 9;
      const inCol = [0, 1, 2].filter((r) => rows[r].includes(c));
      const nums = shuffled(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), rnd).slice(0, inCol.length).sort((a, b) => a - b);
      inCol.forEach((r, i) => (grid[r][c] = nums[i]));
    }
    return grid;
  }
}
const TICKETS = () => [3, 19, 44, 71, 102, 130].map((s) => makeTicket(s * 7919));

const SNAKES: [number, number][] = [[98, 41], [87, 24], [74, 53], [62, 18], [49, 11], [36, 6]];
const LADDERS: [number, number][] = [[3, 22], [8, 29], [20, 42], [40, 59], [51, 68], [63, 84], [71, 92]];
/** Middle of a square of the 10 × 10 board, 1 at the bottom left, going back and forth. */
function boardSquare(n: number, u: number) {
  const r = Math.floor((n - 1) / 10);
  const k = (n - 1) % 10;
  const c = r % 2 ? 9 - k : k;
  return [(c + 0.5) * u, (9 - r + 0.5) * u] as const;
}

/** Everything that has a right answer, for the checking script. */
export function kidsPuzzles() {
  return {
    maze: makeMaze(15, 17, 77),
    roundMaze: makeRoundMaze(19),
    search: makeWordSearch(12, SEARCH_WORDS, 21),
    cross: makeCrossword(CROSS_WORDS.map((w) => w[0]), 14, 13),
    sudokus: SUDOKUS(),
    tickets: TICKETS(),
    snakes: SNAKES,
    ladders: LADDERS,
  };
}

export const PRO_KIDS: CanvasTemplate[] = [
  {
    id: 'pro-rabbit-maze',
    label: 'Rabbit and carrot maze',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Help the rabbit reach the carrot: one right path, with a time box and a second challenge',
    tags: ['maze', 'bhool bhulaiya', 'puzzle', 'brain game', 'activity sheet', 'rabbit'],
    build: () => {
      const u = 11.6;
      const x = 18;
      const y = 60;
      const m = makeMaze(15, 17, 77);
      return make('a4', 'Rabbit maze', [
        bubble('HUNGRY RABBIT', 105, 20, 16),
        t('Draw a line from the rabbit to the carrot. Do not cross any wall!', 14, 32, 182, 14, FUNC),
        pic('rabbit', x - 7, y - 21, 22, 0.8),
        icon('arrow', x + 3, y - 3, 6, 4, { rot: 90 }),
        mm(x - 1, y - 1, 15 * u + 2, 17 * u + 2, `<g transform="translate(1 1)">${g(P(mazePath(m, u)), 1.3)}</g>`, 'Maze', { locked: true }),
        pic('carrot', x + 15 * u - 20, y + 17 * u + 2, 24, 0.8),
        t('My time:  ______ minutes', 18, 265, 90, 14, FUN),
        t('Now colour the rabbit and the carrot.', 18, 274, 120, 13, { font: 'casual' }),
      ]);
    },
  },
  {
    id: 'pro-round-maze-bee',
    label: 'Round maze: bee and flower',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'A circular maze with the flower at its heart, for children who finish the easy ones',
    tags: ['circle maze', 'gol bhool bhulaiya', 'hard maze', 'puzzle', 'bee'],
    build: () => {
      const m = makeRoundMaze(19);
      const R0 = 15;
      const w = 10.6;
      const cx = 105;
      const cy = 161;
      const rad = (k: number) => R0 + (k - 1) * w; // inner radius of ring k ≥ 1
      const pt = (r: number, a: number) => `${r2(cx + r * Math.cos(a))} ${r2(cy + r * Math.sin(a))}`;
      const start = -Math.PI / 2 - Math.PI / 32;
      let d = '';
      for (let k = 1; k < m.counts.length; k += 1) {
        const n = m.counts[k];
        const step = (Math.PI * 2) / n;
        const inner = m.counts[k - 1];
        for (let i = 0; i < n; i += 1) {
          const a = start + i * step;
          if (!m.links.has(`${k}:${i}>${k - 1}:${Math.floor((i * inner) / n)}`)) d += `M${pt(rad(k), a)}A${r2(rad(k))} ${r2(rad(k))} 0 0 1 ${pt(rad(k), a + step)}`;
          if (!m.links.has(`${k}:${i}>${k}:${(i + 1) % n}`)) d += `M${pt(rad(k), a + step)}L${pt(rad(k + 1), a + step)}`;
        }
      }
      const R = rad(8);
      const s1 = (Math.PI * 2) / 32;
      d += `M${pt(R, start + s1)}A${R} ${R} 0 1 1 ${pt(R, start)}`;
      return make('a4', 'Round maze', [
        pic('bee', 91, 38, 28, 0.8),
        t('Buzz to the flower!', 14, 11, 182, 32, FUNC),
        t('The bee can enter at the top. Which way leads to the flower in the middle?', 14, 27, 182, 12.5, { ...C, font: 'casual' }),
        mm(0, 0, 210, 297, g(P(d), 1.3), 'Round maze', { locked: true }),
        pic('flower', cx - 11, cy - 11, 22, 0.7),
        ...[0, 1, 2, 3].map((i) => pic(['butterfly', 'snail', 'leaf', 'bird'][i], [14, 176, 14, 176][i], [52, 52, 243, 243][i], 20, 0.7)),
        t('I did it in ______ minutes.    Easy / Just right / Hard', 14, 270, 182, 14, FUNC),
      ]);
    },
  },
  {
    id: 'pro-animal-word-search',
    label: 'Animal word search',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Twelve animals hidden across, down and slanting, with a tick list and an answer page',
    tags: ['word search', 'shabd khoj', 'word puzzle', 'english', 'animals', 'vocabulary'],
    build: () => {
      const { grid, placed } = makeWordSearch(12, SEARCH_WORDS, 21);
      const sheet = (x: number, y: number, u: number, answer: boolean) => {
        let letters = '';
        let rings = '';
        grid.forEach((row, r) => row.forEach((ch, c) => (letters += glyphs(ch, (c + 0.5) * u, (r + 0.5) * u, u * 0.5))));
        if (answer)
          for (const p of placed) {
            const len = p.word.length - 1;
            const [x1, y1, x2, y2] = [(p.c + 0.5) * u, (p.r + 0.5) * u, (p.c + p.dc * len + 0.5) * u, (p.r + p.dr * len + 0.5) * u];
            const a = Math.atan2(y2 - y1, x2 - x1);
            const q = u * 0.4;
            const [ox, oy] = [-Math.sin(a) * q, Math.cos(a) * q];
            rings += P(`M${r2(x1 + ox)} ${r2(y1 + oy)}L${r2(x2 + ox)} ${r2(y2 + oy)}A${q} ${q} 0 0 0 ${r2(x2 - ox)} ${r2(y2 - oy)}L${r2(x1 - ox)} ${r2(y1 - oy)}A${q} ${q} 0 0 0 ${r2(x1 + ox)} ${r2(y1 + oy)}Z`);
          }
        const s = u * 12;
        return [rbox(x - 3, y - 3, s + 6, s + 6, 5, 1.3), mm(x, y, s, s, g(rings, 0.6) + g(letters, answer ? 0.5 : 0.85), 'Letters', { locked: true })];
      };
      const names = ['elephant', 'monkey', 'bird', 'rabbit'];
      const p1: El[] = [
        t('Who is hiding?', 14, 9, 120, 32, FUN),
        t('Find 12 animals. Look across, down and slanting.', 14, 25, 130, 12.5, { font: 'casual' }),
        pic('lion', 158, 8, 32, 0.8),
        ...sheet(22.5, 45, 13.75, false),
        ...SEARCH_WORDS.flatMap((w, i) => {
          const x = 16 + (i % 4) * 46;
          const y = 223 + Math.floor(i / 4) * 12;
          return [box(x, y, 6, 6, 0.6), t(w, x + 8.5, y - 0.2, 38, 13, B)];
        }),
        ...names.map((n, i) => pic(n, 20 + i * 48, 260, 24, 0.7)),
      ];
      const p2: El[] = [t('Answers', 14, 14, 182, 26, FUNC), ...sheet(33, 40, 12, true), t('Did you find all twelve? Circle each word with a different colour.', 14, 198, 182, 13, { ...C, font: 'casual' }), t('Make a sentence with any three animals', 14, 212, 182, 14, FUN), ...writingLines(14, 230, 182, 5, 12, 0.4)];
      return makePages('a4', 'Animal word search', [p1, p2]);
    },
  },
  {
    id: 'pro-picture-crossword',
    label: 'Picture crossword',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Crossword with pictures for clues, so new readers can play; answers printed upside down',
    tags: ['crossword', 'varg paheli', 'spelling', 'english words', 'picture puzzle', 'class 2'],
    build: () => {
      const cw = makeCrossword(CROSS_WORDS.map((w) => w[0]), 14, 13);
      const u = Math.min(182 / cw.cols, 132 / cw.rows);
      const x0 = 105 - (cw.cols * u) / 2;
      const y0 = 37;
      let boxes = '';
      for (const pos of cw.cells.keys()) {
        const [r, c] = pos.split(',').map(Number);
        boxes += `<rect x="${r2(c * u + 0.5)}" y="${r2(r * u + 0.5)}" width="${r2(u)}" height="${r2(u)}"/>`;
      }
      const els: El[] = [bubble('PICTURE CROSSWORD', 105, 20, 14), mm(x0 - 0.5, y0 - 0.5, cw.cols * u + 1, cw.rows * u + 1, gw(boxes, 0.8), 'Crossword', { locked: true })];
      const seen = new Set<number>();
      for (const p of cw.puts) {
        if (seen.has(p.n)) continue;
        seen.add(p.n);
        els.push(t(`${p.n}`, x0 + p.c * u + 0.8, y0 + p.r * u + 0.5, 7, 9.5, { ...B, h: 4 }));
      }
      const list = (across: boolean) => cw.puts.filter((p) => p.across === across).sort((a, b) => a.n - b.n);
      const top = y0 + cw.rows * u + 7;
      [true, false].forEach((across, k) => {
        const y = top + 2 + k * 52;
        const items = list(across);
        const w = 182 / Math.max(5, items.length);
        els.push(t(across ? 'Across' : 'Down', 14, y, 50, 15, FUN), icon('arrow', across ? 36 : 33, y + 1, 8, 5, { rot: across ? 0 : 90 }));
        items.forEach((p, i) => {
          const name = CROSS_WORDS.find((q) => q[0] === p.word)![1];
          els.push(tc(`${p.n}`, 14 + i * w, y + 12, 7, 13, B), pic(name, 14 + i * w + (w - 30) / 2 + 2, y + 10, 30, 0.75));
        });
      });
      els.push(t(cw.puts.slice().sort((a, b) => a.n - b.n).map((p) => `${p.n} ${p.word.toLowerCase()}`).join('   '), 14, 280, 182, 9, { align: 'center', rot: 180, h: 8 }));
      return make('a4', 'Picture crossword', els);
    },
  },
  {
    id: 'pro-dino-dot-to-dot',
    label: 'Dot to dot dinosaur',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Join 1 to 36 to find a long-necked dinosaur, then colour the valley',
    tags: ['dot to dot', 'join the dots', 'bindu milao', 'counting', 'numbers 1 to 36', 'dinosaur'],
    build: () => {
      const pts = [[8, 30], [8, 24], [13, 19], [20, 18], [26, 22], [28, 30], [29, 40], [33, 48], [41, 50], [52, 46], [64, 47], [73, 53], [80, 62], [88, 69], [97, 73], [88, 76], [79, 76], [73, 76], [74, 84], [74, 93], [65, 93], [64, 85], [61, 80], [52, 82], [46, 80], [47, 87], [47, 93], [38, 93], [36, 85], [33, 77], [27, 70], [22, 60], [19, 49], [18, 39], [13, 36], [9, 34]];
      const ox = 50;
      const oy = 0;
      const sx = 2.05;
      const sy = 1.98;
      const map = ([a, b]: number[]) => [ox + a * sx, oy + b * sy];
      const els: El[] = [
        rbox(8, 8, 281, 194, 8, 1.4),
        t('Who lives in the valley?', 150, 14, 132, 26, FUNC),
        t('Join the dots from 1 to 36. Then join 36 to 1.', 150, 27, 132, 13, { ...C, font: 'casual' }),
      ];
      const hill = P('M252 190C258 158 276 148 288.4 150') + P('M8.6 191.4H288.4');
      els.push(mm(0, 0, 297, 210, g(hill, 0.8) + g(P('M21 191C18 150 20 122 26 98M31 191C27 150 27 122 30 99M20 170l10-3M20 152l8-3M21 134l7-3M23 117l5-2') + P('M28 98C18 84 10 88 8.8 96C16 92 22 94 28 98ZM28 98C22 80 34 72 42 76C36 82 32 90 28 98ZM28 98C40 88 50 94 52 102C44 98 36 97 28 98ZM28 98C36 104 40 112 38 120C32 114 28 106 28 98Z', 'fill="#fff"'), 0.8), 'Valley'));
      els.push(pic('sun', 240, 42, 34, 0.8), pic('cloud', 118, 40, 40, 0.8), pic('cloud', 182, 56, 30, 0.8));
      pts.forEach((p, i) => {
        const [x, y] = map(p);
        const a = map(pts[(i + 35) % 36]);
        const b = map(pts[(i + 1) % 36]);
        // the number goes on the outside of the corner
        const e1 = [x - a[0], y - a[1]];
        const e2 = [b[0] - x, b[1] - y];
        let nx = e1[1] / Math.hypot(...e1) + e2[1] / Math.hypot(...e2);
        let ny = -e1[0] / Math.hypot(...e1) - e2[0] / Math.hypot(...e2);
        const len = Math.hypot(nx, ny) || 1;
        nx /= len;
        ny /= len;
        els.push(icon('ellipse', x - 1, y - 1, 2, 2), tc(`${i + 1}`, x + nx * 4.4 - 5, y + ny * 4.1, 10, 10.5, BC));
      });
      const [ex, ey] = map([15, 25]);
      els.push(icon('ellipse', ex - 1.8, ey - 1.8, 3.6, 3.6));
      els.push(mm(0, 0, 297, 210, gw(['150 108 5', '168 114 4', '182 118 5.5', '160 126 3.5', '196 130 4', '140 124 3.6'].map((s) => s.split(' ').map(Number)).map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join(''), 0.7), 'Spots'));
      els.push(t('My dinosaur’s name is ______________________', 84, 194, 150, 13, FUNC));
      return make('a4-land', 'Dot to dot dinosaur', els);
    },
  },
  {
    id: 'pro-spot-the-difference',
    label: 'Spot the 8 differences',
    category: 'Kids',
    audience: ['kids', 'teacher', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two farm pictures that look the same: find and circle eight changes',
    tags: ['spot the difference', 'antar khojo', 'find the difference', 'brain game', 'farm', 'party game'],
    build: () => {
      const scene = (b: boolean, top: number): El[] => {
        const q = (n: string, x: number, y: number, s: number) => pic(n, 14 + x, top + y, s, 0.65);
        const line = (body: string, name: string) => mm(14, top, 182, 106, body, name);
        return [
          line(g(P('M0 72C40 56 70 62 96 70C130 56 160 58 182 68') + P(b ? 'M0 102H182' : 'M0 102H182M60 74l2-4l2 4M68 76l2-4l2 4'), 0.7), 'Ground'),
          q(b ? 'moon' : 'sun', 142, 3, 25),
          q('cloud', 5, 4, 30),
          q('cloud', 104, 1, 24),
          q('house', 8, 32, 46),
          ...(b ? [] : [line(g(P('M42 32c-4-3 3-5-1-9'), 0.7), 'Smoke')]),
          q('tree', 62, 30, 42),
          ...(b ? [] : [q('balloon', 86, 12, 20)]),
          q('cow', 112, 44, 33),
          q(b ? 'duck' : 'chick', 150, 78, 24),
          q('flower', 10, 80, 20),
          q('flower', 32, 82, 18),
          ...(b ? [] : [q('flower', 50, 81, 19)]),
          q('snail', 78, 84, 18),
          q(b ? 'butterfly' : 'bee', 116, 22, 15),
          q('pot', b ? 128 : 104, 82, 20),
        ];
      };
      const els: El[] = [t('Spot 8 differences', 14, 9, 182, 30, FUNC), t('Circle each change in the lower picture. Colour a star for every one you find.', 14, 24, 182, 12.5, { ...C, font: 'casual' })];
      [false, true].forEach((b, i) => {
        const y = 33 + i * 111;
        els.push(...scene(b, y), rbox(14, y, 182, 106, 3, 1.3));
      });
      for (let i = 0; i < 8; i += 1) els.push(icon('star', 27 + i * 20.5, 255, 13, 13, { fill: '', stroke: BLACK, strokeW: 0.7 }));
      els.push(t('Answers: sun, smoke, balloon, bee, chick,\none flower, pot moved, grass tufts', 14, 274, 182, 10.5, { align: 'center', rot: 180, h: 9 }));
      return make('a4', 'Spot the difference', els);
    },
  },
  {
    id: 'pro-mini-sudoku',
    label: 'Mini sudoku for children',
    category: 'Kids',
    audience: ['kids', 'student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Two 4×4 and two 6×6 sudokus, each with one answer, plus rules and small solutions',
    tags: ['sudoku', 'number puzzle', 'logic', 'ank paheli', '4x4', '6x6', 'brain'],
    build: () => {
      const all = SUDOKUS();
      const els: El[] = [t('Mini Sudoku', 14, 9, 110, 34, FUN), t('Put one number in each empty box.\nNo number may repeat in a row, a column\nor a thick-lined block.', 114, 11, 84, 12.5, { font: 'casual', lineHeight: 1.25 }), hline(14, 30, 182, 1)];
      const draw = (i: number, x: number, y: number, s: number, full: boolean) => {
        const { puzzle, full: ans, bw, bh } = all[i];
        const n = puzzle.length;
        const u = s / n;
        let thin = '';
        let thick = '';
        for (let k = 1; k < n; k += 1) {
          if (k % bw) thin += `M${r2(k * u + 0.7)} 0.7v${s}`;
          else thick += `M${r2(k * u + 0.7)} 0.7v${s}`;
          if (k % bh) thin += `M0.7 ${r2(k * u + 0.7)}h${s}`;
          else thick += `M0.7 ${r2(k * u + 0.7)}h${s}`;
        }
        els.push(mm(x - 0.7, y - 0.7, s + 1.4, s + 1.4, g(P(thin), 0.45) + g(P(thick) + `<rect x="0.7" y="0.7" width="${s}" height="${s}"/>`, full ? 0.7 : 1.3), 'Sudoku grid', { locked: true }));
        (full ? ans : puzzle).forEach((row, r) => row.forEach((v, c) => v && els.push(tc(`${v}`, x + c * u, y + (r + 0.5) * u, u, full ? 9.5 : n === 4 ? 30 : 24, BC))));
      };
      ['Easy', 'Easy +', 'Thinker', 'Champion'].forEach((s, i) => {
        const x = 16 + (i % 2) * 95;
        const y = i < 2 ? 46 : 143;
        els.push(t(`${i + 1}.  ${s}`, x, y - 9, 60, 15, FUN), t(i < 2 ? 'Use 1 to 4' : 'Use 1 to 6', x + 40, y - 7.5, 43, 11, { align: 'right' }));
        draw(i, x, y, 83, false);
      });
      els.push(hline(14, 233, 182, 0.5, { dash: true }), t('Answers\n(fold back\nbefore you\nstart)', 14, 242, 30, 11, { lineHeight: 1.3 }));
      for (let i = 0; i < 4; i += 1) {
        els.push(tc(`${i + 1}`, 45 + i * 39, 242, 5, 11, B));
        draw(i, 51 + i * 39, 240, 31, true);
      }
      els.push(t('Solved all four? You are a number champion!', 14, 277, 182, 13, FUNC));
      return make('a4', 'Mini sudoku', els);
    },
  },
  {
    id: 'pro-snakes-and-ladders',
    label: 'Snakes and ladders board',
    category: 'Kids',
    audience: ['kids', 'everyday', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Full 100-square saanp-seedhi with six snakes, seven ladders and counters to cut out',
    tags: ['snakes and ladders', 'saanp seedhi', 'board game', 'family game', 'travel game', 'holiday'],
    build: () => {
      const u = 19;
      const s = u * 10;
      let nums = '';
      let grid = '';
      for (let k = 1; k < 10; k += 1) grid += `M${k * u} 0V${s}M0 ${k * u}H${s}`;
      for (let n = 1; n <= 100; n += 1) {
        const [x, y] = boardSquare(n, u);
        nums += glyphs(`${n}`, x + (n === 100 ? 1.2 : n > 9 ? -5 : -6.4) - (n === 100 ? 4.5 : 0), y - 6.4, 3.6);
      }
      let ladders = '';
      for (const [a, b] of LADDERS) {
        const [x1, y1] = boardSquare(a, u);
        const [x2, y2] = boardSquare(b, u);
        const len = Math.hypot(x2 - x1, y2 - y1);
        const [dx, dy] = [(x2 - x1) / len, (y2 - y1) / len];
        const [px, py] = [-dy * 2.6, dx * 2.6];
        const at = (q: number, side: number) => `${r2(x1 + dx * q + px * side)} ${r2(y1 + dy * q + py * side)}`;
        let rung = '';
        for (let q = 4; q < len - 2; q += 4.6) rung += `M${at(q, 1)}L${at(q, -1)}`;
        ladders += `<path d="M${at(0, 1)}L${at(len, 1)}L${at(len, -1)}L${at(0, -1)}Z" fill="#fff" stroke="none"/>` + g(P(rung), 0.9) + g(P(`M${at(-1, 1)}L${at(len + 1, 1)}M${at(-1, -1)}L${at(len + 1, -1)}`), 1.3);
      }
      let snakes = '';
      SNAKES.forEach(([a, b], k) => {
        const [x1, y1] = boardSquare(a, u);
        const [x2, y2] = boardSquare(b, u);
        const len = Math.hypot(x2 - x1, y2 - y1);
        const [dx, dy] = [(x2 - x1) / len, (y2 - y1) / len];
        const waves = Math.max(1, Math.round(len / 46));
        const pts: string[] = [];
        const N = 60;
        for (let i = 0; i <= N; i += 1) {
          const q = i / N;
          const off = Math.sin(q * Math.PI * 2 * waves) * 5.5 * Math.min(1, (1 - q) * 4);
          pts.push(`${r2(x1 + dx * len * q - dy * off)} ${r2(y1 + dy * len * q + dx * off)}`);
        }
        const body = `M${pts.join('L')}`;
        snakes += g(P(body), 5.4) + g(P(body), 3.9, '').replace('#000', '#fff') + g(P(body), k % 2 ? 1.5 : 3.9, k % 2 ? 'stroke-dasharray="0.01 4.4"' : 'stroke-dasharray="1.2 5" stroke-linecap="butt"').replace('stroke-linecap="round" ', k % 2 ? 'stroke-linecap="round" ' : '');
        const ang = (Math.atan2(y1 - y2, x1 - x2) * 180) / Math.PI + 90;
        snakes += `<g transform="translate(${r2(x1)} ${r2(y1)}) rotate(${r2(ang)})">${g(P('M0 -6V-10M0 -10L-1.5 -12M0 -10L1.5 -12'), 0.7)}<ellipse cx="0" cy="-2" rx="4" ry="5" fill="#fff" stroke="#000" stroke-width="0.9"/><circle cx="-1.6" cy="-3" r="0.9"/><circle cx="1.6" cy="-3" r="0.9"/></g>`;
      });
      const els: El[] = [
        t('SNAKES & LADDERS', 10, 9, 125, 27, B),
        t('साँप-सीढ़ी', 140, 7.5, 60, 24, { ...B, align: 'right' }),
        mm(10, 25, s, s, g(P(grid), 0.45) + ladders + snakes + g(nums, 2).replace('#000', '#fff') + g(nums, 0.55), 'Board', { locked: true }),
        box(9.3, 24.3, s + 1.4, s + 1.4, 1.4),
        t('How to play', 10, 221, 60, 14, B),
        t('1.  Throw a 1 or a 6 to start.  Move as many squares as the dice shows.\n2.  At the foot of a ladder, climb up.  At a snake’s head, slide down to its tail.\n3.  You need the exact number to reach 100.  First one home wins!', 10, 228, 190, 12, { lineHeight: 1.35 }),
        hline(10, 250, 190, 0.5, { dash: true }),
        scissors(12, 247.3, 9),
        t('Cut out your counters', 24, 252.5, 90, 12, B),
      ];
      ['cat', 'dog', 'lion', 'rabbit', 'owl', 'frog'].forEach((p, i) => els.push(icon('ellipse', 11.5 + i * 32, 260, 27, 27, { fill: '', stroke: BLACK, strokeW: 0.9 }), pic(p, 15.5 + i * 32, 264, 19, 0.6)));
      return make('a4', 'Snakes and ladders', els);
    },
  },
  {
    id: 'pro-ludo-board',
    label: 'Ludo board with tokens',
    category: 'Kids',
    audience: ['kids', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Classic four-player ludo: each home has its own pattern, so it works in black and white',
    tags: ['ludo', 'board game', 'family', 'khel', 'travel game', 'summer holiday'],
    build: () => {
      const u = 12.6;
      const s = u * 15;
      const cell = (c: number, r: number, more = '') => `<rect x="${r2(c * u)}" y="${r2(r * u)}" width="${r2(u)}" height="${r2(u)}" ${more}/>`;
      const pat = (k: number, x: number, y: number, w: number, h: number, step: number) => {
        let d = '';
        if (k === 0) {
          for (let a = step; a < w + h; a += step) d += `M${r2(x + Math.min(a, w))} ${r2(y + Math.max(0, a - w))}L${r2(x + Math.max(0, a - h))} ${r2(y + Math.min(a, h))}`;
          return g(P(d), 0.5);
        }
        if (k === 1) {
          for (let a = x + step / 2; a < x + w; a += step) for (let b = y + step / 2; b < y + h; b += step) d += `<circle cx="${r2(a)}" cy="${r2(b)}" r="0.75" fill="#000"/>`;
          return d;
        }
        if (k === 2) {
          for (let a = step; a < w - 0.1; a += step) d += `M${r2(x + a)} ${y}v${h}`;
          for (let a = step; a < h - 0.1; a += step) d += `M${x} ${r2(y + a)}h${w}`;
          return g(P(d), 0.45);
        }
        for (let b = y + step; b < y + h - 0.1; b += step) {
          d += `M${x} ${r2(b)}`;
          for (let a = 0; a < w / step; a += 1) d += `l${step / 2} ${-step / 2.4}l${step / 2} ${step / 2.4}`;
        }
        return g(P(d), 0.5);
      };
      const homes: [number, number, number][] = [[0, 0, 0], [9, 0, 1], [9, 9, 2], [0, 9, 3]];
      let b = '';
      for (const [c, r, k] of homes) {
        b += pat(k, c * u, r * u, 6 * u, 6 * u, 4.2);
        b += `<rect x="${r2(c * u)}" y="${r2(r * u)}" width="${r2(6 * u)}" height="${r2(6 * u)}" fill="none" stroke="#000" stroke-width="1.2"/><rect x="${r2((c + 0.9) * u)}" y="${r2((r + 0.9) * u)}" width="${r2(4.2 * u)}" height="${r2(4.2 * u)}" rx="6" fill="#fff" stroke="#000" stroke-width="1.1"/>`;
        for (const [i, j] of [[2, 2], [4, 2], [2, 4], [4, 4]]) b += `<circle cx="${r2((c + i) * u)}" cy="${r2((r + j) * u)}" r="6.4" fill="#fff" stroke="#000" stroke-width="0.9"/><circle cx="${r2((c + i) * u)}" cy="${r2((r + j) * u)}" r="4.4" fill="none" stroke="#000" stroke-width="0.4"/>`;
      }
      let track = '';
      for (let i = 0; i < 6; i += 1) for (const q of [6, 7, 8]) track += cell(i, q) + cell(9 + i, q) + cell(q, i) + cell(q, 9 + i);
      b += gw(track, 0.5);
      for (let i = 1; i < 6; i += 1) {
        b += pat(0, i * u, 7 * u, u, u, 2.6) + pat(1, 7 * u, i * u, u, u, 3.1) + pat(2, (14 - i) * u, 7 * u, u, u, 3.15) + pat(3, 7 * u, (14 - i) * u, u, u, 3.15);
      }
      b += pat(0, u, 6 * u, u, u, 2.6) + pat(1, 8 * u, u, u, u, 3.1) + pat(2, 13 * u, 8 * u, u, u, 3.15) + pat(3, 6 * u, 13 * u, u, u, 3.15);
      const st = (c: number, r: number) => `<g transform="translate(${r2((c + 0.13) * u)} ${r2((r + 0.13) * u)}) scale(${r2((u * 0.74) / 100)})"><path d="M50 6 L63 37 L96 40 L71 62 L79 94 L50 77 L21 94 L29 62 L4 40 L37 37Z" fill="#fff" stroke="#000" stroke-width="7"/></g>`;
      b += st(2, 8) + st(6, 2) + st(12, 6) + st(8, 12);
      const a6 = 6 * u;
      const a9 = 9 * u;
      const m = 7.5 * u;
      b += `<rect x="${a6}" y="${a6}" width="${r2(3 * u)}" height="${r2(3 * u)}" fill="#fff" stroke="#000" stroke-width="1.1"/>` + g(P(`M${a6} ${a6}L${a9} ${a9}M${a9} ${a6}L${a6} ${a9}`), 1.1) + `<circle cx="${m}" cy="${m}" r="9" fill="#fff" stroke="#000" stroke-width="1.1"/>` + g(glyphs('HOME', m, m, 4.2), 0.8);
      const els: El[] = [bubble('LUDO', 48, 20, 20), t('2 to 4 players  ·  1 dice  ·  4 tokens each', 92, 12, 108, 13, { align: 'right', bold: true }), t('Star squares are safe. Throw a 6 to come out.', 92, 20, 108, 12, { align: 'right' }), mm(10.5, 34, s, s, b, 'Ludo board', { locked: true }), box(9.9, 33.4, s + 1.2, s + 1.2, 1.4)];
      // tokens
      els.push(hline(10, 228, 190, 0.5, { dash: true }), scissors(12, 225.3, 9), t('Cut out the tokens', 24, 230, 80, 12, B));
      for (let k = 0; k < 4; k += 1)
        for (let i = 0; i < 4; i += 1) {
          const x = 11 + k * 48.6 + (i % 2) * 21.5;
          const y = 238 + Math.floor(i / 2) * 21.5;
          els.push(mm(x, y, 20, 20, `<defs><clipPath id="t"><circle cx="10" cy="10" r="9"/></clipPath></defs><g clip-path="url(#t)">${pat(k, 0, 0, 20, 20, 3.4)}</g><circle cx="10" cy="10" r="9.2" fill="none" stroke="#000" stroke-width="0.9"/><circle cx="10" cy="10" r="4.8" fill="#fff" stroke="#000" stroke-width="0.6"/>${g(glyphs(`${i + 1}`, 10, 10, 4.6), 0.8)}`, 'Token'));
        }
      return make('a4', 'Ludo', els);
    },
  },
  {
    id: 'pro-paper-dice',
    label: 'Two paper dice',
    category: 'Kids',
    audience: ['kids', 'teacher', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'Cut, fold and glue a number dice and a “move like an animal” action dice',
    tags: ['dice', 'paasa', 'cube net', 'cut and fold', 'paper craft', 'action game', 'maths'],
    build: () => {
      const u = 36;
      const net = (x: number, y: number) => {
        const k = 7;
        const tab = (x1: number, y1: number, x2: number, y2: number) => {
          const len = Math.hypot(x2 - x1, y2 - y1);
          const [dx, dy] = [(x2 - x1) / len, (y2 - y1) / len];
          const [nx, ny] = [dy, -dx];
          return `M${r2(x1)} ${r2(y1)}L${r2(x1 + dx * 5 + nx * k)} ${r2(y1 + dy * 5 + ny * k)}L${r2(x2 - dx * 5 + nx * k)} ${r2(y2 - dy * 5 + ny * k)}L${r2(x2)} ${r2(y2)}`;
        };
        const X = (i: number) => k + 1 + i * u;
        const Y = (i: number) => k + 1 + i * u;
        const tabs = [tab(X(1), Y(1), X(1), Y(0)), tab(X(1), Y(0), X(2), Y(0)), tab(X(2), Y(0), X(2), Y(1)), tab(X(2), Y(2), X(2), Y(3)), tab(X(2), Y(3), X(1), Y(3)), tab(X(1), Y(3), X(1), Y(2)), tab(X(0), Y(2), X(0), Y(1))].join('');
        const edge = `M${X(0)} ${Y(1)}H${X(1)}M${X(2)} ${Y(1)}H${X(4)}V${Y(2)}H${X(2)}M${X(1)} ${Y(2)}H${X(0)}`;
        const folds = `M${X(0)} ${Y(1)}V${Y(2)}M${X(1)} ${Y(0)}V${Y(3)}M${X(2)} ${Y(0)}V${Y(3)}M${X(3)} ${Y(1)}V${Y(2)}M${X(1)} ${Y(0)}H${X(2)}M${X(1)} ${Y(1)}H${X(2)}M${X(1)} ${Y(2)}H${X(2)}M${X(1)} ${Y(3)}H${X(2)}`;
        return mm(x - k - 1, y - k - 1, 4 * u + 2 * k + 2, 3 * u + 2 * k + 2, g(P(tabs + edge), 0.8) + g(P(folds, 'stroke-dasharray="2 1.8"'), 0.5), 'Dice to cut', { locked: true });
      };
      const faces = (x: number, y: number): [number, number][] => [[x, y + u], [x + u, y + u], [x + 2 * u, y + u], [x + 3 * u, y + u], [x + u, y], [x + u, y + 2 * u]];
      const values = [1, 2, 6, 5, 3, 4];
      const spots: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
      const moves: [string, string][] = [['frog', 'Jump'], ['bird', 'Flap'], ['snail', 'Go slow'], ['lion', 'Roar'], ['rabbit', 'Hop'], ['elephant', 'Stomp']];
      const els: El[] = [t('Make your own dice', 14, 10, 130, 28, FUN), t('Cut the thick lines. Fold the dotted lines. Glue the tabs inside.', 14, 24, 182, 13, { font: 'casual' }), scissors(182, 12, 14)];
      const [x1, y1] = [24, 44];
      const [x2, y2] = [42, 171];
      els.push(net(x1, y1), net(x2, y2));
      faces(x1, y1).forEach(([x, y], i) => spots[values[i]].forEach(([a, b]) => els.push(icon('ellipse', x + u / 2 + a * 9.5 - 3.4, y + u / 2 + b * 9.5 - 3.4, 6.8, 6.8))));
      faces(x2, y2).forEach(([x, y], i) => els.push(pic(moves[i][0], x + 7, y + 2.5, 22, 0.7), t(moves[i][1], x + 1, y + 26, u - 2, 14, FUNC)));
      els.push(t('NUMBER DICE', 112, 48, 84, 16, { ...B, align: 'right' }), t('Opposite sides always add up to 7. Check it!', 116, 57, 80, 12.5, { align: 'right', font: 'casual' }));
      els.push(t('ACTION DICE', 14, 180, 60, 16, B), t('Throw both dice:\njump like a frog\n5 times!', 14, 189, 52, 12.5, { font: 'casual', lineHeight: 1.3 }));
      return make('a4', 'Paper dice', els);
    },
  },
  {
    id: 'pro-fortune-teller',
    label: 'Paper fortune teller',
    category: 'Kids',
    audience: ['kids', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'The folding finger game with eight friendly fortunes and step-by-step folding pictures',
    tags: ['fortune teller', 'paper game', 'origami', 'party game', 'cut and fold', 'fun'],
    build: () => {
      const q = 45;
      const x0 = 15;
      const y0 = 46;
      const S = q * 4;
      const els: El[] = [t('Fortune Teller', 14, 9, 130, 32, FUN), t('Colour it, cut it out, fold it, play it!', 14, 26, 130, 13.5, { font: 'casual' }), pic('star', 166, 8, 28, 0.8)];
      const at = (a: number, b: number) => `${a * q + 1} ${b * q + 1}`;
      const folds = `M${at(2, 0)}L${at(0, 2)}L${at(2, 4)}L${at(4, 2)}ZM${at(1, 0)}V${4 * q + 1}M${at(3, 0)}V${4 * q + 1}M${at(0, 1)}H${4 * q + 1}M${at(0, 3)}H${4 * q + 1}M${at(2, 1)}V${3 * q + 1}M${at(1, 2)}H${3 * q + 1}M${at(1, 1)}L${at(3, 3)}M${at(3, 1)}L${at(1, 3)}`;
      els.push(mm(x0 - 1, y0 - 1, S + 2, S + 2, g(P(folds), 0.5) + g(`<rect x="1" y="1" width="${S}" height="${S}"/>`, 1.3), 'Fortune teller', { locked: true }));
      const corners = [['cat', 0, 0], ['fish', 3, 0], ['sun', 0, 3], ['rocket', 3, 3]] as const;
      for (const [p, c, r] of corners) els.push(pic(p, x0 + c * q + 8, y0 + r * q + 8, 29, 0.8));
      // number triangles, on the corner side of each edge square
      const nums: [number, number][] = [[1.33, 0.33], [2.67, 0.33], [3.67, 1.33], [3.67, 2.67], [2.67, 3.67], [1.33, 3.67], [0.33, 2.67], [0.33, 1.33]];
      nums.forEach(([a, b], i) => els.push(tc(`${i + 1}`, x0 + a * q - 10, y0 + b * q, 20, 32, FUNC)));
      const say = ['A surprise\nis coming\nsoon', 'You will\nmake a\nnew friend', 'Your next\nmango will\nbe sweet', 'You will\nlaugh a lot\ntoday', 'Someone\nneeds your\nhelp', 'You will win\nthe next\ngame', 'Dance now\nfor good\nluck!', 'Tell a joke\nto get\nyour wish'];
      say.forEach((s, i) => {
        const side = Math.floor(i / 2);
        const first = i % 2 === 0;
        const local: [number, number] = first ? [-0.335, -0.755] : [0.335, -0.755];
        const a = (side * Math.PI) / 2;
        const cx = 2 + local[0] * Math.cos(a) - local[1] * Math.sin(a);
        const cy = 2 + local[0] * Math.sin(a) + local[1] * Math.cos(a);
        els.push(tc(s, x0 + cx * q - 14, y0 + cy * q, 28, 10, { ...C, bold: true, rot: side * 90, lineHeight: 1.1 }));
      });
      const steps = ['Turn it face down.\nFold all 4 corners\nto the middle.', 'Turn it over. Fold\nthe 4 new corners\nto the middle.', 'Fold in half both\nways. Push fingers\ninto the 4 pockets.', 'Pick a picture, spell\nit. Pick a number,\nopen your fortune!'];
      const small = [P('M1 1H21V21H1Z') + P('M11 1L1 11L11 21L21 11Z', 'stroke-dasharray="1.4 1.4"') + P('M3.5 3.5L8.5 8.5M8.5 5.8V8.5H5.8'), P('M11 1L1 11L11 21L21 11Z') + P('M6 6H16V16H6Z', 'stroke-dasharray="1.4 1.4"') + P('M11 3V9M9 7L11 9L13 7'), P('M3 5H19V17H3ZM3 5L11 11L19 5M3 17L11 11L19 17') + P('M11 11V17'), P('M11 11L3 3Q2 11 3 19ZM11 11L19 3Q20 11 19 19ZM11 11L3 3Q11 1 19 3ZM11 11L3 19Q11 21 19 19Z')];
      steps.forEach((s, i) => {
        const x = 14 + i * 46.5;
        els.push(mm(x + 9, 232, 22, 22, g(small[i], 0.7), 'Step'), tc(`${i + 1}`, x, 240, 8, 20, FUN), t(s, x, 257, 45, 11, { lineHeight: 1.25 }));
      });
      els.push(t('Spell C-A-T: open and close three times. Then choose a number you can see.', 14, 277, 182, 12, { ...C, font: 'casual' }));
      return make('a4', 'Fortune teller', els);
    },
  },
  {
    id: 'pro-finger-puppets',
    label: 'Animal finger puppets',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Nine little animals with paper bands that wrap round your fingers, for story time',
    tags: ['finger puppets', 'kathputli', 'story time', 'cut and paste', 'craft', 'nursery'],
    build: () => {
      const names: [string, string][] = [['cat', 'Meow'], ['dog', 'Bhow bhow'], ['lion', 'Roar'], ['rabbit', 'Hop hop'], ['monkey', 'Hoop hoop'], ['owl', 'Hoo hoo'], ['frog', 'Tarr tarr'], ['cow', 'Moo'], ['mouse', 'Squeak']];
      const els: El[] = [t('Finger Puppets', 14, 9, 130, 31, FUN), scissors(178, 12, 16), t('Colour. Cut round the thick line. Wrap the band round your finger and stick it.', 14, 25, 182, 12.5, { font: 'casual' })];
      names.forEach(([n, say], i) => {
        const x = 12 + (i % 3) * 63;
        const y = 36 + Math.floor(i / 3) * 77;
        const body = P('M1 46H13V23A17 17 0 0 1 47 23V46H59V62H47V67Q30 75 13 67V62H1Z') + P('M13 46V62M47 46V62', 'stroke-dasharray="1.6 1.6" stroke-width="0.5"') + P('M17 42Q30 47 43 42M22 66Q30 69 38 66', 'stroke-width="0.6"');
        els.push(mm(x, y, 60, 73, gw(body, 0.95), 'Puppet'), pic(n, x + 14, y + 7, 32, 0.75), t(say, x + 13.5, y + 50, 33, 12.5, FUNC), tc('glue', x + 1, y + 54, 12, 10, C));
      });
      els.push(t('Start a story: “One rainy day, the lion lost his roar…”', 14, 272, 182, 14, FUNC));
      return make('a4', 'Finger puppets', els);
    },
  },
  {
    id: 'pro-lion-mask',
    label: 'Lion face mask',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Full-size mask to colour, cut and tie, for plays, fancy dress and jungle parties',
    tags: ['mask', 'mukhauta', 'lion', 'sher', 'fancy dress', 'annual day', 'jungle party'],
    build: () => {
      let mane = '';
      let inner = '';
      const cx = 97;
      const cy = 100;
      for (let i = 0; i < 20; i += 1) {
        const a = (i / 20) * Math.PI * 2;
        const rot = (a * 180) / Math.PI;
        mane += `<path transform="translate(${cx} ${cy}) rotate(${r2(rot)})" d="M-16 -60C-20 -84 -8 -94 0 -96C8 -94 20 -84 16 -60Z"/>`;
        inner += `<path transform="translate(${cx} ${cy}) rotate(${r2(rot)})" d="M-6 -66Q-7 -80 0 -87M6 -66Q7 -76 3 -82" fill="none"/>`;
      }
      const face =
        `<circle cx="51" cy="52" r="15"/><circle cx="143" cy="52" r="15"/><circle cx="51" cy="52" r="8"/><circle cx="143" cy="52" r="8"/>` +
        `<path d="M${cx} 34C140 34 162 66 160 102C158 140 130 166 ${cx} 166C64 166 36 140 34 102C32 66 54 34 ${cx} 34Z"/>` +
        P('M69 40Q76 54 74 62M97 36V58M125 40Q118 54 120 62') +
        P('M56 72Q68 62 82 72M112 72Q126 62 138 72') +
        P('M84 104C80 124 74 128 74 138C74 150 88 154 97 146C106 154 120 150 120 138C120 128 114 124 110 104') +
        P('M84 116Q97 108 110 116Q108 128 97 132Q86 128 84 116Z', 'fill="#000"') +
        P('M97 132V146M88 152Q97 160 106 152') +
        P('M70 136L42 130M70 142L44 146M124 136L152 130M124 142L150 146');
      const dots = [[82, 138], [86, 144], [80, 145], [112, 138], [108, 144], [114, 145]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="1" fill="#000"/>`).join('');
      const holes = '<ellipse cx="68" cy="90" rx="13" ry="10.5" stroke-dasharray="2.2 2"/><ellipse cx="126" cy="90" rx="13" ry="10.5" stroke-dasharray="2.2 2"/><circle cx="17" cy="100" r="2.5"/><circle cx="177" cy="100" r="2.5"/>';
      return make('a4', 'Lion mask', [
        bubble('ROAR', 54, 22, 22),
        t('I am the king of the jungle', 98, 13, 98, 17, FUN),
        t('Lion mask for plays and parties', 98, 23, 98, 12.5, { font: 'casual' }),
        mm(8, 40, 194, 200, gw(mane, 1) + gw(inner, 0.6) + gw(face, 1.1) + dots + gw(holes, 0.8), 'Lion mask', { locked: true }),
        tc('cut out', 64, 130, 24, 10.5, C),
        tc('cut out', 122, 130, 24, 10.5, C),
        ...['Colour the face\nand the mane.', 'Stick the page\non thin card.', 'Cut the outline\nand both eyes.', 'Tie elastic in the\ntwo side holes.'].flatMap((s, i) => [icon('ellipse', 14 + i * 47, 253, 10, 10, { fill: '', stroke: BLACK, strokeW: 0.8 }), tc(`${i + 1}`, 14 + i * 47, 258, 10, 15, BC), t(s, 26 + i * 47, 252, 35, 11.5, { lineHeight: 1.25 })]),
        t('Ask a grown-up to help with the eyes.', 14, 274, 182, 12.5, { ...C, font: 'casual' }),
      ]);
    },
  },
  {
    id: 'pro-fold-up-house',
    label: 'Fold-up paper house',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'A house with four walls and a roof, plus a tree, a dog and a car that stand up',
    tags: ['paper house', 'ghar', '3d model', 'cut and fold', 'school project', 'my town', 'craft'],
    build: () => {
      // walls: front 46, side 36, back 46, side 36, glue tab 9
      const h = 48;
      const top = 24;
      const xs = [1, 47, 83, 129, 165];
      const out = `M${xs[0]} ${top}L${xs[0] + 4} ${top - 8}H${xs[1] - 4}L${xs[1]} ${top}L${xs[1] + 18} ${top - 16}L${xs[2]} ${top}L${xs[2] + 4} ${top - 8}H${xs[3] - 4}L${xs[3]} ${top}L${xs[3] + 18} ${top - 16}L${xs[4]} ${top}L${xs[4] + 9} ${top + 4}V${top + h - 4}L${xs[4]} ${top + h}H${xs[0]}Z`;
      const folds = `M${xs[1]} ${top}V${top + h}M${xs[2]} ${top}V${top + h}M${xs[3]} ${top}V${top + h}M${xs[4]} ${top}V${top + h}M${xs[0]} ${top}H${xs[1]}M${xs[2]} ${top}H${xs[3]}`;
      const win = (x: number, y: number) => `<rect x="${x}" y="${y}" width="10" height="11"/>` + P(`M${x + 5} ${y}v11M${x} ${y + 5.5}h10M${x - 1.5} ${y + 12.6}h13`);
      const walls =
        `<rect x="18.5" y="46" width="11" height="26" rx="1"/><circle cx="27" cy="60" r="0.9"/>` + P('M17 46Q24 38 31 46') + win(5, 44) + win(33, 44) + P('M4 72v-7M8 72v-5M37 72v-6M41 72v-8') +
        `<circle cx="65" cy="25" r="5"/>` + P('M65 20v10M60 25h10') + win(60, 44) + P('M50 72q3 -8 6 0q3 -9 6 0M70 72q3 -9 6 0') +
        win(89, 44) + win(101, 44) + win(113, 44) + P('M88 60h36M92 60v12M100 60v12M108 60v12M116 60v12M124 60v12') +
        `<circle cx="147" cy="25" r="5"/>` + P('M147 20v10M142 25h10') + win(135, 44) + win(149, 44) + P('M132 72q3 -8 6 0M152 72q4 -11 8 0');
      let tiles = '';
      for (let r = 0; r < 6; r += 1) for (let c = 0; c < 9; c += 1) tiles += `M${r2(1 + c * 6.2)} ${r2(r < 3 ? 1 + r * 9 : 28.5 + (r - 3) * 9)}q3.1 7.5 6.2 0`;
      const stand = (x: number, y: number, p: string, w: number, s: number): El[] => [
        mm(x, y, w, s + 21, g(P(`M1 ${s + 4}V6Q1 1 6 1H${w - 6}Q${w - 1} 1 ${w - 1} 6V${s + 20}H1V${s + 4}`), 0.9) + g(P(`M1 ${s + 6}H${w - 1}`, 'stroke-dasharray="1.8 1.6"'), 0.5), 'Stand-up'),
        pic(p, x + (w - s) / 2, y + 3.5, s, 0.7),
        tc('fold back', x, y + s + 13, w, 10, C),
      ];
      return make('a4', 'Fold-up house', [
        t('My Paper House', 14, 9, 130, 31, FUN),
        t('Colour everything first. Cut thick lines, fold dotted lines.', 14, 25, 140, 13, { font: 'casual' }),
        scissors(180, 12, 14),
        mm(17, 30, 176, 76, g(P(out), 1) + g(P(folds, 'stroke-dasharray="1.8 1.6"'), 0.5) + gw(walls, 0.55), 'Walls', { locked: true }),
        t('1. WALLS   Fold into a box and glue the side tab inside.', 18, 108, 176, 12, B),
        mm(18, 120, 58, 57, g(P(tiles), 0.5) + g('<rect x="1" y="1" width="56" height="55"/>', 1) + g(P('M1 28.5H57', 'stroke-dasharray="1.8 1.6"'), 0.6), 'Roof', { locked: true }),
        t('2. ROOF   Fold in the middle. Glue it on the tabs on top of the walls.', 18, 180, 62, 12, { bold: true, lineHeight: 1.25 }),
        ...stand(90, 120, 'tree', 48, 42),
        ...stand(148, 120, 'car', 48, 42),
        ...stand(90, 196, 'dog', 34, 28),
        ...stand(132, 196, 'cat', 34, 28),
        t('3. FRIENDS   Fold the flap back so that they stand up.', 18, 206, 62, 12, { bold: true, lineHeight: 1.25 }),
        t('My house number is ______   on ____________________ Road.', 14, 256, 182, 15, FUNC),
        t('Print more pages and build a whole street with your friends!', 14, 270, 182, 13, { ...C, font: 'casual' }),
      ]);
    },
  },
  {
    id: 'pro-colour-bookmarks',
    label: 'Bookmarks to colour',
    category: 'Kids',
    audience: ['kids', 'student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Four tall bookmarks with patterns to colour: garden, night sky, cats and waves',
    tags: ['bookmark', 'colouring', 'reading', 'library', 'return gift', 'rang bharo'],
    build: () => {
      const W = 43;
      const H = 226;
      const frame = `<path d="M6 1H${W - 6}L${W - 1} 6V${H - 1}H1V6Z" stroke-width="1.1"/><circle cx="${W / 2}" cy="9" r="2.6"/>`;
      let vine = P(`M21.5 190C4 168 39 150 21.5 128C4 106 39 88 21.5 66C10 52 20 34 21.5 20`);
      for (const [x, y, rot] of [[12, 172, -60], [32, 160, 40], [33, 142, 110], [10, 112, -50], [33, 98, 50], [32, 80, 110], [11, 52, -50], [30, 40, 60]]) vine += `<path transform="translate(${x} ${y}) rotate(${rot})" d="M0 10C-8 4 -7 -6 0 -11C7 -6 8 4 0 10ZM0 10V-6M0 3L-3 -1M0 3L3 -1"/>`;
      const pics: [string, number, number, number][][] = [
        [['flower', 3, 130, 17], ['flower', 24, 110, 16], ['butterfly', 24, 20, 15], ['flower', 3, 66, 17], ['snail', 23, 176, 16]],
        [['moon', 8, 18, 27], ['rocket', 7, 112, 30], ['owl', 9, 166, 26]],
        [0, 1, 2, 3, 4].flatMap((i): [string, number, number, number][] => [['cat', i % 2 ? 11 : 3, 17 + i * 35.5, 29], [['fish', 'fish', 'ball', 'fish', 'cup'][i], i % 2 ? 2 : 29, 42 + i * 35.5, 12]]),
        [],
      ];
      const star = (x: number, y: number, s: number) => P(`M${x} ${y - s}L${x + s * 0.3} ${y - s * 0.3}L${x + s} ${y}L${x + s * 0.3} ${y + s * 0.3}L${x} ${y + s}L${x - s * 0.3} ${y + s * 0.3}L${x - s} ${y}L${x - s * 0.3} ${y - s * 0.3}Z`);
      const night = `<circle cx="28" cy="82" r="9"/><path d="M15 88Q28 98 42 76M15 88Q13 84 19.5 84M42 76Q41 73 36 77" fill="none"/>` + [[8, 56, 5], [32, 58, 4], [10, 76, 3.5], [8, 98, 4.5], [34, 102, 5], [6, 148, 4], [36, 148, 5], [21, 155, 4], [20, 54, 2.5]].map(([a, b, c]) => star(a, b, c)).join('') + P('M1 196Q12 188 21 195T42 192');
      let waves = '';
      for (let r = 13; r >= 0; r -= 1)
        for (let c = -1; c < 4; c += 1) {
          const x = 7.6 + c * 13.8 + (r % 2 ? 6.9 : 0);
          const y = 196 - r * 14;
          waves += [9, 6.2, 3.4].map((q) => `<circle cx="${r2(x)}" cy="${r2(y)}" r="${q}"/>`).join('');
        }
      const sea = `<defs><clipPath id="w"><path d="M1.5 17H${W - 1.5}V198H1.5Z"/></clipPath></defs><g clip-path="url(#w)">${waves}</g>` + P(`M1 198H${W - 1}M1 17H${W - 1}`);
      const art4 = [vine, night, '', sea];
      const words = ['Stop here,\nbloom here', 'One more\npage!', 'Do not\ndisturb. I am\nreading', 'Dive into\na story'];
      const els: El[] = [t('Four bookmarks to colour', 14, 9, 140, 24, FUN), t('Cut along the outline. Tie a ribbon through the hole.', 14, 21, 150, 12.5, { font: 'casual' }), scissors(180, 11, 14)];
      art4.forEach((a, i) => els.push(mm(12 + i * 47.6, 32, W, H, gw(frame + a, 0.55), 'Bookmark', { locked: true }), ...pics[i].map(([n, x, y, s]) => pic(n, 12 + i * 47.6 + x, 32 + y, s, 0.55)), tc(words[i], 13 + i * 47.6, 242, W - 2, 13, { ...FUNC, lineHeight: 1.15 })));
      els.push(t('This book belongs to ______________________      Class ________', 14, 270, 182, 13, FUNC));
      return make('a4', 'Bookmarks', els);
    },
  },
  {
    id: 'pro-mandala-colouring',
    label: 'Flower mandala',
    category: 'Kids',
    audience: ['kids', 'everyday', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'A large, calm mandala with sixteen-fold petals and matching corners to colour slowly',
    tags: ['mandala', 'colouring', 'relaxing', 'art therapy', 'rangoli', 'rang bharo', 'adults'],
    build: () => {
      const c = 97;
      const ring = (n: number, d: string, off = 0) => Array.from({ length: n }, (_, i) => `<g transform="translate(${c} ${c}) rotate(${r2((i * 360) / n + off)})">${d}</g>`).join('');
      const petal = (r1: number, r0: number, w: number) => `<path d="M0 ${-r0}C${-w} ${-(r0 + (r1 - r0) * 0.35)} ${-w * 0.8} ${-(r0 + (r1 - r0) * 0.75)} 0 ${-r1}C${w * 0.8} ${-(r0 + (r1 - r0) * 0.75)} ${w} ${-(r0 + (r1 - r0) * 0.35)} 0 ${-r0}Z"/>`;
      const circ = (r: number) => `<circle cx="${c}" cy="${c}" r="${r}"/>`;
      const body =
        ring(16, petal(95, 60, 17) + petal(88, 66, 9) + '<circle cx="0" cy="-80" r="2.2"/>', 11.25) +
        ring(16, petal(86, 54, 15) + petal(79, 60, 8) + '<path d="M0 -60V-72"/>') +
        circ(63) +
        ring(32, '<circle cx="0" cy="-59.4" r="2.8"/>') +
        circ(55.8) +
        ring(16, '<path d="M-10.6 -54.2Q-9 -44 0 -40Q9 -44 10.6 -54.2"/><path d="M-6.4 -54.7Q-5 -48 0 -45.4Q5 -48 6.4 -54.7"/>') +
        circ(41) +
        ring(8, petal(40, 14, 17) + petal(34, 18, 10) + '<circle cx="0" cy="-25" r="2.6"/>', 22.5) +
        ring(8, petal(37, 12, 13) + petal(30, 15, 7)) +
        circ(14.5) +
        ring(12, '<path d="M-3.4 -9.3Q-3 -13.6 0 -13.8Q3 -13.6 3.4 -9.3"/>') +
        circ(9) +
        ring(6, petal(8.4, 0, 4)) +
        circ(2);
      const corner = gw([40, 31, 22].map((r) => `<path d="M0 ${r}A${r} ${r} 0 0 0 ${r} 0"/>`).join('') + [11.25, 33.75, 56.25, 78.75].map((a) => `<g transform="rotate(${r2(a - 90)})"><path d="M31 0C33 -4.5 37 -4.5 39.4 0C37 4.5 33 4.5 31 0Z"/></g>`).join('').replace(/rotate\(-/g, 'rotate(') + [15, 45, 75].map((a) => `<g transform="rotate(${a})"><circle cx="26.5" cy="0" r="2.6"/></g>`).join('') + P('M0 14A14 14 0 0 0 14 0M0 22V0H22'), 0.6);
      return make('a4', 'Mandala', [
        box(8, 8, 194, 281, 1.1),
        mm(8, 8, 41, 41, corner, 'Corner'),
        mm(161, 8, 41, 41, `<g transform="translate(41 0) scale(-1 1)">${corner}</g>`, 'Corner'),
        mm(8, 248, 41, 41, `<g transform="translate(0 41) scale(1 -1)">${corner}</g>`, 'Corner'),
        mm(161, 248, 41, 41, `<g transform="translate(41 41) scale(-1 -1)">${corner}</g>`, 'Corner'),
        mm(8, 51.5, 194, 194, gw(body, 0.65), 'Mandala', { locked: true }),
        t('Breathe. Colour. Smile.', 55, 24, 100, 19, FUNC),
        t('Start from the middle and work outwards', 55, 34, 100, 11.5, C),
        t('Coloured by ____________________', 52, 262, 106, 13, FUNC),
      ]);
    },
  },
  {
    id: 'pro-diwali-colouring',
    label: 'Diwali colouring page',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'A big diya on a rangoli, with hanging lanterns and bubble letters to colour',
    tags: ['diwali', 'deepavali', 'diya', 'rangoli', 'colouring', 'festival', 'rang bharo'],
    build: () => {
      const petals = (n: number, r0: number, r1: number, w: number, off = 0) => Array.from({ length: n }, (_, i) => {
          const a = ((i * 360) / n + off) * (Math.PI / 180);
          const q = (x: number, y: number) => `${r2(97 + x * Math.cos(a) - y * Math.sin(a))} ${r2(42 + (x * Math.sin(a) + y * Math.cos(a)) * 0.42)}`;
          const mid = -(r0 + r1) / 2;
          return P(`M${q(0, -r0)}C${q(-w, mid)} ${q(-w * 0.6, -r1 * 0.92)} ${q(0, -r1)}C${q(w * 0.6, -r1 * 0.92)} ${q(w, mid)} ${q(0, -r0)}Z`);
        }).join('');
      const el = (r: number) => `<ellipse cx="97" cy="42" rx="${r}" ry="${r2(r * 0.42)}"/>`;
      const rangoli = petals(18, 60, 95, 17) + el(72) + petals(18, 50, 70, 11, 10) + el(54);
      const diya =
        P('M8 30C14 78 44 92 75 92C106 92 136 78 142 30C132 42 104 48 75 48C46 48 18 42 8 30Z') +
        P('M8 30C14 22 44 18 75 18C106 18 136 22 142 30C132 42 104 48 75 48C46 48 18 42 8 30Z') +
        P('M20 31C34 26 52 24 75 24C98 24 116 26 130 31C116 39 98 42 75 42C52 42 34 39 20 31Z') +
        P('M18 52Q75 74 132 52M26 64Q75 84 124 64') +
        Array.from({ length: 9 }, (_, i) => {
          const x = 28 + i * 11.75;
          const y = 59.5 + 7.5 * (1 - ((i - 4) / 4.6) ** 2);
          return `<circle cx="${r2(x)}" cy="${r2(y)}" r="3"/>`;
        }).join('') +
        P('M50 82l6 -6l6 6l6 -5l7 6l7 -6l6 5l6 -6l6 6');
      const flame = P('M40 92C14 74 18 46 40 2C62 46 66 74 40 92Z') + P('M40 88C26 74 28 54 40 30C52 54 54 74 40 88Z') + P('M40 84C34 76 35 68 40 58C45 68 46 76 40 84Z');
      const lantern = P('M20 0V12M12 12H28L36 26V44L28 58H12L4 44V26ZM4 26H36M4 44H36M12 12L16 26V44L12 58M28 12L24 26V44L28 58') + P('M20 30l4 5l-4 5l-4 -5Z') + P('M12 58l-3 16M16 58l-1.5 20M20 58v22M24 58l1.5 20M28 58l3 16');
      const spark = (x: number, y: number, s: number) => P(Array.from({ length: 8 }, (_, i) => `M${r2(x + Math.cos((i * Math.PI) / 4) * s * 0.35)} ${r2(y + Math.sin((i * Math.PI) / 4) * s * 0.35)}L${r2(x + Math.cos((i * Math.PI) / 4) * s)} ${r2(y + Math.sin((i * Math.PI) / 4) * s)}`).join(''));
      return make('a4', 'Diwali colouring', [
        rbox(8, 8, 194, 281, 6, 1.3),
        bubble('HAPPY DIWALI', 105, 29, 19),
        mm(14, 42, 40, 84, gw(lantern, 0.75), 'Lantern'),
        mm(156, 42, 40, 84, gw(lantern, 0.75), 'Lantern'),
        mm(65, 58, 80, 94, gw(flame, 0.9), 'Flame'),
        mm(0, 0, 210, 297, g([[62, 62, 7], [148, 62, 7], [70, 88, 4], [140, 88, 4], [34, 142, 7], [176, 142, 7], [58, 122, 5], [152, 122, 5], [22, 166, 5], [188, 166, 5]].map(([a, b, c]) => spark(a, b, c)).join(''), 0.8), 'Sparkles'),
        mm(8, 174, 194, 84, gw(rangoli, 0.7), 'Rangoli'),
        mm(30, 130, 150, 94, gw(diya, 0.9), 'Diya', { locked: true }),
        t('Name ____________________          Class __________', 20, 270, 170, 13, FUNC),
      ]);
    },
  },
  {
    id: 'pro-peacock-colouring',
    label: 'Dancing peacock',
    category: 'Kids',
    audience: ['kids', 'teacher', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'India’s national bird with its feathers open in the rain, drawn large for colouring',
    tags: ['peacock', 'mor', 'national bird', 'colouring', 'rang bharo', 'bird', 'rain'],
    build: () => {
      let f = '';
      const fan = (n: number, spread: number, k: number) => {
        for (let i = 0; i < n; i += 1) {
          const a = -spread + (i * spread * 2) / (n - 1);
          const q = (a * Math.PI) / 180;
          const len = r2(k / Math.hypot(Math.cos(q) / 152, Math.sin(q) / 93));
          const s = r2((len / 152) ** 0.75);
          f += `<g transform="translate(97 168) rotate(${r2(a)})"><path d="M0 -30V${-(len - 32 * s)}"/><path d="M0 ${-len}C${-15 * s} ${-len + 4} ${-15 * s} ${-len + 26 * s} 0 ${-len + 36 * s}C${15 * s} ${-len + 26 * s} ${15 * s} ${-len + 4} 0 ${-len}Z"/><path d="M0 ${-len + 6 * s}C${-9 * s} ${-len + 9 * s} ${-9 * s} ${-len + 22 * s} 0 ${-len + 27 * s}C${9 * s} ${-len + 22 * s} ${9 * s} ${-len + 9 * s} 0 ${-len + 6 * s}Z"/><path d="M0 ${-len + 12 * s}C${-4.5 * s} ${-len + 12 * s} ${-5 * s} ${-len + 19 * s} 0 ${-len + 22 * s}C${5 * s} ${-len + 19 * s} ${4.5 * s} ${-len + 12 * s} 0 ${-len + 12 * s}Z"/></g>`;
        }
      };
      fan(13, 86, 1);
      fan(12, 80, 0.77);
      fan(11, 74, 0.56);
      const body =
        P('M97 66C106 66 112 72 111 80C110 92 104 98 106 112C108 124 122 134 122 156C122 180 110 194 97 194C84 194 72 180 72 156C72 134 86 124 88 112C90 98 84 92 83 80C82 72 88 66 97 66Z') +
        P('M97 86l-4.5 -6h9Z') +
        '<circle cx="91" cy="77" r="2.4"/><circle cx="103" cy="77" r="2.4"/><circle cx="91" cy="77" r="1" fill="#000"/><circle cx="103" cy="77" r="1" fill="#000"/>' +
        P('M97 66V52M93 67L87 54M101 67L107 54') +
        '<circle cx="97" cy="50" r="2.6"/><circle cx="86" cy="52" r="2.6"/><circle cx="108" cy="52" r="2.6"/>' +
        [0, 1, 2, 3].map((r) => Array.from({ length: 3 + (r % 2) }, (_, i) => `M${r2(97 - (3 + (r % 2)) * 4.5 + i * 9)} ${134 + r * 11}q4.5 8 9 0`).join('')).map((d) => P(d)).join('') +
        P('M76 142C66 150 64 168 74 180C82 172 84 156 80 144ZM118 142C128 150 130 168 120 180C112 172 110 156 114 144Z') +
        P('M90 193V208M84 212L90 206L96 212M90 206V213M104 193V208M98 212L104 206L110 212M104 206V213');
      const drops = [[18, 22], [44, 12], [150, 12], [176, 22], [12, 52], [182, 52], [70, 6], [124, 6]].map(([a, b]) => P(`M${a} ${b}c-4 6 -3 9 0 9s4 -3 0 -9Z`)).join('');
      const ground = P('M4 214Q50 204 97 214T190 212') + [14, 34, 54, 140, 160, 178].map((x) => P(`M${x} 211l-3 -8M${x} 211v-10M${x} 211l3 -8`)).join('');
      return make('a4', 'Peacock colouring', [
        rbox(8, 8, 194, 281, 6, 1.3),
        t('मोर  ·  PEACOCK', 14, 14, 182, 26, BC),
        mm(8, 34, 194, 222, gw(f + body, 0.65) + gw(drops + ground, 0.7), 'Peacock', { locked: true }),
        t('The peacock is our national bird. It dances when the clouds come.', 14, 260, 182, 13, FUNC),
        t('Coloured by ______________________        Class ________', 14, 273, 182, 13, FUNC),
      ]);
    },
  },
  {
    id: 'pro-under-the-sea',
    label: 'Under the sea colouring',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'A busy sea bed to colour, with a count-and-write game along the bottom',
    tags: ['sea', 'samudra', 'fish', 'colouring', 'counting', 'octopus', 'animals'],
    build: () => {
      const weed = (x: number, h: number) => P(`M${x} 158C${x - 8} ${158 - h * 0.3} ${x + 8} ${158 - h * 0.6} ${x} ${158 - h}C${x + 14} ${158 - h * 0.6} ${x} ${158 - h * 0.3} ${x + 8} 158Z`);
      const coral = (x: number) => P(`M${x} 158V136M${x} 146Q${x - 11} 146 ${x - 11} 132M${x} 142Q${x + 12} 142 ${x + 12} 126M${x} 136Q${x - 5} 130 ${x - 4} 120M${x} 136Q${x + 5} 132 ${x + 4} 122`, 'stroke-width="3.6"') + P(`M${x} 158V136M${x} 146Q${x - 11} 146 ${x - 11} 132M${x} 142Q${x + 12} 142 ${x + 12} 126M${x} 136Q${x - 5} 130 ${x - 4} 120M${x} 136Q${x + 5} 132 ${x + 4} 122`, 'stroke="#fff" stroke-width="2.2"');
      const q = (n: string, x: number, y: number, s: number) => pic(n, 8.5 + x, 8.5 + y, s, 0.7);
      const bubbles = [[40, 60, 3], [46, 50, 2], [42, 42, 4], [150, 44, 3], [156, 34, 2.2], [190, 88, 3], [187, 80, 2], [192, 72, 4], [96, 92, 2.5], [100, 84, 1.8], [262, 40, 3]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('');
      const scene =
        gw(weed(14, 76) + weed(30, 52) + weed(244, 84) + weed(262, 60), 0.7) +
        gw(coral(82) + coral(206), 0.7) +
        gw(P('M1 158Q40 146 90 156T180 154T279 156V159Q279 163 274 163H6Q1 163 1 159Z', 'stroke="none"') + P('M1 158Q40 146 90 156T180 154T279 156'), 0.8) +
        gw(bubbles, 0.6);
      const animals = [q('octopus', 114, 66, 58), q('fish', 46, 62, 38), q('fish', 168, 22, 34), q('fish', 196, 92, 28), q('fish', 62, 20, 26), q('turtle', 204, 32, 48), q('crab', 34, 120, 34), q('crab', 168, 124, 30), q('starfish', 100, 132, 22), q('starfish', 216, 134, 20), q('starfish', 146, 134, 18)];
      const count = ['fish', 'crab', 'starfish', 'octopus', 'turtle'];
      return make('a4-land', 'Under the sea', [
        rbox(8, 8, 281, 165, 6, 1.3),
        mm(8.5, 8.5, 280, 164, scene, 'Sea', { locked: true }),
        ...animals,
        bubble('UNDER THE SEA', 105, 21, 13),
        t('Count and\nwrite', 10, 180, 36, 16, FUN),
        ...count.flatMap((n, i) => [pic(n, 50 + i * 48, 177, 23, 0.7), rbox(76 + i * 48, 181, 15, 15, 2, 0.9)]),
      ]);
    },
  },
  {
    id: 'pro-make-a-clock',
    label: 'Make your own clock',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Large clock face with minutes, two hands to cut out and eight times of the day to show',
    tags: ['clock', 'ghadi', 'time', 'samay', 'learn to tell time', 'class 1', 'class 2', 'craft'],
    build: () => {
      const c = 86;
      let ticks = '';
      for (let i = 0; i < 60; i += 1) {
        const a = (i * Math.PI) / 30;
        const r = i % 5 ? 77.5 : 75;
        ticks += `<path d="M${r2(c + Math.sin(a) * 80)} ${r2(c - Math.cos(a) * 80)}L${r2(c + Math.sin(a) * r)} ${r2(c - Math.cos(a) * r)}" stroke-width="${i % 5 ? 0.5 : 1.3}"/>`;
      }
      const els: El[] = [
        t('My First Clock', 14, 9, 120, 31, FUN),
        t('Cut out the hands. Join them in the middle with a paper pin.', 14, 25, 150, 12.5, { font: 'casual' }),
        mm(14, 36, 172, 172, g(`<circle cx="86" cy="86" r="85"/>`, 1.6) + g(`<circle cx="86" cy="86" r="80"/>` + ticks, 0.6) + g('<circle cx="86" cy="86" r="52"/>', 0.45) + `<circle cx="86" cy="86" r="2.2"/>`, 'Clock face', { locked: true }),
      ];
      for (let i = 1; i <= 12; i += 1) {
        const a = (i * Math.PI) / 6;
        els.push(tc(`${i}`, 100 + Math.sin(a) * 63 - 14, 122 - Math.cos(a) * 63, 28, 40, FUNC), tc(i === 12 ? '00' : `${i * 5}`.padStart(2, '0'), 100 + Math.sin(a) * 46 - 8, 122 - Math.cos(a) * 46, 16, 12, C));
      }
      els.push(pic('sun', 88, 92, 24, 0.7), pic('moon', 88, 133, 24, 0.7));
      // hands
      els.push(
        mm(14, 214, 90, 16, gw('<path d="M9 2A6 6 0 0 0 9 14H72L88 8L72 2Z"/><circle cx="9" cy="8" r="1.6"/>', 1), 'Minute hand'),
        mm(112, 214, 66, 16, gw('<path d="M9 1A7 7 0 0 0 9 15H42L64 8L42 1Z"/><circle cx="9" cy="8" r="1.6"/>', 1), 'Hour hand'),
        tc('MINUTE HAND (long)', 28, 222, 60, 11.5, B),
        tc('HOUR (short)', 125, 222, 38, 11.5, B),
        scissors(183, 215, 13),
        hline(14, 234, 182, 0.5),
        t('Show me on your clock', 14, 238, 120, 16, FUN),
      );
      [['7:00', 'School bus'], ['9:30', 'Maths'], ['11:15', 'Tiffin'], ['1:45', 'Home time'], ['4:00', 'Milk'], ['5:30', 'Play'], ['8:15', 'Dinner'], ['9:00', 'Good night']].forEach(([a, b], i) => {
        const x = 14 + (i % 4) * 46;
        const y = 248 + Math.floor(i / 4) * 18;
        els.push(rbox(x, y, 44, 15, 3, 0.7), tc(a, x + 2, y + 7.5, 17, 15, B), tc(b, x + 19, y + 7.5, 24, 10.5));
      });
      return make('a4', 'Make a clock', els);
    },
  },
  {
    id: 'pro-what-is-the-time',
    label: 'What is the time?',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Twelve clocks to read, from o’clock to quarter past, with the answers printed upside down',
    tags: ['time worksheet', 'clock', 'ghadi dekho', 'class 2', 'maths', 'worksheet'],
    build: () => {
      const times: [number, number][] = [[3, 0], [7, 0], [10, 0], [1, 30], [6, 30], [8, 30], [4, 15], [9, 15], [12, 15], [2, 45], [5, 45], [11, 45]];
      const els: El[] = [t('What is the time?', 14, 9, 150, 30, FUN), ...nameRow(25), t('Look at the short hand first. Write the time under each clock.', 14, 35, 182, 12.5, { font: 'casual' })];
      const heads = ['o’clock', 'half past', 'quarter past', 'quarter to'];
      times.forEach(([h, m], i) => {
        const x = 30 + (i % 3) * 57;
        const row = Math.floor(i / 3);
        const y = 45 + row * 58;
        const hand = (deg: number, len: number, sw: number) => `<path d="M23 23L${r2(23 + Math.sin((deg * Math.PI) / 180) * len)} ${r2(23 - Math.cos((deg * Math.PI) / 180) * len)}" stroke-width="${sw}"/>`;
        let marks = '';
        for (let k = 0; k < 12; k += 1) {
          const a = (k * Math.PI) / 6;
          marks += `<path d="M${r2(23 + Math.sin(a) * 21.8)} ${r2(23 - Math.cos(a) * 21.8)}L${r2(23 + Math.sin(a) * 20)} ${r2(23 - Math.cos(a) * 20)}"/>${glyphs(`${k || 12}`, 23 + Math.sin(a) * 16.6, 23 - Math.cos(a) * 16.6, 3.6)}`;
        }
        els.push(mm(x, y, 46, 46, g('<circle cx="23" cy="23" r="22"/>', 1.1) + g(marks, 0.5) + g(hand(m * 6, 12.6, 0.9) + hand(h * 30 + m / 2, 8, 1.9), 1) + '<circle cx="23" cy="23" r="1.4"/>', 'Clock'), hline(x + 4, y + 54, 17, 0.5), tc(':', x + 21, y + 51.5, 4, 15, BC), hline(x + 25, y + 54, 17, 0.5));
        if (i % 3 === 0) els.push(tc(heads[row], 2, y + 23, 40, 12.5, { ...FUNC, rot: -90 }));
      });
      els.push(t('Answers: ' + times.map(([h, m], i) => `${i + 1}) ${h}:${`${m}`.padStart(2, '0')}`).join('  '), 14, 280, 182, 9.5, { align: 'center', rot: 180, h: 5 }));
      return make('a4', 'What is the time', els);
    },
  },
  {
    id: 'pro-indian-money-counting',
    label: 'Counting rupees',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Add up the play coins in six purses, then decide what each child can buy',
    tags: ['money', 'rupees', 'paise', 'paisa ginna', 'maths worksheet', 'class 1', 'class 2', 'coins'],
    build: () => {
      const purses: [string, number[]][] = [['Aarav', [5, 2, 1]], ['Diya', [10, 5, 1]], ['Kabir', [10, 10, 2]], ['Meher', [5, 5, 2, 2]], ['Ishaan', [20, 5, 1, 1]], ['Anvi', [20, 10, 5]]];
      const els: El[] = [t('How much money?', 14, 9, 150, 30, FUN), ...nameRow(25), t('Add the coins in each purse. Write the total in the box.', 14, 35, 182, 13, { font: 'casual' })];
      const radius: Record<number, number> = { 1: 7.5, 2: 8.3, 5: 7.8, 10: 9.2, 20: 9.8 };
      purses.forEach(([n, coins], i) => {
        const x = 14 + (i % 2) * 93;
        const y = 45 + Math.floor(i / 2) * 51;
        els.push(mm(x, y, 89, 47, gw(P('M6 12Q2 46 12 46H77Q87 46 83 12Z') + P('M4 12Q44 5 85 12Q44 19 4 12Z') + '<circle cx="42" cy="4.2" r="2.4"/><circle cx="47" cy="4.2" r="2.4"/>', 0.9), 'Purse'));
        const total = coins.reduce((a, c) => a + radius[c] * 2 + 1, -1);
        let cx = x + 44.5 - total / 2;
        for (const c of coins) {
          const r = radius[c];
          els.push(mm(cx, y + 26 - r, r * 2, r * 2, gw(`<circle cx="${r}" cy="${r}" r="${r - 0.5}"/>`, 0.9) + g(`<circle cx="${r}" cy="${r}" r="${r - 1.7}"/>`, 0.4), 'Coin'), tc(`₹${c}`, cx, y + 26, r * 2, 14, BC));
          cx += r * 2 + 1;
        }
        els.push(tc(n, x + 12, y + 40.5, 36, 13, FUN), tc('₹', x + 48, y + 40.5, 7, 14, BC), rbox(x + 55, y + 36.5, 20, 8, 1.5, 0.7));
      });
      els.push(hline(14, 200, 182, 1), t('The toy shop', 14, 203, 90, 18, FUN));
      const shop: [string, number][] = [['ball', 15], ['kite', 8], ['book', 30], ['balloon', 5], ['icecream', 20]];
      shop.forEach(([p, cost], i) => els.push(pic(p, 18 + i * 37, 213, 24, 0.7), rbox(17 + i * 37, 238, 26, 9, 2, 0.8), tc(`₹${cost}`, 17 + i * 37, 242.5, 26, 15, BC)));
      els.push(...['Who can buy the kite and have no money left?  ____________________', 'Diya buys the ball. How much is left?  ₹ ________', 'Who has enough money for the book?  ____________________'].map((s, i) => t(`${i + 1}.  ${s}`, 14, 251 + i * 8.5, 182, 12.5)));
      const sum = (c: number[]) => c.reduce((a, b) => a + b, 0);
      els.push(t(`Answers: ${purses.map(([n, c]) => `${n} ₹${sum(c)}`).join(', ')}.  1. Aarav  2. ₹1  3. Anvi`, 14, 280, 182, 9.5, { align: 'center', rot: 180, h: 5 }));
      return make('a4', 'Counting rupees', els);
    },
  },
  {
    id: 'pro-shapes-trace',
    label: 'Shapes: look and trace',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Nine shapes with English and Hindi names, dotted outlines to trace and sides to count',
    tags: ['shapes', 'aakar', 'aakriti', 'tracing', 'nursery', 'lkg', 'ukg', 'geometry'],
    build: () => {
      const poly = (n: number, r: number, off = -90) => `M${Array.from({ length: n }, (_, i) => `${r2(15 + r * Math.cos(((i * 360) / n + off) * (Math.PI / 180)))} ${r2(15 + r * Math.sin(((i * 360) / n + off) * (Math.PI / 180)))}`).join('L')}Z`;
      const star = `M${Array.from({ length: 10 }, (_, i) => `${r2(15 + (i % 2 ? 5.7 : 14) * Math.cos((i * 36 - 90) * (Math.PI / 180)))} ${r2(15.8 + (i % 2 ? 5.7 : 14) * Math.sin((i * 36 - 90) * (Math.PI / 180)))}`).join('L')}Z`;
      const shapes: [string, string, string, string][] = [
        ['Circle', 'वृत्त', 'M15 2A13 13 0 1 1 14.99 2Z', 'no corners'],
        ['Triangle', 'त्रिभुज', poly(3, 14.5), '___ sides'],
        ['Square', 'वर्ग', 'M3 3H27V27H3Z', '___ sides'],
        ['Rectangle', 'आयत', 'M1 7H29V23H1Z', '___ sides'],
        ['Oval', 'अंडाकार', 'M15 5A13.5 10 0 1 1 14.99 5Z', 'no corners'],
        ['Rhombus', 'समचतुर्भुज', 'M15 1L26 15L15 29L4 15Z', '___ sides'],
        ['Pentagon', 'पंचभुज', poly(5, 14), '___ sides'],
        ['Hexagon', 'षट्भुज', poly(6, 14), '___ sides'],
        ['Star', 'तारा', star, '___ points'],
      ];
      const els: El[] = [t('Shapes', 14, 9, 80, 34, FUN), t('आकार', 72, 9, 60, 30, B), ...nameRow(28), t('Trace each dotted shape. Count and write.', 14, 38, 182, 13, { font: 'casual' })];
      shapes.forEach(([en, hi, d, s], i) => {
        const x = 12 + (i % 3) * 63;
        const y = 48 + Math.floor(i / 3) * 74;
        els.push(rbox(x, y, 60, 71, 4, 0.8), mm(x + 2, y + 4, 27, 27, `<g transform="scale(0.9)">${g(P(d), 1.3)}</g>`, en), mm(x + 30, y + 4, 27, 27, `<g transform="scale(0.9)">${g(P(d, 'stroke-dasharray="0.01 2.1"'), 1.2)}</g>`, `${en} to trace`), t(en, x, y + 35, 60, 17, FUNC), t(hi, x, y + 43.5, 60, 17, BC), t(s, x, y + 56, 60, 13, C));
      });
      els.push(t('Something round: ______________      Something square: ______________', 14, 275, 182, 12.5, { ...C, font: 'casual' }));
      return make('a4', 'Shapes', els);
    },
  },
  {
    id: 'pro-picture-addition',
    label: 'Add with pictures',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Seven picture sums up to ten: count each group, write the numbers and add',
    tags: ['addition', 'jod', 'plus', 'maths worksheet', 'counting', 'ukg', 'class 1'],
    build: () => {
      const sums: [string, number, number][] = [['apple', 2, 1], ['fish', 3, 2], ['balloon', 4, 2], ['chick', 1, 4], ['car', 3, 3], ['star', 5, 2], ['mango', 4, 4]];
      const els: El[] = [t('Count and add', 14, 9, 120, 32, FUN), t('जोड़', 150, 9, 46, 30, { ...B, align: 'right' }), ...nameRow(27)];
      sums.forEach(([p, a, b], i) => {
        const y = 39 + i * 33;
        const group = (n: number, x: number) => {
          const cols = n > 3 ? Math.ceil(n / 2) : n;
          const s = n > 2 ? (n > 3 ? 13 : 15) : 17;
          return Array.from({ length: n }, (_, k) => pic(p, x + 27 - (cols * (s + 1)) / 2 + (k % cols) * (s + 1), y + (n > 3 ? 2.5 + Math.floor(k / cols) * 14 : 8), s, 0.6));
        };
        els.push(rbox(14, y, 54, 31, 4, 0.7), ...group(a, 14), tc('+', 68, y + 15.5, 11, 30, BC), rbox(79, y, 54, 31, 4, 0.7), ...group(b, 79), ...[139, 161, 183].flatMap((x, k) => [rbox(x, y + 9, 13, 13, 2, 0.8), ...(k < 2 ? [tc(k ? '=' : '+', x + 13, y + 15.5, 9, 18, BC)] : [])]));
      });
      els.push(t(`Answers: ${sums.map(([, a, b]) => `${a}+${b}=${a + b}`).join('   ')}`, 14, 279, 182, 9.5, { align: 'center', rot: 180, h: 5 }));
      return make('a4', 'Picture addition', els);
    },
  },
  {
    id: 'pro-colour-by-sums',
    label: 'Colour by sums',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Solve 120 small sums and colour each square by its answer to find the secret picture',
    tags: ['colour by number', 'sums', 'mystery picture', 'addition', 'subtraction', 'rang bharo', 'maths'],
    build: () => {
      const map = ['BBBBBBBBBBBB', 'BBBBOOOBBBBB', 'BBBOOYOOBBOB', 'BBOOOYOOOOOB', 'BOKOOYOYOOOB', 'BOOOOYOYOOOB', 'BBOOOYOOOOOB', 'BBBOOYOOBBOB', 'BBBBOOOBBBBB', 'BBBBBBBBBBBB'];
      const value: Record<string, number> = { B: 10, O: 7, Y: 5, K: 9 };
      const rnd = rng(4711);
      const u = 15.2;
      const els: El[] = [t('Secret picture', 14, 9, 130, 32, FUN), t('Do the sum in each square. Then colour the square. What do you see?', 14, 25, 182, 13, { font: 'casual' })];
      [['5', 'yellow'], ['7', 'orange'], ['9', 'black'], ['10', 'blue']].forEach(([n, c], i) => els.push(rbox(14 + i * 46.5, 35, 42, 14, 3, 0.9), tc(n, 16 + i * 46.5, 42, 14, 20, FUNC), tc(c, 31 + i * 46.5, 42, 24, 14, FUN)));
      let lines = '';
      for (let i = 1; i < 12; i += 1) lines += `M${r2(i * u)} 0V${10 * u}`;
      for (let i = 1; i < 10; i += 1) lines += `M0 ${r2(i * u)}H${r2(12 * u)}`;
      const x0 = 105 - 6 * u;
      const y0 = 56;
      els.push(mm(x0, y0, 12 * u, 10 * u, g(P(lines), 0.45), 'Squares', { locked: true }), box(x0 - 0.6, y0 - 0.6, 12 * u + 1.2, 10 * u + 1.2, 1.3));
      // one text a column keeps the sheet light to edit
      const pitch = u / (12.5 * 0.3528);
      for (let c = 0; c < 12; c += 1) {
        const col = map.map((row) => {
          const v = value[row[c]];
          if (rnd() < 0.3) {
            const b = 1 + Math.floor(rnd() * 5);
            return `${v + b}–${b}`;
          }
          const a = 1 + Math.floor(rnd() * (v - 1));
          return `${a}+${v - a}`;
        });
        els.push(tc(col.join('\n'), x0 + c * u, y0 + 5 * u, u, 12.5, { ...C, lineHeight: pitch }));
      }
      els.push(t('I can see a ____________________', 14, 220, 182, 17, FUNC), hline(14, 234, 182, 0.5), t('Now make two sums of your own for each number', 14, 238, 182, 14, FUN));
      [5, 7, 9, 10].forEach((n, i) => els.push(rbox(14 + i * 46.5, 248, 42, 30, 3, 0.8), tc(`___ + ___ = ${n}`, 15 + i * 46.5, 256, 40, 13, C), tc(`___ – ___ = ${n}`, 15 + i * 46.5, 269, 40, 13, C)));
      return make('a4', 'Colour by sums', els);
    },
  },
  {
    id: 'pro-hindi-varnamala',
    label: 'Hindi varnamala chart',
    category: 'Kids',
    audience: ['kids', 'teacher', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'All 49 letters on one wall chart, swar and vyanjan, each with a word a child knows',
    tags: ['varnamala', 'hindi letters', 'swar', 'vyanjan', 'हिंदी वर्णमाला', 'ka kha ga', 'wall chart', 'nursery'],
    build: () => {
      const words = 'अ अनार,आ आम,इ इमली,ई ईख,उ उल्लू,ऊ ऊन,ऋ ऋषि,ए एड़ी,ऐ ऐनक,ओ ओखली,औ औरत,अं अंगूर,अः प्रातः,क कमल,ख खरगोश,ग गमला,घ घर,ङ गङ्गा,च चम्मच,छ छाता,ज जहाज़,झ झंडा,ञ चञ्चल,ट टमाटर,ठ ठेला,ड डमरू,ढ ढोलक,ण बाण,त तरबूज़,थ थाली,द दवात,ध धनुष,न नल,प पतंग,फ फल,ब बतख,भ भालू,म मछली,य यज्ञ,र रथ,ल लड्डू,व वन,श शेर,ष षट्कोण,स सेब,ह हाथी,क्ष क्षमा,त्र त्रिशूल,ज्ञ ज्ञानी'.split(',').map((s) => s.split(' '));
      const els: El[] = [t('हिंदी वर्णमाला', 14, 8, 130, 34, B), t('स्वर 13   ·   व्यंजन 36', 120, 13, 76, 15, { align: 'right', bold: true })];
      words.forEach(([letter, word], i) => {
        const x = 12 + (i % 7) * 26.6;
        const y = 28 + Math.floor(i / 7) * 36.2;
        els.push(rbox(x + 0.6, y + 0.6, 25.4, 35.2, 3, i < 13 ? 1.5 : 0.6), tc(letter, x, y + 14, 26.6, 42, BC), tc(word, x, y + 29.5, 26.6, 14.5, C));
      });
      els.push(t('मोटे घेरे वाले अक्षर स्वर हैं।', 14, 283, 182, 10.5, C));
      return make('a4', 'Hindi varnamala', els);
    },
  },
  {
    id: 'pro-hindi-picture-cards',
    label: 'Hindi picture cards',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Twenty-four cut-out cards: big letter, picture to colour and Hindi word, on two sheets',
    tags: ['hindi flash cards', 'chitra card', 'flashcards', 'हिंदी', 'matra', 'nursery', 'ukg'],
    build: () => {
      const all: [string, string, string][] = [['grapes', 'अं', 'अंगूर'], ['mango', 'आ', 'आम'], ['owl', 'उ', 'उल्लू'], ['banana', 'के', 'केला'], ['rabbit', 'ख', 'खरगोश'], ['cow', 'गा', 'गाय'], ['house', 'घ', 'घर'], ['moon', 'चाँ', 'चाँद'], ['umbrella', 'छा', 'छाता'], ['tomato', 'ट', 'टमाटर'], ['drum', 'ढो', 'ढोल'], ['butterfly', 'ति', 'तितली'], ['diya', 'दी', 'दीया'], ['tap', 'न', 'नल'], ['kite', 'प', 'पतंग'], ['flower', 'फू', 'फूल'], ['duck', 'ब', 'बतख'], ['fish', 'म', 'मछली'], ['train', 'रे', 'रेल'], ['lion', 'शे', 'शेर'], ['apple', 'से', 'सेब'], ['sun', 'सू', 'सूरज'], ['elephant', 'हा', 'हाथी'], ['book', 'कि', 'किताब']];
      const sheet = (from: number): El[] => {
        const els: El[] = [mm(10, 10, 190, 277, g(P('M63.33 0V277M126.67 0V277M0 69.25H190M0 138.5H190M0 207.75H190', 'stroke-dasharray="3 2"'), 0.5) + g('<rect x="0.4" y="0.4" width="189.2" height="276.2"/>', 0.8), 'Cutting lines', { locked: true }), scissors(8, 76.6, 8)];
        all.slice(from, from + 12).forEach(([p, l, w], i) => {
          const x = 10 + (i % 3) * 63.33;
          const y = 10 + Math.floor(i / 3) * 69.25;
          els.push(tc(l, x + 3, y + 12, 22, 34, B), pic(p, x + 18, y + 11, 38, 0.8), tc(w, x, y + 59, 63.3, 26, BC));
        });
        return els;
      };
      return makePages('a4', 'Hindi picture cards', [sheet(0), sheet(12)]);
    },
  },
  {
    id: 'pro-hindi-barakhadi',
    label: 'Hindi barakhadi chart',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Full ka–kaa–ki chart for 33 consonants with matra names, over two clear pages',
    tags: ['barakhadi', 'barahkhadi', 'बारहखड़ी', 'matra', 'hindi reading', 'ka kaa ki kee', 'class 1'],
    build: () => {
      const matra = ['', 'ा', 'ि', 'ी', 'ु', 'ू', 'े', 'ै', 'ो', 'ौ', 'ं', 'ः'];
      const swar = ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ए', 'ऐ', 'ओ', 'औ', 'अं', 'अः'];
      const cons = 'क ख ग घ च छ ज झ ट ठ ड ढ त थ द ध न प फ ब भ म य र ल व श ष स ह क्ष त्र ज्ञ'.split(' ');
      const w = 186 / 12;
      const row = 13.9;
      const sheet = (list: string[], n: number): El[] => {
        const els: El[] = [t('बारहखड़ी', 12, 8, 90, 30, B), t(`पृष्ठ ${n} / 2`, 150, 13, 48, 12, { align: 'right' }), fill(12, 25, 186, 13, BLACK, { radius: 2 })];
        swar.forEach((s, c) => els.push(tc(s, 12 + c * w, 31.5, w, 18, { ...BC, color: WHITE })));
        let lines = '';
        for (let r = 1; r <= list.length; r += 1) lines += `M0 ${r2(r * row)}H186`;
        for (let c = 1; c < 12; c += 1) lines += `M${r2(c * w)} 0V${r2(list.length * row)}`;
        els.push(mm(12, 38, 186, list.length * row + 0.6, g(P(lines), 0.4), 'Lines', { locked: true }));
        matra.forEach((m, c) => els.push(tc(list.map((k) => k + m).join('\n'), 12 + c * w, 38 + (list.length * row) / 2, w, 20, { align: 'center', bold: c === 0, lineHeight: row / (20 * 0.3528) })));
        return els;
      };
      const second = sheet(cons.slice(17), 2);
      const y = 38 + 16 * row + 5;
      second.push(t('पढ़ो और बोलो:', 12, y + 1, 40, 15, B), t('काका, नानी, चूहा, मोती, पौधा, कौआ, सेब, मैना', 54, y + 1, 144, 15), t('आज मैंने ________ पढ़ा।', 12, y + 12, 186, 14));
      return makePages('a4', 'Hindi barakhadi', [sheet(cons.slice(0, 17), 1), second]);
    },
  },
  {
    id: 'pro-times-tables-poster',
    label: 'Tables 2 to 20 poster',
    category: 'Kids',
    audience: ['kids', 'student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Pahade on two wall pages: 2 to 10 in big type, then 11 to 20, with a tick for each one learnt',
    tags: ['tables', 'pahade', 'pahada', 'multiplication', 'maths chart', 'class 3', 'wall chart'],
    build: () => {
      const col = (n: number, x: number, y: number, w: number, h: number, size: number): El[] => {
        const lh = (h - 16) / 10 / (size * 0.3528);
        const ten = Array.from({ length: 10 }, (_, i) => i + 1);
        return [
          rbox(x, y, w, h, 4, 0.8),
          fill(x, y, w, 12.5, BLACK, { radius: 4 }),
          fill(x, y + 7, w, 5.5, BLACK),
          tc(`${n}`, x + 4, y + 6.3, w - 22, 22, { ...B, color: WHITE }),
          rbox(x + w - 11, y + 2.8, 7, 7, 1.2, 0.8, { fill: WHITE }),
          tc(ten.map((k) => `${n} × ${k}`).join('\n'), x + 2, y + 13.5 + (h - 16) / 2, w * 0.52, size, { align: 'right', lineHeight: lh }),
          tc(ten.map(() => '=').join('\n'), x + 2 + w * 0.52, y + 13.5 + (h - 16) / 2, 6, size, { align: 'center', lineHeight: lh }),
          tc(ten.map((k) => `${n * k}`).join('\n'), x + w * 0.6, y + 13.5 + (h - 16) / 2, w * 0.4 - 4.5, size, { bold: true, align: 'right', lineHeight: lh }),
        ];
      };
      const p1: El[] = [t('Tables 2 to 10', 12, 8, 120, 30, FUN), t('पहाड़े', 140, 8, 58, 28, { ...B, align: 'right' })];
      for (let i = 0; i < 9; i += 1) p1.push(...col(i + 2, 12 + (i % 3) * 63, 26 + Math.floor(i / 3) * 86, 60, 83, 15.5));
      const p2: El[] = [t('Tables 11 to 20', 12, 8, 120, 30, FUN), t('पहाड़े', 140, 8, 58, 28, { ...B, align: 'right' })];
      for (let i = 0; i < 10; i += 1) p2.push(...col(i + 11, 12 + (i % 4) * 47.2, 26 + Math.floor(i / 4) * 86, 44.4, 83, 13.5));
      p2.push(rbox(106.4, 198, 91.6, 83, 4, 0.8), t('I have learnt them!', 110, 202, 84, 17, FUNC), pic('owl', 136, 212, 32, 0.8), t('Tick the white box when you can say a table without looking.', 112, 247, 80, 12.5, { ...C, font: 'casual' }), t('Name ____________________', 110, 268, 84, 13, FUNC));
      return makePages('a4', 'Tables', [p1, p2]);
    },
  },
  {
    id: 'pro-picture-routine-chart',
    label: 'Picture routine chart',
    category: 'Kids',
    audience: ['kids', 'everyday', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Morning and evening jobs in pictures, so a child who cannot read yet can tick them alone',
    tags: ['routine', 'dincharya', 'chore chart', 'morning routine', 'bedtime', 'habit', 'toddler'],
    build: () => {
      const jobs: [string, string][] = [['toothbrush', 'Brush my teeth'], ['tap', 'Take a bath'], ['shirt', 'Get dressed'], ['plate', 'Eat breakfast'], ['bag', 'Pack my bag'], ['book', 'Do my homework'], ['ball', 'Play outside'], ['flower', 'Water the plants'], ['plate', 'Eat dinner'], ['bed', 'Go to bed']];
      const els: El[] = [t('My Day', 14, 9, 80, 34, FUN), t('Name ______________________\nWeek of __________________', 110, 11, 86, 13, { font: 'casual', lineHeight: 1.6 })];
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const part = (y: number, title: string, list: [string, string][]) => {
        els.push(fill(14, y, 182, 12, BLACK, { radius: 3 }), tc(title, 20, y + 6, 50, 17, { ...FUN, color: WHITE }), ...days.map((d, i) => tc(d, 79 + i * 16.6, y + 6, 16.6, 12, { ...BC, color: WHITE })));
        list.forEach(([pc, text], r) => {
          const yy = y + 13.5 + r * 21;
          els.push(pic(pc, 16, yy + 1, 18, 0.65), tc(text, 37, yy + 10, 42, 13.5, FUN), ...days.map((_, i) => icon('ellipse', 81 + i * 16.6, yy + 3.7, 12.6, 12.6, { fill: '', stroke: BLACK, strokeW: 0.7 })), hline(14, yy + 20.3, 182, 0.4));
        });
      };
      part(32, 'Morning', jobs.slice(0, 5));
      part(155, 'Evening', jobs.slice(5));
      els.push(t('Colour a circle when the job is done. All ten circles = one bedtime story!', 14, 277, 182, 13, FUNC));
      return make('a4', 'Picture routine chart', els);
    },
  },
  {
    id: 'pro-star-jar',
    label: 'Fill the star jar',
    category: 'Kids',
    audience: ['kids', 'everyday', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'A jar of 30 numbered stars: colour one for every good deed until the jar is full',
    tags: ['reward', 'star jar', 'good habits', 'motivation', 'inaam', 'behaviour chart', 'potty training'],
    build: () => {
      const star = (x: number, y: number, r: number, rot: number) => `<path transform="translate(${x} ${y}) rotate(${rot})" d="M${Array.from({ length: 10 }, (_, i) => `${r2((i % 2 ? r * 0.52 : r) * Math.sin((i * Math.PI) / 5))} ${r2(-(i % 2 ? r * 0.52 : r) * Math.cos((i * Math.PI) / 5))}`).join('L')}Z" stroke-linejoin="round"/>`;
      let stars = '';
      let n = 0;
      const nums: El[] = [];
      const rows = [5, 5, 5, 5, 5, 5];
      rows.forEach((k, r) => {
        for (let i = 0; i < k; i += 1) {
          const x = 76 + (i - (k - 1) / 2) * 26 + (r % 2 ? 2.5 : -2.5);
          const y = 181 - r * 23.5;
          n += 1;
          stars += star(x, y, 12.2, ((n * 37) % 30) - 15);
          nums.push(tc(`${n}`, 29 + x - 8, 46 + y + 0.6, 16, 13, FUNC));
        }
      });
      const jar = P('M14 26C4 34 3 42 3 52V184Q3 199 18 199H134Q149 199 149 184V52C149 42 148 34 138 26Z') + '<rect x="14" y="10" width="124" height="16" rx="5"/>' + P('M28 10v16M44 10v16M60 10v16M76 10v16M92 10v16M108 10v16M124 10v16');
      return make('a4', 'Star jar', [
        t('My Star Jar', 14, 9, 182, 36, FUNC),
        t('Colour a star each time you are kind, brave or helpful.', 14, 28, 182, 13.5, { ...C, font: 'casual' }),
        mm(29, 46, 152, 200, gw(jar, 1.3) + gw(stars, 0.8), 'Jar', { locked: true }),
        ...nums,
        t('When my jar is full, I will get', 14, 251, 182, 15, FUNC),
        t('__________________________________', 14, 261, 182, 16, C),
        t('Name ____________________        Started on ______________', 14, 275, 182, 12.5, FUNC),
      ]);
    },
  },
  {
    id: 'pro-tambola-tickets',
    label: 'Tambola tickets with board',
    category: 'Kids',
    audience: ['everyday', 'kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Six different housie tickets on a page, and a 1 to 90 caller’s board with the prizes',
    tags: ['tambola', 'housie', 'bingo', 'party game', 'kitty party', 'family', 'tickets'],
    build: () => {
      const p1: El[] = [];
      const u = 20.2;
      TICKETS().forEach((grid, k) => {
        const y = 9 + k * 46.8;
        let lines = '';
        for (let c = 1; c < 9; c += 1) lines += `M${r2(c * u)} 0V36`;
        let shade = '';
        grid.forEach((row, r) => row.forEach((v, c) => (shade += v ? '' : g(P(`M${r2(c * u + u / 2 - 1.6)} ${r * 12 + 6}h3.2`), 0.5))));
        p1.push(t(`TAMBOLA   ticket ${k + 1}`, 14, y, 90, 12, B), t('Name ____________________', 110, y, 86, 11.5, { align: 'right' }), mm(14.1, y + 6.3, 9 * u, 36, g(P(`${lines}M0 12H${9 * u}M0 24H${9 * u}`), 0.5) + shade, 'Ticket', { locked: true }), box(13.7, y + 5.9, 9 * u + 0.8, 36.8, 1.2));
        grid.forEach((row, r) => row.forEach((v, c) => v && p1.push(tc(`${v}`, 14.1 + c * u, y + 12.5 + r * 12, u, 21, BC))));
        if (k < 5) p1.push(hline(10, y + 44.8, 190, 0.35, { dash: true }));
      });
      const p2: El[] = [t('Caller’s board', 14, 9, 110, 30, FUN), t('Cross out each number as you call it.', 110, 15, 86, 12.5, { align: 'right', font: 'casual' })];
      let lines = '';
      const w = 18.2;
      for (let c = 1; c < 10; c += 1) lines += `M${r2(c * w)} 0V${9 * w}`;
      for (let r = 1; r < 9; r += 1) lines += `M0 ${r2(r * w)}H${10 * w}`;
      p2.push(mm(14, 28, 10 * w, 9 * w, g(P(lines), 0.5), 'Board', { locked: true }), box(13.5, 27.5, 10 * w + 1, 9 * w + 1, 1.3));
      for (let c = 0; c < 10; c += 1) p2.push(tc(Array.from({ length: 9 }, (_, r) => `${r * 10 + c + 1}`).join('\n'), 14 + c * w, 28 + 4.5 * w, w, 20, { ...BC, lineHeight: w / (20 * 0.3528) }));
      p2.push(t('Prizes', 14, 197, 60, 18, FUN));
      const prize = ['Early five', 'Top line', 'Middle line', 'Bottom line', 'Four corners', 'Full house'];
      prize.forEach((s, i) => {
        const x = 14 + (i % 2) * 93;
        const y = 208 + Math.floor(i / 2) * 19;
        p2.push(rbox(x, y, 89, 16.5, 3, i === 5 ? 1.5 : 0.7), tc(s, x + 4, y + 8.2, 32, 13.5, B), tc('₹ ______  Won by', x + 36, y + 5, 50, 11), hline(x + 37, y + 14, 48, 0.4));
      });
      p2.push(t('Each row of a ticket has five numbers. Call numbers by drawing slips from a bowl.', 14, 269, 182, 12, C));
      return makePages('a4', 'Tambola', [p1, p2]);
    },
  },
  {
    id: 'pro-birthday-bunting',
    label: 'Happy Birthday bunting',
    category: 'Kids',
    audience: ['everyday', 'kids'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'Fourteen flags that spell HAPPY BIRTHDAY, two to a page, ready to colour and string up',
    tags: ['birthday', 'janamdin', 'bunting', 'banner', 'decoration', 'party', 'flags'],
    build: () => {
      const flags = [...'HAPPY', '*', ...'BIRTHDAY'];
      const shape = (k: number) => {
        const edge = 'M4 1H130V150L67 189L4 150Z';
        const inner = 'M11 21H123V146L67 180.5L11 146Z';
        let deco = '';
        if (k % 3 === 0) for (const [x, y] of [[23, 33], [111, 33], [23, 132], [111, 132], [67, 168]]) deco += `<circle cx="${x}" cy="${y}" r="5"/><circle cx="${x}" cy="${y}" r="2"/>`;
        if (k % 3 === 1) for (const [x, y] of [[23, 33], [111, 33], [23, 132], [111, 132], [67, 168]]) deco += `<path transform="translate(${x} ${y})" d="M0 -7L2 -2.4L7 -2L3.2 1.4L4.4 6.4L0 3.7L-4.4 6.4L-3.2 1.4L-7 -2L-2 -2.4Z"/>`;
        if (k % 3 === 2) for (const [x, y] of [[23, 33], [111, 33], [23, 132], [111, 132], [67, 166]]) deco += `<path transform="translate(${x} ${y})" d="M0 6C-9 0 -6 -7 0 -3C6 -7 9 0 0 6Z"/>`;
        return gw(P(edge), 1.2) + g(P('M4 13H130', 'stroke-dasharray="3 2"'), 0.5) + gw(P(inner) + deco, 0.7);
      };
      const pages = Array.from({ length: 7 }, (_, p) => {
        const els: El[] = [];
        for (const s of [0, 1]) {
          const k = p * 2 + s;
          const x = 10 + s * 143;
          els.push(mm(x, 9, 134, 191, shape(k), 'Flag', { locked: true }), tc('fold over the string', x + 4, 16, 126, 11, C));
          els.push(flags[k] === '*' ? pic('cake', x + 27, 44, 80, 1.1) : bubble(flags[k], x + 67, 92, 92, { thick: 0.27, line: 1.6 }));
        }
        return els;
      });
      return makePages('a4-land', 'Birthday bunting', pages);
    },
  },
  {
    id: 'pro-party-hat',
    label: 'Birthday party hat',
    category: 'Kids',
    audience: ['kids', 'everyday'],
    premium: true,
    presetId: 'a4',
    blurb: 'A cone hat to colour, roll and glue, with a place for the child’s name',
    tags: ['party hat', 'birthday', 'janamdin', 'topi', 'cut and fold', 'craft', 'decoration'],
    build: () => {
      const R = 182;
      const arc = (r: number) => `M1 ${r + 1}A${r} ${r} 0 0 0 ${r + 1} 1`;
      const pt = (r: number, deg: number) => [17 + r * Math.cos((deg * Math.PI) / 180), 12 + r * Math.sin((deg * Math.PI) / 180)];
      let zig = '';
      for (let i = 0; i < 15; i += 1) {
        const [a, b, c] = [i * 6, i * 6 + 3, i * 6 + 6].map((d) => (d * Math.PI) / 180);
        zig += `M${r2(1 + 150 * Math.cos(a))} ${r2(1 + 150 * Math.sin(a))}L${r2(1 + 160 * Math.cos(b))} ${r2(1 + 160 * Math.sin(b))}L${r2(1 + 150 * Math.cos(c))} ${r2(1 + 150 * Math.sin(c))}`;
      }
      const els: El[] = [
        mm(16, 11, R + 2, R + 14, g(P(`M1 1H${R + 1}`) + P(arc(R)) + P(`M1 1V${R + 1}`, 'stroke-dasharray="2.4 2"'), 1.1) + g(P(arc(162) + arc(148) + arc(104) + arc(98) + arc(48)) + P(zig), 0.6), 'Hat', { locked: true }),
        mm(8, 20, 10, 170, g(P('M9 1L1 9V161L9 169'), 1), 'Glue tab'),
        tc('glue here', -17, 105, 60, 11, { ...C, rot: -90 }),
      ];
      const ring = (r: number, names: string[], s: number) => names.forEach((n, i) => {
        const [x, y] = pt(r, ((i + 0.5) * 90) / names.length);
        els.push(pic(n, x - s / 2, y - s / 2, s, 0.7));
      });
      ring(126, ['balloon', 'gift', 'cake', 'icecream', 'star'], 30);
      ring(74, ['star', 'balloon', 'star'], 24);
      [...'HAPPYBIRTHDAY'].forEach((ch, i) => {
        const deg = 84 - i * 6.5;
        const [x, y] = pt(172, deg);
        els.push(tc(ch, x - 6, y, 12, 24, { ...FUNC, rot: deg - 90 }));
      });
      els.push(
        t('Party hat', 120, 205, 76, 28, { ...FUN, align: 'right' }),
        ...['Colour the hat and write your name on it.', 'Cut the thick lines. Roll it into a cone.', 'Glue the side tab inside.', 'Tie elastic through two small holes.'].flatMap((s, i) => [tc(`${i + 1}`, 14, 229 + i * 12, 8, 17, FUN), tc(s, 24, 229 + i * 12, 110, 13.5)]),
        rbox(140, 222, 56, 48, 4, 0.8),
        t('This hat belongs to', 140, 227, 56, 13, FUNC),
        hline(146, 248, 44, 0.5),
        t('Age ______', 140, 255, 56, 14, FUNC)
      );
      return make('a4', 'Party hat', els);
    },
  },
  {
    id: 'pro-space-party-invite',
    label: 'Space party invitation',
    category: 'Kids',
    audience: ['everyday', 'kids'],
    premium: true,
    presetId: 'a5',
    blurb: 'Boarding-pass style birthday invitation for a small astronaut, with a tear-off reply',
    tags: ['birthday invitation', 'space', 'rocket', 'nimantran', 'janamdin', 'party', 'boys', 'girls'],
    build: () => {
      let stars = '';
      for (const [x, y, s] of [[16, 20, 3], [132, 24, 3.4], [24, 74, 2.2], [126, 84, 2.6], [44, 14, 2], [108, 15, 2.2], [14, 48, 2], [136, 54, 2]]) stars += `M${x} ${y - s}L${x + s * 0.3} ${y - s * 0.3}L${x + s} ${y}L${x + s * 0.3} ${y + s * 0.3}L${x} ${y + s}L${x - s * 0.3} ${y + s * 0.3}L${x - s} ${y}L${x - s * 0.3} ${y - s * 0.3}Z`;
      return make('a5', 'Space party', [
        rbox(6, 6, 136, 198, 6, 1.4),
        mm(0, 0, 148, 210, `<path d="${stars}" fill="#000"/>`, 'Stars'),
        pic('rocket', 54, 11, 40, 0.8),
        t('3, 2, 1… blast off!', 12, 53, 124, 15, FUNC),
        bubble('VIHAAN IS 6', 74, 69, 15),
        t('Crew members wanted for a space party', 12, 80, 124, 13.5, { ...C, font: 'casual' }),
        rbox(13, 90, 122, 64, 4, 0.9),
        ...([['LAUNCH DATE', 'Sunday 14 March 2027', 18, 94], ['LIFT-OFF', '4:30 pm', 92, 94], ['LANDING', '7:30 pm', 92, 114], ['SPACE STATION', 'Clubhouse, Palm Grove,\nBaner, Pune', 18, 114], ['DRESS CODE', 'Anything silver or sparkly', 18, 139]] as [string, string, number, number][]).flatMap(([a, b, x, y]) => [t(a, x, y, x > 50 ? 40 : 60, 9.5, B), t(b, x, y + 4.6, x > 50 ? 40 : 72, 14, { bold: true, lineHeight: 1.15 })]),
        vline(88, 92, 44, 0.5, { dash: true }),
        hline(6, 161, 136, 0.5, { dash: true }),
        scissors(9, 158.2, 8),
        t('REPLY TO MISSION CONTROL', 12, 165, 124, 12.5, BC),
        t('Astronaut ______________________   is  coming  /  not coming', 12, 175, 124, 11.5, C),
        t('Food allergy? ___________________________________', 12, 184, 124, 11.5, C),
        t('Please tell Neha by 10 March: 98765 43210', 12, 194, 124, 11.5, BC),
      ]);
    },
  },
  {
    id: 'pro-return-gift-tags',
    label: 'Return gift tags',
    category: 'Kids',
    audience: ['everyday', 'kids'],
    premium: true,
    presetId: 'a4',
    blurb: 'Eight thank-you tags with pictures and a hole for ribbon, for party return gifts',
    tags: ['gift tag', 'return gift', 'thank you', 'birthday', 'party', 'labels', 'dhanyavaad'],
    build: () => {
      const tags: [string, string, string][] = [['balloon', 'Thank you', 'for coming to my party!'], ['cake', 'Sweet of you', 'to come. Enjoy this treat!'], ['elephant', 'I won’t forget', 'how much fun we had!'], ['rocket', 'Out of this world!', 'Thank you for coming.'], ['bee', 'Thanks for', 'bee-ing my friend!'], ['lion', 'You are roarsome', 'Thank you, friend!'], ['owl', 'Whoo is best?', 'You are! Thank you.'], ['fish', 'O-fish-ally', 'the best party guest!']];
      const els: El[] = [];
      tags.forEach(([p, a, b], i) => {
        const x = 10 + (i % 2) * 97;
        const y = 10 + Math.floor(i / 2) * 70;
        els.push(mm(x, y, 93, 66, g(P('M16 1H88Q92 1 92 5V61Q92 65 88 65H16L1 49V17Z') + '<circle cx="9" cy="33" r="3"/>', 1.1) + (i % 2 ? g(P('M17.5 4.5H86Q88.5 4.5 88.5 7V59Q88.5 61.5 86 61.5H17.5L4.5 47.5V18.5Z', 'stroke-dasharray="1.8 1.8"'), 0.6) : g(P('M17.5 4.5H86Q88.5 4.5 88.5 7V59Q88.5 61.5 86 61.5H17.5L4.5 47.5V18.5Z'), 0.5)), 'Tag', { locked: true }), pic(p, x + 15, y + 8, 27, 0.7), tc(a, x + 43, y + 15, 44, a.length > 12 ? 14 : 17, FUNC), t(b, x + 44, y + 21, 42, 12, { ...C, font: 'casual' }), t('To  ____________________', x + 17, y + 41, 68, 12.5), t('From  Anaya', x + 17, y + 50, 68, 12.5));
      });
      return make('a4', 'Return gift tags', els);
    },
  },
  {
    id: 'pro-match-animal-homes',
    label: 'Who lives where?',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Draw a line from each animal to its home, then fill in the missing words',
    tags: ['match the following', 'animals', 'homes', 'janwaron ke ghar', 'evs', 'ukg', 'class 1'],
    build: () => {
      const left: [string, string][] = [['dog', 'Dog'], ['bee', 'Bee'], ['spider', 'Spider'], ['bird', 'Bird'], ['fish', 'Fish']];
      const right: [string, string][] = [['web', 'Web'], ['nest', 'Nest'], ['kennel', 'Kennel'], ['pond', 'Pond'], ['hive', 'Hive']];
      const els: El[] = [t('Who lives where?', 14, 9, 150, 31, FUN), ...nameRow(26), t('Join each animal to its home with a line.', 14, 36, 182, 13.5, { font: 'casual' })];
      left.forEach(([p, s], i) => {
        const y = 46 + i * 37;
        els.push(rbox(14, y, 62, 34, 4, 0.8), pic(p, 18, y + 3, 28, 0.75), tc(s, 47, y + 17, 28, 15, FUNC), icon('ellipse', 79, y + 15, 4, 4));
        const [h, hs] = right[i];
        els.push(rbox(134, y, 62, 34, 4, 0.8), pic(h, 138, y + 3, 28, 0.75), tc(hs, 166, y + 17, 29, 15, FUNC), icon('ellipse', 127, y + 15, 4, 4));
      });
      els.push(t('Now write the word', 14, 235, 100, 16, FUN), ...['A dog sleeps in a ______________.', 'Bees make honey in a ______________.', 'A bird lays eggs in a ______________.', 'A spider spins a ______________.'].map((s, i) => t(s, 14 + (i % 2) * 93, 248 + Math.floor(i / 2) * 13, 90, 13)));
      els.push(t('Answers: dog–kennel, bee–hive, spider–web, bird–nest, fish–pond', 14, 279, 182, 9.5, { align: 'center', rot: 180, h: 5 }));
      return make('a4', 'Who lives where', els);
    },
  },
  {
    id: 'pro-scissor-skills',
    label: 'Learn to cut with scissors',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Six cutting lines from straight to tricky, each taking an animal to its favourite thing',
    tags: ['scissor skills', 'cutting practice', 'kainchi', 'fine motor', 'nursery', 'preschool', 'craft'],
    build: () => {
      const L = 126;
      const wave = (n: number, h: number) => `M0 15${Array.from({ length: n }, (_, i) => `q${r2(L / n / 2)} ${i % 2 ? h : -h} ${r2(L / n)} 0`).join('')}`;
      const zig = (n: number, h: number) => `M0 15${Array.from({ length: n }, (_, i) => `L${r2((i + 0.5) * (L / n))} ${15 - h * (i % 2 ? -1 : 1)}`).join('')}L${L} 15`;
      const rows: [string, string, string, string][] = [['rabbit', 'carrot', `M0 15H${L}`, 'Straight'], ['car', 'house', 'M0 24L126 6', 'Slope'], ['bee', 'flower', wave(4, 20), 'Waves'], ['mouse', 'cheese', zig(6, 9), 'Zigzag'], ['dog', 'bone', 'M0 15H14V6H42V24H70V6H98V24H112V15H126', 'Corners'], ['bird', 'nest', 'M0 15C14 -6 26 -2 34 12S50 32 62 20S70 2 84 4S96 28 108 27S118 15 126 15', 'Tricky!']];
      const els: El[] = [t('Snip, snip!', 14, 9, 110, 33, FUN), t('Cut along each line from left to right.\nCut the page into strips first.', 110, 11, 86, 12.5, { font: 'casual', lineHeight: 1.3, align: 'right' })];
      rows.forEach(([a, b, d, s], i) => {
        const y = 32 + i * 41;
        els.push(hline(8, y, 194, 0.4), t(`${i + 1}. ${s}`, 14, y + 2.5, 50, 12.5, FUN), pic(a, 12, y + 11, 26, 0.7), mm(41, y + 6, L, 32, g(`<g transform="translate(0 1)">${P(d, 'stroke-dasharray="4 2.6"')}</g>`, 1.1), 'Cutting line', { locked: true }), pic(b, 171, y + 9, 26, 0.7));
      });
      els.push(hline(8, 278, 194, 0.4), t('Thumb up! Open and close like a crocodile’s mouth.', 14, 280.5, 182, 12.5, FUNC));
      return make('a4', 'Scissor skills', els);
    },
  },
  {
    id: 'pro-picture-alphabet-chart',
    label: 'A to Z picture chart',
    category: 'Kids',
    audience: ['kids', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Wall chart with capital and small letters, a picture to colour and a word for each letter',
    tags: ['alphabet', 'abcd chart', 'a for apple', 'wall chart', 'english', 'nursery', 'lkg'],
    build: () => {
      const names = 'apple,ball,cat,dog,elephant,fish,grapes,house,icecream,jug,kite,lion,monkey,nest,owl,pencil,queen,rabbit,sun,tree,umbrella,vase,melon,xylophone,yoyo,zebra'.split(',');
      const say: Record<string, string> = { icecream: 'Ice cream', melon: 'Watermelon', yoyo: 'Yo-yo' };
      const els: El[] = [];
      names.forEach((n, i) => {
        const x = 10 + (i % 5) * 38;
        const y = 9 + Math.floor(i / 5) * 46.6;
        const ch = String.fromCharCode(65 + i);
        els.push(rbox(x + 0.6, y + 0.6, 36.8, 45.2, 3, 0.7), t(`${ch}${ch.toLowerCase()}`, x + 3, y + 2, 32, 23, FUN), pic(n, x + 8, y + 13, 23, 0.65), tc(say[n] ?? n[0].toUpperCase() + n.slice(1), x, y + 40.8, 38, 13, FUNC));
      });
      els.push(rbox(48.6, 242.6, 150.8, 45.2, 3, 1.4), bubble('A B C', 84, 257, 18), t('Sing it, point to it,\nthen colour it!', 118, 249, 76, 16, { ...FUNC, lineHeight: 1.2 }), t('This chart belongs to ____________________________', 52, 274, 144, 13, FUNC));
      return make('a4', 'Picture alphabet', els);
    },
  },
  {
    id: 'pro-memory-card-game',
    label: 'Memory card game',
    category: 'Kids',
    audience: ['kids', 'everyday', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'Twelve pairs of picture cards to cut out, with a back page so nobody can see through',
    tags: ['memory game', 'matching pairs', 'yaaddasht', 'cards', 'family game', 'travel', 'brain'],
    build: () => {
      const names = ['apple', 'butterfly', 'car', 'duck', 'elephant', 'kite', 'moon', 'owl', 'rocket', 'sun', 'turtle', 'umbrella'];
      const order = shuffled([...names, ...names], rng(88));
      const u = 46;
      const lines = mm(13, 8, 4 * u, 6 * u, g(P('M46 0V276M92 0V276M138 0V276M0 46H184M0 92H184M0 138H184M0 184H184M0 230H184', 'stroke-dasharray="3 2"'), 0.5) + g('<rect x="0.5" y="0.5" width="183" height="275"/>', 0.9), 'Cutting lines', { locked: true });
      const front: El[] = [lines, ...order.map((n, i) => pic(n, 13 + (i % 4) * u + 7, 8 + Math.floor(i / 4) * u + 7, 32, 0.8))];
      let back = '';
      for (let r = 0; r < 6; r += 1)
        for (let c = 0; c < 4; c += 1)
          for (const s of [19, 14.5, 10, 5.5]) back += `<path transform="translate(${c * u + 23} ${r * u + 23})" d="M0 ${-s}L${s} 0L0 ${s}L${-s} 0Z"/>`;
      const second: El[] = [mm(13, 8, 4 * u, 6 * u, g(back, 0.8) + g(P('M46 0V276M92 0V276M138 0V276M0 46H184M0 92H184M0 138H184M0 184H184M0 230H184', 'stroke-dasharray="3 2"'), 0.5) + g('<rect x="0.5" y="0.5" width="183" height="275"/>', 0.9), 'Card backs', { locked: true })];
      return makePages('a4', 'Memory game', [front, second]);
    },
  },
  {
    id: 'pro-tangram-puzzle',
    label: 'Tangram puzzle',
    category: 'Kids',
    audience: ['kids', 'student', 'teacher'],
    premium: true,
    presetId: 'a4',
    blurb: 'The seven classic pieces in exact size, with six building challenges from easy to hard',
    tags: ['tangram', 'shapes', 'geometry', 'puzzle', 'maths activity', 'aakriti', 'brain game'],
    build: () => {
      const s = 160;
      const p = (...c: number[]) => `M${Array.from({ length: c.length / 2 }, (_, i) => `${r2(c[i * 2] * s + 1)} ${r2(c[i * 2 + 1] * s + 1)}`).join('L')}Z`;
      const pieces = [p(0, 0, 1, 0, 0.5, 0.5), p(0, 0, 0.5, 0.5, 0, 1), p(1, 0, 1, 0.5, 0.75, 0.25), p(0.75, 0.25, 1, 0.5, 0.75, 0.75, 0.5, 0.5), p(0.5, 0.5, 0.75, 0.75, 0.25, 0.75), p(0.25, 0.75, 0.75, 0.75, 0.5, 1, 0, 1), p(1, 0.5, 1, 1, 0.5, 1)];
      const at: [number, number][] = [[0.5, 0.19], [0.19, 0.5], [0.92, 0.25], [0.75, 0.5], [0.5, 0.665], [0.375, 0.875], [0.83, 0.83]];
      const els: El[] = [t('Tangram', 14, 9, 90, 34, FUN), t('7 pieces. Hundreds of pictures.\nUse all of them. No overlapping!', 104, 12, 92, 13, { font: 'casual', align: 'right', lineHeight: 1.3 }), mm(24, 34, s + 2, s + 2, g(pieces.map((d) => P(d)).join(''), 1), 'Tangram pieces', { locked: true })];
      at.forEach(([a, b], i) => els.push(tc(`${i + 1}`, 25 + a * s - 8, 35 + b * s, 16, 22, FUNC)));
      els.push(scissors(188, 32, 12), t('Try these', 14, 204, 60, 18, FUN));
      ['Make a square with pieces 3 and 5.', 'Make a bigger triangle with 3 and 5.', 'Make a square with pieces 1 and 2.', 'Copy piece 6 using only 3 and 5.', 'Copy piece 1 using 3, 5 and 7.', 'Mix all 7, then make the big square again!'].forEach((q, i) => els.push(rbox(14 + (i % 2) * 93, 215 + Math.floor(i / 2) * 17, 89, 14.5, 3, i === 5 ? 1.4 : 0.7), tc(q, 18 + (i % 2) * 93, 222.3 + Math.floor(i / 2) * 17, 83, 11.5)));
      els.push(t('Then invent your own: a cat, a boat, a house, a running man…', 14, 269, 182, 13.5, FUNC));
      return make('a4', 'Tangram', els);
    },
  },
  {
    id: 'pro-solar-system-poster',
    label: 'Solar system poster',
    category: 'Kids',
    audience: ['kids', 'student', 'teacher'],
    premium: true,
    presetId: 'a4-land',
    blurb: 'The Sun and eight planets in the right order, with Hindi names and one fact each',
    tags: ['solar system', 'saur mandal', 'planets', 'grah', 'space', 'science', 'evs', 'chart'],
    build: () => {
      const planets: [string, string, number, string][] = [
        ['Mercury', 'बुध', 4.5, 'Smallest and nearest to the Sun'],
        ['Venus', 'शुक्र', 7, 'The hottest planet'],
        ['Earth', 'पृथ्वी', 7.4, 'Our home, full of life'],
        ['Mars', 'मंगल', 5.6, 'The red planet'],
        ['Jupiter', 'बृहस्पति', 17, 'The biggest planet of all'],
        ['Saturn', 'शनि', 13.5, 'Has bright, wide rings'],
        ['Uranus', 'अरुण', 10, 'Spins lying on its side'],
        ['Neptune', 'वरुण', 9.6, 'Farthest from the Sun, and windy'],
      ];
      const xs = [66, 88, 112, 136, 168, 209, 244, 274];
      const cy = 88;
      let orbits = '';
      let balls = '';
      planets.forEach(([, , r], i) => {
        const x = xs[i];
        const R = x + 70;
        const dy = 52;
        const dx = R - Math.sqrt(R * R - dy * dy);
        orbits += `M${r2(x - dx)} ${cy - dy}Q${r2(x + dx)} ${cy} ${r2(x - dx)} ${cy + dy}`;
        balls += `<circle cx="${x}" cy="${cy}" r="${r}"/>`;
        if (i === 4) balls += P(`M${x - 15.9} ${cy - 6}H${x + 15.9}M${x - 16.9} ${cy - 1.5}H${x + 16.9}M${x - 15} ${cy + 8}H${x + 15}`) + `<ellipse cx="${x + 5}" cy="${cy + 3.3}" rx="4.4" ry="2.4"/>`;
        if (i === 5) balls += `<g transform="rotate(-14 ${x} ${cy})">${P(`M${x - 13.2} ${cy - 2.6}A21 5.6 0 1 0 ${x + 13.2} ${cy - 2.6}M${x - 13.4} ${cy - 0.6}A16.8 3 0 1 0 ${x + 13.4} ${cy - 0.6}`, 'fill="none"')}</g>`;
        if (i === 6) balls += P(`M${x - 3} ${cy - 15}Q${x + 7} ${cy} ${x + 3} ${cy + 15}`, 'fill="none"');
        if (i === 2) balls += P(`M${x - 6} ${cy - 3}q3 -3 5 0t-1 4t-4 -1M${x + 1} ${cy + 3}q3 -3 5 -1`, 'fill="none"') + `<circle cx="${x + 9}" cy="${cy - 9}" r="1.6"/>`;
      });
      let rays = '';
      for (let i = -5; i <= 5; i += 1) {
        const a = (i * 9 * Math.PI) / 180;
        rays += `M${r2(-20 + 66 * Math.cos(a))} ${r2(cy + 66 * Math.sin(a))}L${r2(-20 + 73 * Math.cos(a))} ${r2(cy + 73 * Math.sin(a))}`;
      }
      const sun = `<path d="M8.6 ${r2(cy - 55)}A62 62 0 0 1 8.6 ${r2(cy + 55)}Z"/>` + P(rays);
      const els: El[] = [
        rbox(8, 8, 281, 194, 5, 1.4),
        t('OUR SOLAR SYSTEM', 14, 12, 170, 29, B),
        t('सौर मंडल', 200, 11, 83, 28, { ...B, align: 'right' }),
        mm(0, 0, 297, 210, g(P(orbits, 'stroke-dasharray="1.5 2"'), 0.45) + gw(sun, 1) + gw(balls, 0.8), 'Sun and planets', { locked: true }),
        tc('SUN', 12, cy - 4, 26, 19, BC),
        tc('सूर्य', 12, cy + 5, 26, 17, BC),
      ];
      planets.forEach(([en, hi, , fact], i) => {
        els.push(icon('ellipse', xs[i] - 4, cy + 20, 8, 8, { fill: WHITE, stroke: BLACK, strokeW: 0.7 }), tc(`${i + 1}`, xs[i] - 5, cy + 24, 10, 13, BC));
        const x = 13 + (i % 4) * 68.2;
        const y = 148 + Math.floor(i / 4) * 23;
        els.push(rbox(x, y, 66, 21, 2.5, 0.7), tc(`${i + 1}. ${en}`, x + 3, y + 5.8, 36, 13.5, B), tc(hi, x + 36, y + 5.8, 27, 13.5, { bold: true, align: 'right' }), tc(fact, x + 3, y + 14.6, 61, 10));
      });
      els.push(t('Sizes and distances are not to scale.', 14, 195, 269, 10, C));
      return make('a4-land', 'Solar system', els);
    },
  },
];
