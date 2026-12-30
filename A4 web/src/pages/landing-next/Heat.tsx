/** 2. Close up on the thermal head: dots burn in row by row while the view pulls back to the whole page. */
import { useEffect, useRef } from 'react';

import { calm, gsap, useRise, useScroll } from './motion';

const CELLS = 250;
const SIZE = 2000;

/** A child's alphabet page: big letters stay crisp and the shaded apple shows how dots make grey. */
function drawPage(c: CanvasRenderingContext2D) {
  const ink = '#0d0f0e';
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 1000, 1000);
  c.fillStyle = ink;
  c.textAlign = 'center';
  c.font = '900 300px Switzer, sans-serif';
  c.letterSpacing = '-8px';
  c.fillText('Aa', 270, 330);
  c.letterSpacing = '0px';
  // The apple.
  const body = new Path2D('M690 250 C620 205 505 235 500 375 C496 500 575 620 640 620 C668 620 676 606 700 606 C724 606 732 620 760 620 C825 620 904 500 900 375 C895 235 780 205 710 250 C703 254 697 254 690 250Z');
  const shade = c.createRadialGradient(600, 330, 20, 690, 430, 270);
  shade.addColorStop(0, '#f4f4f4');
  shade.addColorStop(0.28, '#b8b8b8');
  shade.addColorStop(0.7, '#5a5a5a');
  shade.addColorStop(1, '#161616');
  c.fillStyle = shade;
  c.fill(body);
  c.lineWidth = 9;
  c.strokeStyle = ink;
  c.stroke(body);
  c.lineWidth = 20;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(700, 262);
  c.quadraticCurveTo(700, 180, 738, 128);
  c.stroke();
  const leaf = c.createLinearGradient(730, 190, 880, 110);
  leaf.addColorStop(0, '#222');
  leaf.addColorStop(1, '#bbb');
  c.fillStyle = leaf;
  c.fill(new Path2D('M728 192 C750 110 830 84 900 104 C880 176 806 214 728 192Z'));
  // Lines to write on, with the word to trace.
  c.fillStyle = ink;
  c.font = '700 84px Switzer, sans-serif';
  c.fillText('A for Apple', 262, 560);
  c.lineWidth = 5;
  [710, 900].forEach((y) => {
    c.setLineDash([]);
    c.beginPath();
    c.moveTo(50, y);
    c.lineTo(950, y);
    c.stroke();
  });
  c.setLineDash([16, 18]);
  c.beginPath();
  c.moveTo(50, 805);
  c.lineTo(950, 805);
  c.stroke();
  c.setLineDash([12, 13]);
  c.lineWidth = 6;
  c.font = '700 210px Switzer, sans-serif';
  c.letterSpacing = '26px';
  c.strokeText('Apple', 510, 898);
}

/** The page as thermal dots: darker areas get bigger dots. */
async function halftone() {
  await Promise.all([document.fonts.load('900 40px Switzer'), document.fonts.load('700 40px Switzer')]).catch(() => undefined);
  const page = document.createElement('canvas');
  page.width = page.height = 1000;
  drawPage(page.getContext('2d')!);
  const small = document.createElement('canvas');
  small.width = small.height = CELLS;
  const s = small.getContext('2d', { willReadFrequently: true })!;
  s.imageSmoothingQuality = 'high';
  s.drawImage(page, 0, 0, CELLS, CELLS);
  const px = s.getImageData(0, 0, CELLS, CELLS).data;
  const out = document.createElement('canvas');
  out.width = out.height = SIZE;
  const c = out.getContext('2d')!;
  const cell = SIZE / CELLS;
  c.fillStyle = '#0d0f0e';
  c.beginPath();
  for (let y = 0; y < CELLS; y++) {
    // A few rows per frame, so scrolling stays smooth while the dots are laid.
    if (y && y % 12 === 0) {
      c.fill();
      await new Promise(requestAnimationFrame);
      c.beginPath();
    }
    for (let x = 0; x < CELLS; x++) {
      const dark = 1 - px[(y * CELLS + x) * 4] / 255;
      if (dark < 0.06) continue;
      const r = cell * 0.62 * Math.sqrt(dark);
      const cx = (x + 0.5) * cell;
      const cy = (y + 0.5) * cell;
      c.moveTo(cx + r, cy);
      c.arc(cx, cy, r, 0, Math.PI * 2);
    }
  }
  c.fill();
  return out;
}

