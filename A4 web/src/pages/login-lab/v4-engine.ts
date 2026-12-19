/**
 * V4 dot-matrix engine: a full-bleed grid of dots on one canvas. It "thermally prints" the wordmark and an
 * A4 sheet outline as a print head sweeps down, reacts to the pointer and to focus ripples, scatters red on
 * error, scans while loading, and on success bursts into particles that form a check and then the app logo.
 *
 * Phone port: this is a pure dot field + shared values, so it maps onto a Skia canvas (drawPoints / Atlas)
 * driven by a Reanimated clock. No DOM APIs are used for the drawing itself except the offscreen text mask.
 */

export type V4Layout = { panel: { x: number; y: number; w: number; h: number } };
export type V4Engine = {
  setLayout(l: V4Layout): void;
  setDark(dark: boolean): void;
  setPaused(p: boolean): void;
  setPointer(x: number | null, y?: number): void;
  setLoading(on: boolean): void;
  ripple(x: number, y: number, strength?: number): void;
  error(): void;
  success(cx: number, cy: number, panelW: number): void;
  successEnd(): void;
  destroy(): void;
};

const LOGO_S =
  'M242.99 197.23C235.52 189.13 226.95 181.86 218.92 174.32C208.48 164.52 198.04 154.72 187.61 144.92C177.94 135.84 168.26 126.76 158.59 117.68C154.54 113.88 150.49 110.08 146.44 106.27L253.99 106.27L253.99 54.08L253.72 54.08L145.96 54.08L127.02 54.08C111.93 54.08 98.03 61.61 89.85 74.23C81.62 86.93 80.37 102.68 86.50 116.37C88.79 121.47 92.45 125.92 96.67 130.36L202.50 229.73L79.49 229.73L79.49 230.31L79.49 281.93L205.24 281.93C222.16 281.93 237.91 273.60 247.37 259.66C256.92 245.59 258.90 227.88 252.68 212.28C250.44 206.65 247.09 201.66 242.99 197.23';

import { plotText } from './v4-font';

const LEVELS = 8;
const FONT_FAMILY = 'Switzer, Inter, "Segoe UI", system-ui, sans-serif';
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOut = (t: number) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

type Ripple = { x: number; y: number; t0: number; s: number; speed: number; life: number };
type Band = { y: number; s: number; th: number };

type Particles = {
  t0: number;
  n: number;
  sx: Float32Array;
  sy: Float32Array;
  bx: Float32Array;
  by: Float32Array;
  cx: Float32Array;
  cy: Float32Array;
  lx: Float32Array;
  ly: Float32Array;
  white: Uint8Array;
  d1: Float32Array;
  d2: Float32Array;
};

