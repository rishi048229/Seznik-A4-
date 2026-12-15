/**
 * Motion graphic of thermal printing: a print head sweeps down a sheet of heat-sensitive paper and the
 * dots it heats glow, then turn black, spelling out the text. Canvas, paused when off screen.
 */
import { useEffect, useRef } from 'react';

const INK = [21, 26, 23];
const HEAT = [255, 138, 92];
const PAPER_DOT = [226, 231, 228];

export function ThermalDots({ lines = ['NO INK.', 'EVER.'], cols = 84, className }: { lines?: string[]; cols?: number; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const text = lines.join('|');

  useEffect(() => {
    const lines = text.split('|');
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Text mask at grid resolution.
    const rowsPerLine = Math.round(cols / Math.max(...lines.map((l) => l.length)) * 1.25);
    const pad = 3;
    const rows = rowsPerLine * lines.length + pad * 2;
    const mask = document.createElement('canvas');
    mask.width = cols;
    mask.height = rows;
    const m = mask.getContext('2d', { willReadFrequently: true });
    if (!m) return;
    m.fillStyle = '#000';
    m.textBaseline = 'middle';
    m.textAlign = 'center';
    lines.forEach((line, i) => {
      let size = rowsPerLine * 1.05;
      m.font = `900 ${size}px Switzer, Inter, sans-serif`;
      while (m.measureText(line).width > cols - 4 && size > 4) {
        size -= 0.5;
        m.font = `900 ${size}px Switzer, Inter, sans-serif`;
      }
      m.fillText(line, cols / 2, pad + rowsPerLine * i + rowsPerLine / 2 + 1);
    });
    const data = m.getImageData(0, 0, cols, rows).data;
    const on = new Uint8Array(cols * rows);
    for (let i = 0; i < cols * rows; i++) on[i] = data[i * 4 + 3] > 110 ? 1 : 0;

    let width = 0;
    let height = 0;
    let cell = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      cell = width / cols;
      height = cell * rows;
      canvas.style.height = `${height}px`;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduce) draw(rows + 20);
    });
    ro.observe(canvas);

    const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;

    /** head = rows printed so far (fractional). */
    function draw(head: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const r = cell * 0.36;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const cx = x * cell + cell / 2;
          const cy = y * cell + cell / 2;
          const printed = on[y * cols + x] === 1 && y < head;
          let color: string;
          let radius = r * 0.55;
          if (printed) {
            const age = head - y;
            color = age < 5 ? mix(HEAT, INK, age / 5) : `rgb(${INK.join(',')})`;
            radius = r * (age < 2 ? 1.25 : 1.05);
          } else {
            color = `rgb(${PAPER_DOT.join(',')})`;
          }
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (head > 0 && head < rows) {
        const y = head * cell;
        const g = ctx.createLinearGradient(0, y - cell * 3, 0, y + cell * 1.5);
        g.addColorStop(0, 'rgba(255,138,92,0)');
        g.addColorStop(0.75, 'rgba(255,176,122,0.55)');
        g.addColorStop(1, 'rgba(255,241,199,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, y - cell * 3, width, cell * 4.5);
        ctx.fillStyle = 'rgba(20,27,24,0.9)';
        ctx.fillRect(0, y + cell * 0.6, width, Math.max(2, cell * 0.35));
      }
    }

    if (reduce) {
      draw(rows + 20);
      return () => ro.disconnect();
    }

    const PRINT_MS = 3600;
    const HOLD_MS = 2200;
    let start = performance.now();
    let frame = 0;
    let visible = false;
    const tick = (now: number) => {
      const t = now - start;
      if (t > PRINT_MS + HOLD_MS) start = now;
      const head = Math.min(rows + 6, ((now - start) / PRINT_MS) * (rows + 6));
      draw(head);
      frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !visible) {
        visible = true;
        start = performance.now();
        frame = requestAnimationFrame(tick);
      } else if (!entry.isIntersecting && visible) {
        visible = false;
        cancelAnimationFrame(frame);
      }
    });
    io.observe(canvas);
    draw(0);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
    };
  }, [text, cols]);

  return <canvas ref={canvasRef} className={className} style={{ width: '100%', display: 'block' }} aria-label={text.replace(/[|]/g, ' ')} role="img" />;
}