const FACTS = [
  { big: '₹0', small: 'spent on ink or toner' },
  { big: '300 dpi', small: 'on the A4 HD, 203 on the A4 Lite' },
  { big: 'Battery', small: 'prints where there is no plug point' },
  { big: 'Quiet', small: 'enough for a court corridor or a study table' },
];

export function Heat() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const state = useRef({ p: calm() ? 1 : 0, dots: null as HTMLCanvasElement | null });
  const paint = useRef<() => void>(() => undefined);
  useRise(title);

  useEffect(() => {
    const el = canvas.current!;
    const c = el.getContext('2d')!;
    paint.current = () => {
      const { p, dots } = state.current;
      const w = el.width;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = '#fff';
      c.fillRect(0, 0, w, w);
      if (!dots) return;
      // The head runs down the page over the first 80%, then the finished picture rests.
      const row = Math.min(1, 0.16 + (p / 0.8) * 0.84);
      const out = gsap.parseEase('power2.inOut')(Math.min(1, p / 0.85));
      const zoom = 5.2 + (1 - 5.2) * out;
      const cx = 0.5;
      const cy = row * (1 - out) + 0.5 * out;
      const scale = w * zoom;
      const ox = w / 2 - cx * scale;
      const oy = w / 2 - cy * scale;
      const y = oy + row * scale;
      c.save();
      c.beginPath();
      c.rect(0, 0, w, y);
      c.clip();
      c.drawImage(dots, ox, oy, scale, scale);
      if (row < 1) {
        // Fresh dots are still hot: only the black turns to ember, the white paper stays white.
        const hot = Math.max(26, scale * 0.035);
        const glow = c.createLinearGradient(0, y - hot, 0, y);
        glow.addColorStop(0, '#000');
        glow.addColorStop(0.6, '#a63a17');
        glow.addColorStop(1, '#ff9b6e');
        c.globalCompositeOperation = 'lighten';
        c.fillStyle = glow;
        c.fillRect(0, y - hot, w, hot);
      }
      c.restore();
      if (row < 1) {
        const t = Math.max(3, w * 0.006);
        c.fillStyle = 'rgba(255,155,110,.28)';
        c.fillRect(0, y - t * 2, w, t * 5);
        c.fillStyle = '#ff7a45';
        c.fillRect(0, y, w, t);
      }
    };
    const fit = () => {
      const size = Math.round(el.clientWidth * Math.min(window.devicePixelRatio, 2));
      if (size && size !== el.width) el.width = el.height = size;
      paint.current();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    let gone = false;
    // Drawn just before it is needed.
    const eye = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        eye.disconnect();
        void halftone().then((dots) => {
          if (gone) return;
          state.current.dots = dots;
          paint.current();
        });
      },
      { rootMargin: '1200px' },
    );
    eye.observe(el);
    return () => {
      gone = true;
      ro.disconnect();
      eye.disconnect();
    };
  }, []);

  useScroll(root, (el) => {
    gsap.to(state.current, { p: 1, ease: 'none', onUpdate: () => paint.current(), scrollTrigger: { trigger: el, start: 'top 40%', end: 'bottom bottom', scrub: 0.4 } });
    // One reason for each stretch of the page that has burned in.
    gsap.utils.toArray<HTMLElement>('.ln-heat-facts > div', el).forEach((fact, i) => {
      gsap.from(fact, { opacity: 0, y: 26, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: el, start: () => `top+=${el.offsetHeight * (0.06 + i * 0.13)} top`, toggleActions: 'play none none reverse' } });
    });
  });

  return (
    <section ref={root} id="heat" className="ln-heat" data-section>
      <div className="ln-heat-pin ln-wrap">
        <div className="ln-heat-copy">
          <h2 ref={title}>No ink. Every dot is a touch of heat.</h2>
          <p>The paper darkens where the print head warms it. So there are no cartridges to buy, nothing to spill, and nothing to dry out in a drawer.</p>
          <dl className="ln-heat-facts">
            {FACTS.map((f) => (
              <div key={f.big}>
                <dt>{f.big}</dt>
                <dd>{f.small}</dd>
              </div>
            ))}
          </dl>
        </div>
        <canvas ref={canvas} className="ln-heat-art" width={900} height={900} role="img" aria-label="An A for Apple page appearing dot by dot on thermal paper" />
      </div>
    </section>
  );
}
