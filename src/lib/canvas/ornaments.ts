/**
 * Ornaments for the templates, drawn as SVG markup so they become ordinary SVG elements on the
 * page (movable, recolourable, black-only for the printer). Everything is black on white: it
 * prints solid on the thermal printer. Procedural ones (guilloche frames and seals) are computed.
 */

const f = (n: number) => `${Math.round(n * 100) / 100}`;
const svg = (vb: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`;

function polar(cx: number, cy: number, r: number, a: number) {
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
}

/** A closed curve r(θ) around a centre, as path data. */
function radial(cx: number, cy: number, steps: number, r: (a: number) => number) {
  const out: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    const [x, y] = polar(cx, cy, r(a), a);
    out.push(`${i === 0 ? 'M' : 'L'}${f(x)} ${f(y)}`);
  }
  return `${out.join('')}Z`;
}

function starPath(cx: number, cy: number, outer: number, inner: number, points = 5, rot = -Math.PI / 2) {
  const out: string[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const [x, y] = polar(cx, cy, i % 2 ? inner : outer, rot + (i * Math.PI) / points);
    out.push(`${i === 0 ? 'M' : 'L'}${f(x)} ${f(y)}`);
  }
  return `${out.join('')}Z`;
}

/** Certificate seal: scalloped rim, guilloche rosette, a star in the middle and two ribbon tails. */
export function sealArt(ribbons = true) {
  const rim = radial(50, 46, 360, (a) => 40 + 2.2 * Math.cos(a * 36));
  const rosette: string[] = [];
  for (let k = 0; k < 6; k += 1) rosette.push(radial(50, 46, 240, (a) => 21 + 8.5 * Math.sin(a * 9 + (k * Math.PI) / 6)));
  const tails = ribbons
    ? `<path d="M34 72 L24 104 L32 98 L37 106 L44 76Z" fill="#000"/><path d="M66 72 L76 104 L68 98 L63 106 L56 76Z" fill="#000"/>`
    : '';
  return svg(
    `0 0 100 ${ribbons ? 108 : 92}`,
    `${tails}<path d="${rim}" fill="#000"/><circle cx="50" cy="46" r="35.5" fill="#fff"/><circle cx="50" cy="46" r="33.5" fill="none" stroke="#000" stroke-width="0.8"/>` +
      `<circle cx="50" cy="46" r="31.6" fill="none" stroke="#000" stroke-width="0.35" stroke-dasharray="0.8 1.1"/>` +
      `<path d="${rosette.join('')}" fill="none" stroke="#000" stroke-width="0.35"/><circle cx="50" cy="46" r="11" fill="#fff" stroke="#000" stroke-width="0.8"/>` +
      `<path d="${starPath(50, 46, 8, 3.4)}" fill="#000"/>`
  );
}

/** Points along a rounded rectangle's edge, every `step` units, with outward normals. */
function roundedRectWalk(x: number, y: number, w: number, h: number, r: number, count: number) {
  const straight = [w - 2 * r, h - 2 * r, w - 2 * r, h - 2 * r];
  const arc = (Math.PI / 2) * r;
  const total = straight.reduce((a, b) => a + b, 0) + arc * 4;
  const pts: { x: number; y: number; nx: number; ny: number }[] = [];
  for (let i = 0; i < count; i += 1) {
    let s = (i / count) * total;
    // Sides in order: top (→), right (↓), bottom (←), left (↑), each followed by its corner.
    const sides = [
      { sx: x + r, sy: y, dx: 1, dy: 0, nx: 0, ny: -1, cx: x + w - r, cy: y + r, a0: -Math.PI / 2 },
      { sx: x + w, sy: y + r, dx: 0, dy: 1, nx: 1, ny: 0, cx: x + w - r, cy: y + h - r, a0: 0 },
      { sx: x + w - r, sy: y + h, dx: -1, dy: 0, nx: 0, ny: 1, cx: x + r, cy: y + h - r, a0: Math.PI / 2 },
      { sx: x, sy: y + h - r, dx: 0, dy: -1, nx: -1, ny: 0, cx: x + r, cy: y + r, a0: Math.PI },
    ];
    for (let k = 0; k < 4; k += 1) {
      const side = sides[k];
      if (s <= straight[k]) {
        pts.push({ x: side.sx + side.dx * s, y: side.sy + side.dy * s, nx: side.nx, ny: side.ny });
        break;
      }
      s -= straight[k];
      if (s <= arc) {
        const a = side.a0 + s / r;
        pts.push({ x: side.cx + r * Math.cos(a), y: side.cy + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) });
        break;
      }
      s -= arc;
    }
  }
  return { pts, total };
}

/**
 * A banknote-style guilloche border for a w × h mm page: interlaced waves between two fine rules.
 * `inset` is the distance from the page edge to the band, `band` its width.
 */
export function guillocheFrameArt(w: number, h: number, inset = 9, band = 6) {
  const mid = inset + band / 2;
  const r = 6;
  const approx = 2 * (w + h - 4 * mid);
  const waves = Math.round(approx / 9);
  const count = Math.round(approx / 1.2);
  const { pts } = roundedRectWalk(mid, mid, w - 2 * mid, h - 2 * mid, r, count);
  const curve = (amp: number, phase: number) =>
    pts
      .map((p, i) => {
        const o = amp * Math.sin((i / count) * Math.PI * 2 * waves + phase);
        return `${i === 0 ? 'M' : 'L'}${f(p.x + p.nx * o)} ${f(p.y + p.ny * o)}`;
      })
      .join('') + 'Z';
  const amp = band / 2 - 0.6;
  const paths = [curve(amp, 0), curve(amp, Math.PI), curve(amp * 0.55, Math.PI / 2), curve(amp * 0.55, -Math.PI / 2)];
  const rect = (o: number, sw: number) =>
    `<rect x="${f(o)}" y="${f(o)}" width="${f(w - 2 * o)}" height="${f(h - 2 * o)}" rx="${f(Math.max(0, r + mid - o))}" fill="none" stroke="#000" stroke-width="${sw}"/>`;
  return svg(
    `0 0 ${f(w)} ${f(h)}`,
    `${rect(inset - 1.6, 0.9)}${rect(inset, 0.3)}${rect(inset + band, 0.3)}${rect(inset + band + 1.4, 0.5)}<path d="${paths.join('')}" fill="none" stroke="#000" stroke-width="0.22"/>`
  );
}

/** A curling corner scroll for the top-left corner; flip it for the others. */
export function cornerArt() {
  return svg(
    '0 0 40 40',
    `<g fill="none" stroke="#000" stroke-linecap="round" stroke-width="1.1">` +
      `<path d="M3 37 C3 20 9 9 21 5 C28 3 34 3 38 4"/>` +
      `<path d="M7 37 C7 24 12 14 22 10"/><path d="M37 8 C26 8 16 13 11 25"/>` +
      `<path d="M21 5 C15 9 13 15 17 18 C20 20 23 17 21 14" stroke-width="0.9"/>` +
      `<path d="M5 22 C10 20 14 24 11 28 C9 30 6 28 7 26" stroke-width="0.9"/></g>` +
      `<circle cx="38" cy="4" r="1.6" fill="#000"/><circle cx="3" cy="37" r="1.6" fill="#000"/>` +
      `<path d="M12 12 C16 8 20 10 18 13 C16 15 13 14 12 12Z" fill="#000"/>`
  );
}

/** A centred rule: tapering lines, a diamond and two dots. */
export function dividerArt() {
  return svg(
    '0 0 120 10',
    `<path d="M2 5 L50 4.3 L50 5.7Z M118 5 L70 4.3 L70 5.7Z" fill="#000"/><path d="M60 0.6 L64.4 5 L60 9.4 L55.6 5Z" fill="#000"/>` +
      `<path d="M60 3 L62 5 L60 7 L58 5Z" fill="#fff"/><circle cx="52.5" cy="5" r="1.3" fill="#000"/><circle cx="67.5" cy="5" r="1.3" fill="#000"/>`
  );
}

/** A laurel wreath (open at the top) to hold a seal or a title. */
export function laurelArt() {
  const leaves: string[] = [];
  for (const side of [1, -1]) {
    for (let i = 0; i < 11; i += 1) {
      const a = ((100 + i * 13.5) * Math.PI) / 180;
      for (const [rad, tilt] of [
        [44.5, -32],
        [35.5, 32],
      ] as const) {
        let [x, y] = polar(50, 50, rad, a);
        let deg = (a * 180) / Math.PI + 90 + tilt;
        if (side < 0) {
          x = 100 - x;
          deg = 180 - deg;
        }
        const size = 6.4 - i * 0.22;
        leaves.push(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(size)}" ry="${f(size * 0.38)}" transform="rotate(${f(deg)} ${f(x)} ${f(y)})"/>`);
      }
    }
  }
  const stem = (s: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 30; i += 1) {
      const a = ((96 + i * 4.8) * Math.PI) / 180;
      const [x, y] = polar(50, 50, 40, a);
      pts.push(`${i ? 'L' : 'M'}${f(s > 0 ? x : 100 - x)} ${f(y)}`);
    }
    return pts.join('');
  };
  return svg('0 0 100 100', `<path d="${stem(1)}${stem(-1)}" fill="none" stroke="#000" stroke-width="1"/><g fill="#000">${leaves.join('')}</g>`);
}

