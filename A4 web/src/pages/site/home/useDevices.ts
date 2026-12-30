/** Puts the 3D devices in a canvas: loads them just before they are needed and draws only while they are on screen. */
import { useEffect, useRef, useState, type RefObject } from 'react';

import type { Devices, Pose } from './devices3d';
import { gsap } from 'gsap';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scenes are built one after another, each in a quiet moment, never two at once in the middle of a scroll. */
let line: Promise<unknown> = Promise.resolve();
const quiet = () => new Promise<void>((go) => ('requestIdleCallback' in window ? window.requestIdleCallback(() => go(), { timeout: 700 }) : setTimeout(go, 60)));

export function useDevices(canvas: RefObject<HTMLCanvasElement | null>, start: Pose, screens: { laptop?: string[]; phone?: string[] }) {
  const [devices, setDevices] = useState<Devices | null>(null);
  const [failed, setFailed] = useState(false);
  const first = useRef({ start, screens });
  const key = JSON.stringify(screens);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false;
    let undo: (() => void) | undefined;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        line = line
          .then(quiet)
          .then(() => import('./devices3d'))
          .then(async ({ createDevices }) => {
            if (gone) return;
            const made = createDevices(el, first.current.start, { laptop: Boolean(first.current.screens.laptop), phone: Boolean(first.current.screens.phone) });
            undo = () => made.dispose();
            await made.warm();
            if (gone) return;
            const size = new ResizeObserver(() => el.clientWidth && made.resize(el.clientWidth, el.clientHeight));
            size.observe(el);
            let seen = false;
            const eye = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
            eye.observe(el);
            const tick = (_: number, delta: number) => {
              if (seen && !document.hidden) made.render(Math.min(delta / 1000, 0.05));
            };
            gsap.ticker.add(tick);
            const point = (e: PointerEvent) => made.pointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
            if (!calm()) window.addEventListener('pointermove', point, { passive: true });
            setDevices(made);
            undo = () => {
              gsap.ticker.remove(tick);
              window.removeEventListener('pointermove', point);
              size.disconnect();
              eye.disconnect();
              made.dispose();
              setDevices(null);
            };
          })
          .catch(() => !gone && setFailed(true));
      },
      { rootMargin: '2600px' },
    );
    near.observe(el);
    return () => {
      gone = true;
      near.disconnect();
      undo?.();
    };
  }, [canvas]);

  useEffect(() => {
    const now = JSON.parse(key) as typeof screens;
    if (now.laptop) devices?.screens('laptop', now.laptop);
    if (now.phone) devices?.screens('phone', now.phone);
  }, [devices, key]);

  return { devices, failed };
}