export function createEngine(canvas: HTMLCanvasElement, opts: { dark: boolean; reduced: boolean }): V4Engine {
  const ctx = canvas.getContext('2d')!;
  let dark = opts.dark;
  const reduced = opts.reduced;
  let paused = false;
  let visible = true;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let cell = 10;
  let cols = 0;
  let rows = 0;
  let n = 0;
  let mask = new Float32Array(0);
  let shown = new Uint8Array(0);
  let heat = new Float32Array(0);
  let rvx = new Float32Array(0);
  let rvy = new Float32Array(0);
  let lvl = new Uint8Array(0);
  let cls = new Uint8Array(0);
  let xs = new Float32Array(0);
  let ys = new Float32Array(0);
  let panel = { x: 0, y: 0, w: 0, h: 0 };
  let raf = 0;
  const born = performance.now();
  let last = born;
  let introStart = born + 250;
  const INTRO_MS = 2600;
  let revealRow = 0;
  let introDone = reduced;
  let nextSweep = born + 11000;
  let sweepStart = 0;
  let loading = false;
  let errT0 = -1e9;
  let pointer: { x: number; y: number } | null = null;
  let pSmooth = { x: -9999, y: -9999, a: 0 };
  const ripples: Ripple[] = [];
  let particles: Particles | null = null;
  let staticSuccess = false;

  /* -------------------------------------------------------- layout + masks */
  const buildMasks = () => {
    mask.fill(0);
    if (!cols || !rows) return;
    const lay = document.createElement('canvas');
    lay.width = cols;
    lay.height = rows;
    const c = lay.getContext('2d', { willReadFrequently: true })!;
    const compact = W < 600;
    const wide = W >= 980;

    // Sheet outline + faint fill, A4 proportions, centred on the panel.
    const pcx = (panel.x + panel.w / 2) / cell;
    const pcy = (panel.y + panel.h / 2) / cell;
    const pw = panel.w / cell;
    const ph = panel.h / cell;
    let sw = Math.max(pw + 84 / cell * 1, pw + 7);
    let sh = sw * 1.414;
    const maxH = rows - 2;
    if (sh > maxH) {
      sh = maxH;
      sw = Math.max(pw + 4, sh / 1.414);
    }
    sh = Math.max(sh, ph + 6);
    const x0 = Math.round(pcx - sw / 2);
    const y0 = Math.round(clamp(pcy - sh / 2, 1, Math.max(1, rows - sh - 1)));
    const x1 = Math.round(x0 + sw);
    const y1 = Math.round(y0 + sh);
    const fold = Math.max(5, Math.round(sw * 0.1));
    c.clearRect(0, 0, cols, rows);
    c.fillStyle = 'rgba(0,0,0,0.11)';
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.fillStyle = 'rgba(0,0,0,0.75)';
    c.fillRect(x0, y0, x1 - x0, 1);
    c.fillRect(x0, y1 - 1, x1 - x0, 1);
    c.fillRect(x0, y0, 1, y1 - y0);
    c.fillRect(x1 - 1, y0, 1, y1 - y0);
    // folded corner: cut the corner, draw the flap
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.moveTo(x1 - fold, y0 - 1);
    c.lineTo(x1 + 1, y0 - 1);
    c.lineTo(x1 + 1, y0 + fold);
    c.closePath();
    c.fill();
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(0,0,0,0.5)';
    c.beginPath();
    c.moveTo(x1 - fold, y0);
    c.lineTo(x1 - fold, y0 + fold);
    c.lineTo(x1, y0 + fold);
    c.closePath();
    c.fill();
    for (let k = 0; k <= fold; k++) c.fillRect(x1 - fold + k, y0 + k, 1, 1);
    // crop marks outside the corners
    const cm = 5;
    for (const [cx, cy, sx, sy] of [[x0 - 3, y0 - 3, -1, -1], [x1 + 3, y0 - 3, 1, -1], [x0 - 3, y1 + 3, -1, 1], [x1 + 3, y1 + 3, 1, 1]] as const) {
      for (let k = 0; k < cm; k++) {
        c.fillRect(cx - (sx < 0 ? k : 0) + (sx > 0 ? k : 0), cy, 1, 1);
        c.fillRect(cx, cy - (sy < 0 ? k : 0) + (sy > 0 ? k : 0), 1, 1);
      }
    }
    const sheet = c.getImageData(0, 0, cols, rows).data;
    for (let i = 0; i < n; i++) mask[i] = (sheet[i * 4 + 3] ?? 0) / 255;

    // Wordmark + tagline, thresholded to crisp dots.
    const t = document.createElement('canvas');
    t.width = cols;
    t.height = rows;
    const tc = t.getContext('2d', { willReadFrequently: true })!;
    tc.fillStyle = '#000';
    tc.textBaseline = 'alphabetic';
    const fit = (text: string, weight: number, maxW: number, size: number) => {
      let s = size;
      tc.font = `${weight} ${s}px ${FONT_FAMILY}`;
      while (tc.measureText(text).width > maxW && s > 4) {
        s -= 0.5;
        tc.font = `${weight} ${s}px ${FONT_FAMILY}`;
      }
      return s;
    };
    if (wide) {
      const left = Math.round(W * 0.06 / cell);
      const maxW = Math.min(W * 0.38, 560) / cell;
      const size = fit('seznik', 900, maxW, 60);
      const baseY = Math.round(rows * 0.43);
      tc.textAlign = 'left';
      tc.fillText('seznik', left, baseY);
      // Tagline in a real 5x7 dot-matrix font, one font pixel per grid dot.
      const lines = ['NO INK.', 'EVER.'];
      const top = baseY + Math.round(size * 0.26);
      lines.forEach((line, k) => plotText(line, (x, y) => tc.fillRect(left + 1 + x, top + k * 10 + y, 1, 1)));
    } else {
      const maxW = Math.min(W * (compact ? 0.74 : 0.4), compact ? 320 : 380) / cell;
      const size = fit('seznik', 900, maxW, 40);
      tc.textAlign = 'center';
      const baseY = Math.round(compact ? Math.min(panel.y / cell - 4, size + 2) : Math.min(panel.y / cell - 6, size + 4));
      tc.fillText('seznik', Math.round(cols / 2), Math.max(size * 0.8, baseY));
    }
    const text = tc.getImageData(0, 0, cols, rows).data;
    for (let i = 0; i < n; i++) if ((text[i * 4 + 3] ?? 0) > 105) mask[i] = 1;
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cell = W >= 980 ? 10 : W >= 600 ? 9 : 8;
    cols = Math.ceil(W / cell) + 1;
    rows = Math.ceil(H / cell) + 1;
    n = cols * rows;
    mask = new Float32Array(n);
    shown = new Uint8Array(n);
    heat = new Float32Array(n);
    lvl = new Uint8Array(n);
    cls = new Uint8Array(n);
    xs = new Float32Array(n);
    ys = new Float32Array(n);
    rvx = new Float32Array(n);
    rvy = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      rvx[i] = Math.random() * 2 - 1;
      rvy[i] = Math.random() * 2 - 1;
    }
    if (introDone) shown.fill(1);
    else revealRow = 0;
    buildMasks();
    kick();
  };

  /* -------------------------------------------------------- success particles */
  const sampleSuccess = (cx: number, cy: number, panelW: number) => {
    const S = clamp(panelW * 0.62, 150, 250);
    const step = Math.max(5.4, S / 38);
    // check mark
    const cM = document.createElement('canvas');
    const R = 120;
    cM.width = R;
    cM.height = R;
    const cc = cM.getContext('2d', { willReadFrequently: true })!;
    cc.strokeStyle = '#000';
    cc.lineWidth = 20;
    cc.lineCap = 'round';
    cc.lineJoin = 'round';
    cc.beginPath();
    cc.moveTo(22, 64);
    cc.lineTo(50, 92);
    cc.lineTo(100, 30);
    cc.stroke();
    const cd = cc.getImageData(0, 0, R, R).data;
    const checkPts: number[] = [];
    const cstep = step * 0.62;
    const cg = Math.floor(S / cstep);
    const per = R / cg;
    for (let gy = 0; gy < cg; gy++)
      for (let gx = 0; gx < cg; gx++) {
        const px = Math.floor(gx * per + per / 2);
        const py = Math.floor(gy * per + per / 2);
        if ((cd[(py * R + px) * 4 + 3] ?? 0) > 128) checkPts.push(cx - S / 2 + gx * cstep + cstep / 2, cy - S / 2 + gy * cstep + cstep / 2);
      }
    // logo: rounded green square with the white S, via Path2D hit tests
    const sPath = new Path2D(LOGO_S);
    const hit = document.createElement('canvas').getContext('2d')!;
    const sc = S / 336;
    const logoPts: number[] = [];
    const logoWhite: number[] = [];
    const g = S / step;
    for (let gy = 0; gy < g; gy++)
      for (let gx = 0; gx < g; gx++) {
        const u = (gx + 0.5) * (336 / g);
        const v = (gy + 0.5) * (336 / g);
        const rx = Math.min(u, 336 - u);
        const ry = Math.min(v, 336 - v);
        const corner = 68;
        if (rx < corner && ry < corner && Math.hypot(corner - rx, corner - ry) > corner) continue;
        logoPts.push(cx - S / 2 + u * sc, cy - S / 2 + v * sc);
        logoWhite.push(hit.isPointInPath(sPath, u, v) ? 1 : 0);
      }
    const N = Math.max(logoPts.length / 2, checkPts.length / 2) | 0;
    const p: Particles = {
      t0: performance.now(),
      n: N,
      sx: new Float32Array(N),
      sy: new Float32Array(N),
      bx: new Float32Array(N),
      by: new Float32Array(N),
      cx: new Float32Array(N),
      cy: new Float32Array(N),
      lx: new Float32Array(N),
      ly: new Float32Array(N),
      white: new Uint8Array(N),
      d1: new Float32Array(N),
      d2: new Float32Array(N),
    };
    const nl = logoPts.length / 2;
    const nc = checkPts.length / 2;
    for (let i = 0; i < N; i++) {
      p.sx[i] = panel.x + Math.random() * panel.w;
      p.sy[i] = panel.y + Math.random() * panel.h;
      const a = Math.random() * Math.PI * 2;
      const r = 120 + Math.random() * 260;
      p.bx[i] = cx + Math.cos(a) * r;
      p.by[i] = cy + Math.sin(a) * r * 0.8;
      const ci = i % nc;
      p.cx[i] = checkPts[ci * 2] ?? cx;
      p.cy[i] = checkPts[ci * 2 + 1] ?? cy;
      const li = i % nl;
      p.lx[i] = logoPts[li * 2] ?? cx;
      p.ly[i] = logoPts[li * 2 + 1] ?? cy;
      p.white[i] = logoWhite[li] ?? 0;
      p.d1[i] = Math.random() * 0.25;
      p.d2[i] = Math.random() * 0.25;
    }
    return p;
  };

  /* -------------------------------------------------------- frame */
  const COL = () =>
    dark
      ? { ink: [0, 224, 102], heat: [255, 168, 104], hot: [255, 236, 200], red: [255, 96, 64] }
      : { ink: [14, 24, 19], heat: [255, 112, 52], hot: [255, 160, 90], red: [214, 50, 30] };

  const frame = (now: number, forceStatic = false) => {
    if (!W || !H) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = forceStatic ? 0 : (now - born) / 1000;
    const c = COL();
    ctx.clearRect(0, 0, W, H);

    // --- bands (print head, idle sweep, loading scan)
    const bands: Band[] = [];
    if (!introDone && !forceStatic) {
      const k = (now - introStart) / INTRO_MS;
      if (k >= 0) {
        const y = k * (H + 260) - 130;
        bands.push({ y, s: 1, th: 130 });
        const row = Math.min(rows, Math.max(0, Math.floor(y / cell)));
        while (revealRow < row) {
          shown.fill(1, revealRow * cols, (revealRow + 1) * cols);
          revealRow++;
        }
      }
      if (k > 1.05) {
        introDone = true;
        shown.fill(1);
      }
    } else if (!reduced) {
      if (loading) {
        const per = 1100;
        bands.push({ y: ((now % per) / per) * (H + 300) - 150, s: 0.95, th: 110 });
        bands.push({ y: (((now + per / 2) % per) / per) * (H + 300) - 150, s: 0.6, th: 90 });
      } else if (now > nextSweep) {
        if (!sweepStart) sweepStart = now;
        const k = (now - sweepStart) / 2800;
        if (k > 1) {
          sweepStart = 0;
          nextSweep = now + 9000;
        } else bands.push({ y: k * (H + 260) - 130, s: 0.5, th: 120 });
      }
    }
    for (const b of bands) {
      const g = ctx.createLinearGradient(0, b.y - b.th, 0, b.y + b.th);
      const h = c.heat;
      g.addColorStop(0, `rgba(${h[0]},${h[1]},${h[2]},0)`);
      g.addColorStop(0.5, `rgba(${h[0]},${h[1]},${h[2]},${dark ? 0.16 * b.s : 0.12 * b.s})`);
      g.addColorStop(1, `rgba(${h[0]},${h[1]},${h[2]},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, b.y - b.th, W, b.th * 2);
    }

    // --- envelopes
    const errAge = (now - errT0) / 1000;
    const errEnv = errAge < 0 || errAge > 1.4 ? 0 : errAge < 0.12 ? errAge / 0.12 : Math.pow(1 - (errAge - 0.12) / 1.28, 2);
    let dim = 0;
    let sAge = -1;
    if (particles) {
      sAge = staticSuccess ? 1.6 : (now - particles.t0) / 1000;
      dim = sAge < 0.4 ? sAge / 0.4 : sAge > 3.0 ? Math.max(0, 1 - (sAge - 3.0) / 0.4) : 1;
      if (sAge > 3.5 && !staticSuccess) particles = null;
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]!;
      if ((now - r.t0) / 1000 > r.life) ripples.splice(i, 1);
    }
    // pointer smoothing
    if (pointer && !reduced) {
      pSmooth.x = pSmooth.a < 0.02 ? pointer.x : pSmooth.x + (pointer.x - pSmooth.x) * Math.min(1, dt * 14);
      pSmooth.y = pSmooth.a < 0.02 ? pointer.y : pSmooth.y + (pointer.y - pSmooth.y) * Math.min(1, dt * 14);
      pSmooth.a = Math.min(1, pSmooth.a + dt * 6);
    } else pSmooth.a = Math.max(0, pSmooth.a - dt * 4);
    const PR = 120;
    const usePointer = pSmooth.a > 0.02;
    const decay = Math.exp(-dt * 1.7);

    // --- per-dot pass
    const buckets = 3 * LEVELS;
    for (let row = 0; row < rows; row++) {
      const y = (row + 0.5) * cell;
      for (let col = 0; col < cols; col++) {
        const i = row * cols + col;
        const x = (col + 0.5) * cell;
        let v = 0.1 + (forceStatic || reduced ? 0 : 0.05 * Math.sin(col * 0.12 + row * 0.08 + t * 0.7));
        const m = shown[i] ? (mask[i] ?? 0) : 0;
        v += m * 0.92;
        // heat from bands
        let hAdd = 0;
        for (let b = 0; b < bands.length; b++) {
          const bd = bands[b]!;
          const d = Math.abs(y - bd.y);
          if (d < bd.th) {
            const q = 1 - d / bd.th;
            hAdd += q * q * bd.s * (0.4 + m * 0.9);
          }
        }
        let h = (heat[i] ?? 0) * decay;
        if (hAdd > h) h = hAdd;
        heat[i] = h;
        v += h * 0.9;
        let px = x;
        let py = y;
        let klass = 0;
        // ripples
        for (let r = 0; r < ripples.length; r++) {
          const rp = ripples[r]!;
          const age = (now - rp.t0) / 1000;
          const rad = age * rp.speed;
          const d = Math.hypot(x - rp.x, y - rp.y);
          const k = (d - rad) / 34;
          if (k > -3 && k < 3) v += Math.exp(-k * k) * rp.s * (1 - age / rp.life);
        }
        // magnetic pointer
        if (usePointer) {
          const dx = x - pSmooth.x;
          const dy = y - pSmooth.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < PR * PR) {
            const d = Math.sqrt(d2) || 1;
            const f = Math.pow(1 - d / PR, 2) * pSmooth.a;
            px += (dx / d) * f * 11;
            py += (dy / d) * f * 11;
            v += f * 0.65;
          }
        }
        // error scatter
        if (errEnv > 0.01) {
          px += (rvx[i] ?? 0) * errEnv * 34;
          py += (rvy[i] ?? 0) * errEnv * 34;
          v += errEnv * 0.45;
          if (errEnv > 0.06) klass = 2;
        }
        if (dim > 0) v *= 1 - 0.78 * dim;
        if (klass === 0 && h > 0.22) klass = 1;
        let L = Math.floor(clamp(v, 0, 1) * LEVELS + 0.0001);
        if (L > LEVELS) L = LEVELS;
        lvl[i] = L;
        cls[i] = klass;
        xs[i] = px;
        ys[i] = py;
      }
    }

    // --- draw buckets
    const paths: Path2D[] = [];
    for (let b = 0; b < buckets; b++) paths.push(new Path2D());
    for (let i = 0; i < n; i++) {
      const L = lvl[i]!;
      if (L === 0) continue;
      const r = cell * (0.1 + 0.36 * (L / LEVELS));
      const p = paths[(cls[i]! * LEVELS) + (L - 1)]!;
      const x = xs[i]!;
      const y = ys[i]!;
      p.moveTo(x + r, y);
      p.arc(x, y, r, 0, Math.PI * 2);
    }
    for (let k = 0; k < 3; k++) {
      const col = k === 0 ? c.ink : k === 1 ? c.heat : c.red;
      for (let L = 1; L <= LEVELS; L++) {
        const a = 0.14 + 0.86 * Math.pow(L / LEVELS, 1.15);
        const hot = k === 1 && L >= 7;
        const cc = hot ? c.hot : col;
        ctx.fillStyle = `rgba(${cc[0]},${cc[1]},${cc[2]},${a.toFixed(3)})`;
        ctx.fill(paths[k * LEVELS + (L - 1)]!);
      }
    }

    // --- success particles
    if (particles && sAge >= 0) drawParticles(particles, sAge, c);
  };

  const drawParticles = (p: Particles, age: number, c: ReturnType<typeof COL>) => {
    const alpha = age < 0.1 ? age / 0.1 : age > 3.05 ? Math.max(0, 1 - (age - 3.05) / 0.4) : 1;
    if (alpha <= 0) return;
    const green = new Path2D();
    const white = new Path2D();
    const ink = new Path2D();
    const logoPhase = age > 1.85;
    for (let i = 0; i < p.n; i++) {
      let x: number;
      let y: number;
      if (age < 0.55) {
        const k = easeOut(age / 0.55);
        x = p.sx[i]! + (p.bx[i]! - p.sx[i]!) * k;
        y = p.sy[i]! + (p.by[i]! - p.sy[i]!) * k;
      } else if (age < 1.85) {
        const k = easeInOut((age - 0.55 - p.d1[i]!) / 0.8);
        x = p.bx[i]! + (p.cx[i]! - p.bx[i]!) * k;
        y = p.by[i]! + (p.cy[i]! - p.by[i]!) * k;
        if (age > 1.35) {
          x += Math.sin(age * 9 + i) * 0.5;
          y += Math.cos(age * 8 + i) * 0.5;
        }
      } else {
        const k = easeInOut((age - 1.85 - p.d2[i]!) / 0.75);
        x = p.cx[i]! + (p.lx[i]! - p.cx[i]!) * k;
        y = p.cy[i]! + (p.ly[i]! - p.cy[i]!) * k;
      }
      const r = logoPhase ? cell * 0.4 : cell * 0.36;
      const path = logoPhase ? (p.white[i] ? white : green) : dark ? green : ink;
      path.moveTo(x + r, y);
      path.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgb(0,224,102)';
    if (!dark && !logoPhase) ctx.fillStyle = `rgb(${c.ink[0]},${c.ink[1]},${c.ink[2]})`;
    ctx.fill(logoPhase ? green : dark ? green : ink);
    ctx.fillStyle = '#ffffff';
    if (logoPhase) ctx.fill(white);
    // glow dots at the head of the morph
    ctx.globalAlpha = 1;
  };

  /* -------------------------------------------------------- loop control */
  const busy = (now: number) =>
    !introDone || loading || ripples.length > 0 || pSmooth.a > 0.02 || now - errT0 < 1500 || particles !== null || sweepStart > 0 || now > nextSweep;

  const loop = (now: number) => {
    raf = 0;
    if (paused || !visible) return;
    if (reduced) {
      frame(now, true);
      return; // static: redrawn only on demand
    }
    const b = busy(now);
    if (b || now - last > 40) frame(now);
    raf = requestAnimationFrame(loop);
  };
  const kick = () => {
    if (raf) return;
    if (reduced) {
      raf = requestAnimationFrame(loop);
      return;
    }
    if (!paused && visible) raf = requestAnimationFrame(loop);
  };

  const ro = new ResizeObserver(() => resize());
  ro.observe(canvas);
  const io = new IntersectionObserver((es) => {
    visible = es[es.length - 1]?.isIntersecting ?? true;
    if (visible) kick();
  });
  io.observe(canvas);
  void document.fonts?.ready.then(() => {
    if (!W) return;
    buildMasks();
    kick();
  });
  resize();

  return {
    setLayout(l) {
      panel = l.panel;
      if (!W) return;
      buildMasks();
      kick();
    },
    setDark(d) {
      dark = d;
      kick();
    },
    setPaused(p) {
      paused = p;
      if (!p) kick();
    },
    setPointer(x, y) {
      pointer = x == null ? null : { x, y: y ?? 0 };
      if (x != null) kick();
    },
    setLoading(on) {
      loading = on;
      kick();
    },
    ripple(x, y, strength = 1) {
      if (reduced) return;
      ripples.push({ x, y, t0: performance.now(), s: strength * 0.9, speed: strength > 0.7 ? 560 : 380, life: strength > 0.7 ? 1.3 : 0.7 });
      if (ripples.length > 5) ripples.shift();
      kick();
    },
    error() {
      if (reduced) return;
      errT0 = performance.now();
      kick();
    },
    success(cx, cy, panelW) {
      particles = sampleSuccess(cx, cy, panelW);
      staticSuccess = reduced;
      kick();
    },
    successEnd() {
      if (reduced) {
        particles = null;
        staticSuccess = false;
        kick();
      }
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    },
  };
}