/** Scales of justice. */
export function scalesArt() {
  return svg(
    '0 0 100 100',
    `<g fill="#000"><circle cx="50" cy="12" r="4.5"/><rect x="47.8" y="15" width="4.4" height="72"/><path d="M28 94 C28 88 38 85 50 85 C62 85 72 88 72 94Z"/>` +
      `<rect x="12" y="23" width="76" height="3" rx="1.5"/><circle cx="14" cy="24.5" r="2.6"/><circle cx="86" cy="24.5" r="2.6"/>` +
      `<path d="M2 58 H28 C27 66 21 70 15 70 C9 70 3 66 2 58Z"/><path d="M72 58 H98 C97 66 91 70 85 70 C79 70 73 66 72 58Z"/></g>` +
      `<g stroke="#000" stroke-width="1.1" fill="none"><path d="M14 26 L3 58 M14 26 L27 58 M86 26 L73 58 M86 26 L97 58"/></g>`
  );
}

/** A plain shield with a star: a badge for notices and passes (not any force's real crest). */
export function shieldArt() {
  const shield = (o: number) => `M50 ${4 + o} L${90 - o} ${16 + o * 0.6} V50 C${90 - o} 78 ${72 - o * 0.4} 95 50 ${106 - o} C${28 + o * 0.4} 95 ${10 + o} 78 ${10 + o} 50 V${16 + o * 0.6}Z`;
  return svg(
    '0 0 100 110',
    `<path d="${shield(0)}" fill="#000"/><path d="${shield(5)}" fill="#fff"/><path d="${shield(8)}" fill="none" stroke="#000" stroke-width="1.2"/>` +
      `<path d="${starPath(50, 52, 24, 10)}" fill="#000"/><circle cx="50" cy="52" r="6" fill="#fff"/><circle cx="50" cy="52" r="3.2" fill="#000"/>`
  );
}

/** A rubber-stamp placeholder: double ring, dashed. */
export function stampArt() {
  return svg('0 0 100 100', `<circle cx="50" cy="50" r="47" fill="none" stroke="#000" stroke-width="1.6"/><circle cx="50" cy="50" r="40" fill="none" stroke="#000" stroke-width="0.8" stroke-dasharray="3 2.4"/>`);
}

export function scissorsArt() {
  return svg(
    '0 0 40 24',
    `<g fill="none" stroke="#000" stroke-width="2"><circle cx="7" cy="6" r="5"/><circle cx="7" cy="18" r="5"/></g><path d="M11 8.5 L38 19 L36 21 L10.5 11Z M11 15.5 L38 5 L36 3 L10.5 13Z" fill="#000"/>`
  );
}

export function balloonArt() {
  return svg(
    '0 0 40 80',
    `<path d="M20 2 C31 2 38 11 38 22 C38 35 28 46 20 48 C12 46 2 35 2 22 C2 11 9 2 20 2Z" fill="#000"/><path d="M11 12 C13 8 17 6 20 6" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>` +
      `<path d="M16 48 L24 48 L20 53Z" fill="#000"/><path d="M20 53 C14 60 26 66 20 72 C16 76 22 78 20 80" stroke="#000" stroke-width="1" fill="none"/>`
  );
}

/** Confetti, streamers and stars for party designs. */
export function confettiArt() {
  const bits: string[] = [];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let i = 0; i < 26; i += 1) {
    const x = 4 + rnd() * 192;
    const y = 4 + rnd() * 52;
    const k = i % 4;
    if (k === 0) bits.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(1 + rnd() * 1.4)}"/>`);
    else if (k === 1) bits.push(`<rect x="${f(x)}" y="${f(y)}" width="5" height="1.8" transform="rotate(${f(rnd() * 180)} ${f(x)} ${f(y)})"/>`);
    else if (k === 2) bits.push(`<path d="${starPath(x, y, 3.2, 1.3)}"/>`);
    else bits.push(`<path d="M${f(x)} ${f(y)} q3 -4 6 0 t6 0" fill="none" stroke="#000" stroke-width="0.9"/>`);
  }
  return svg('0 0 200 60', `<g fill="#000">${bits.join('')}</g>`);
}

export function bookArt() {
  return svg(
    '0 0 100 70',
    `<path d="M50 12 C38 4 18 4 4 8 V64 C18 60 38 60 50 68 C62 60 82 60 96 64 V8 C82 4 62 4 50 12Z" fill="#000"/>` +
      `<path d="M50 16 C39 9 21 9 9 12 V58 C21 55 39 56 48 62 V16Z M52 16 C61 9 79 9 91 12 V58 C79 55 61 56 52 62Z" fill="#fff"/>` +
      `<g stroke="#000" stroke-width="1.2"><path d="M15 22 H42 M15 30 H42 M15 38 H42 M15 46 H36 M58 22 H85 M58 30 H85 M58 38 H85 M58 46 H79"/></g>`
  );
}

export function atomArt() {
  return svg(
    '0 0 100 100',
    `<g fill="none" stroke="#000" stroke-width="3"><ellipse cx="50" cy="50" rx="44" ry="16"/><ellipse cx="50" cy="50" rx="44" ry="16" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="44" ry="16" transform="rotate(-60 50 50)"/></g><circle cx="50" cy="50" r="8" fill="#000"/>`
  );
}

export function flaskArt() {
  return svg(
    '0 0 80 100',
    `<path d="M28 4 H52 V10 H48 V38 L74 86 C77 92 73 96 67 96 H13 C7 96 3 92 6 86 L32 38 V10 H28Z" fill="#000"/><path d="M38 10 H42 V40 L62 78 H18 L38 40Z" fill="#fff"/>` +
      `<path d="M14 82 L24 66 H56 L66 82 C68 86 66 88 62 88 H18 C14 88 12 86 14 82Z" fill="#000"/><circle cx="34" cy="76" r="3" fill="#fff"/><circle cx="46" cy="80" r="2" fill="#fff"/>`
  );
}

export function bellArt() {
  return svg(
    '0 0 100 100',
    `<path d="M50 8 C53 8 55 10 55 13 C70 16 78 28 78 44 V62 L88 76 H12 L22 62 V44 C22 28 30 16 45 13 C45 10 47 8 50 8Z" fill="#000"/><circle cx="50" cy="86" r="8" fill="#000"/><path d="M33 40 C33 30 40 24 48 23" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`
  );
}

export function phoneArt() {
  return svg(
    '0 0 100 100',
    `<path d="M24 8 L38 8 L46 30 L36 38 C42 52 50 60 64 66 L72 56 L94 64 V78 C94 86 88 92 80 92 C42 90 10 58 8 20 C8 13 14 8 24 8Z" fill="#000"/>`
  );
}

export function crownArt() {
  return svg('0 0 100 70', `<path d="M6 22 L28 40 L50 6 L72 40 L94 22 L84 62 H16Z" fill="#000"/><rect x="16" y="56" width="68" height="8" fill="#fff"/><rect x="14" y="62" width="72" height="6" fill="#000"/><circle cx="6" cy="20" r="5" fill="#000"/><circle cx="50" cy="6" r="5" fill="#000"/><circle cx="94" cy="20" r="5" fill="#000"/>`);
}

export function houseArt() {
  return svg(
    '0 0 100 100',
    `<g fill="none" stroke="#000" stroke-width="2.4" stroke-linejoin="round"><path d="M10 48 L50 12 L90 48"/><path d="M20 40 V90 H80 V40"/><rect x="42" y="62" width="16" height="28"/><rect x="26" y="52" width="12" height="12"/><rect x="62" y="52" width="12" height="12"/><path d="M66 26 V14 H74 V33"/></g>`
  );
}

export function treeArt() {
  return svg('0 0 80 100', `<g fill="none" stroke="#000" stroke-width="2.4" stroke-linejoin="round"><path d="M40 6 C58 6 70 20 66 36 C78 42 76 62 60 64 H20 C4 62 2 42 14 36 C10 20 22 6 40 6Z"/><path d="M36 64 V94 H44 V64"/><path d="M40 64 V48 M40 54 L50 44 M40 58 L30 48"/></g>`);
}

export function rocketArt() {
  return svg(
    '0 0 60 100',
    `<path d="M30 4 C44 16 48 34 46 60 H14 C12 34 16 16 30 4Z" fill="#000"/><circle cx="30" cy="32" r="7" fill="#fff"/><circle cx="30" cy="32" r="4" fill="#000"/>` +
      `<path d="M14 46 L2 70 L14 64Z M46 46 L58 70 L46 64Z" fill="#000"/><path d="M20 62 L30 90 L40 62Z" fill="none" stroke="#000" stroke-width="2.4"/>`
  );
}

/** A shopping-tag outline with a hole. */
export function tagArt() {
  return svg('0 0 100 60', `<path d="M2 12 C2 6 6 2 12 2 H74 L98 30 L74 58 H12 C6 58 2 54 2 48Z" fill="#000"/><circle cx="76" cy="30" r="5" fill="#fff"/>`);
}

/** A ribbon banner with folded ends, for headings. */
export function bannerArt() {
  return svg(
    '0 0 200 40',
    `<path d="M0 10 H26 V34 H0 L8 22Z M200 10 H174 V34 H200 L192 22Z" fill="#000"/><path d="M16 30 L26 36 V30Z M184 30 L174 36 V30Z" fill="#000"/><rect x="16" y="4" width="168" height="26" fill="#000"/>` +
      `<rect x="19" y="7" width="162" height="20" fill="none" stroke="#fff" stroke-width="0.8"/>`
  );
}

/** Scalloped frame for kids' pages (cloud-like bumps), w × h mm. */
export function scallopFrameArt(w: number, h: number, inset = 7, bump = 7) {
  const parts: string[] = [];
  const x0 = inset;
  const y0 = inset;
  const x1 = w - inset;
  const y1 = h - inset;
  const nx = Math.max(2, Math.round((x1 - x0) / bump));
  const ny = Math.max(2, Math.round((y1 - y0) / bump));
  const sx = (x1 - x0) / nx;
  const sy = (y1 - y0) / ny;
  parts.push(`M${f(x0)} ${f(y0)}`);
  for (let i = 0; i < nx; i += 1) parts.push(`A${f(sx / 2)} ${f(sx / 2)} 0 0 1 ${f(x0 + (i + 1) * sx)} ${f(y0)}`);
  for (let i = 0; i < ny; i += 1) parts.push(`A${f(sy / 2)} ${f(sy / 2)} 0 0 1 ${f(x1)} ${f(y0 + (i + 1) * sy)}`);
  for (let i = 0; i < nx; i += 1) parts.push(`A${f(sx / 2)} ${f(sx / 2)} 0 0 1 ${f(x1 - (i + 1) * sx)} ${f(y1)}`);
  for (let i = 0; i < ny; i += 1) parts.push(`A${f(sy / 2)} ${f(sy / 2)} 0 0 1 ${f(x0)} ${f(y1 - (i + 1) * sy)}`);
  return svg(
    `0 0 ${f(w)} ${f(h)}`,
    `<path d="${parts.join('')}Z" fill="none" stroke="#000" stroke-width="1.4"/><rect x="${f(x0 + 4)}" y="${f(y0 + 4)}" width="${f(x1 - x0 - 8)}" height="${f(y1 - y0 - 8)}" rx="4" fill="none" stroke="#000" stroke-width="0.4" stroke-dasharray="1.6 1.6"/>`
  );
}

/** Art-deco corner fan for menus and invitations (top-left; flip for the others). */
export function decoCornerArt() {
  const rays: string[] = [];
  for (let i = 0; i <= 6; i += 1) {
    const a = (i / 6) * (Math.PI / 2);
    rays.push(`M2 2 L${f(2 + 30 * Math.cos(a))} ${f(2 + 30 * Math.sin(a))}`);
  }
  return svg(
    '0 0 40 40',
    `<g fill="none" stroke="#000"><path d="M2 38 V2 H38" stroke-width="1.4"/><path d="M6 38 V6 H38" stroke-width="0.5"/><path d="${rays.join(' ')}" stroke-width="0.4"/>` +
      `<path d="M2 24 A22 22 0 0 0 24 2" stroke-width="0.9"/></g><path d="M2 2 L12 2 L2 12Z" fill="#000"/>`
  );
}

/** A thumb-up style "approved" tick in a circle (forms, reward charts). */
export function tickBadgeArt() {
  return svg('0 0 100 100', `<circle cx="50" cy="50" r="46" fill="#000"/><path d="M27 52 L43 68 L75 34" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`);
}

/** A warning triangle with an exclamation mark (awareness posters). */
export function warningArt() {
  return svg('0 0 100 90', `<path d="M50 4 L97 86 H3Z" fill="#000" stroke-linejoin="round"/><path d="M50 18 L84 79 H16Z" fill="#fff"/><path d="M46 36 H54 L52.5 62 H47.5Z" fill="#000"/><circle cx="50" cy="70" r="4.2" fill="#000"/>`);
}

/** A generic person silhouette for photo boxes. */
export function personArt() {
  return svg('0 0 80 100', `<circle cx="40" cy="32" r="18" fill="#000"/><path d="M6 98 C6 72 20 58 40 58 C60 58 74 72 74 98Z" fill="#000"/>`);
}
