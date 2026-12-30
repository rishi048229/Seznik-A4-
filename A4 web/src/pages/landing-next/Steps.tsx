/**
 * 3. How it works: a real phone in 3D with the app's own screens, the real printer photo, and the page from the app's
 * print preview coming out. Rive plays the signal between them and the tick.
 */
import { Fit, Layout, RuntimeLoader, useRive } from '@rive-app/react-webgl2';
import wasm from '@rive-app/webgl2/rive.wasm?url';
import { useEffect, useRef, useState } from 'react';

import { PRINTER_PHOTO_INFO } from '~/components/PrinterPhoto';
import { useScheme } from '~/lib/theme';

import type { Pose } from '../site/home/devices3d';
import { calm, gsap, useRise } from './motion';
import flow from './rive/print-flow.riv?url';
import { useDevices } from '../site/home/useDevices';

// Rive's engine is served by our own site, not by a public CDN.
RuntimeLoader.setWasmUrl(wasm);

const INFO = PRINTER_PHOTO_INFO['a4-lite'];
const STEPS = [
  { id: 'pair', title: 'Pair it once', text: 'Turn the printer on and open the app. It finds your Seznik over Bluetooth.' },
  { id: 'print', title: 'Press print', text: 'Send any page from your phone, or from Chrome or Edge on a computer.' },
  { id: 'done', title: 'Take the page', text: 'A full A4 sheet, ready to hand over. Nothing to dry.' },
];

const BASE: Pose = { az: 0, el: 4, dist: 4.9, tx: 0, ty: 0, tz: 0, lx: 0, ly: 0, lz: 0, lr: 0, lid: 0, px: -0.92, py: 0, pz: 0, prx: -6, pry: 34, prz: -3 };
/** One view of the phone for each step: from its left, close to front on, and from its right side. */
const VIEWS: Partial<Pose>[] = [
  { px: -0.92, py: 0, pz: 0, prx: -6, pry: 34, prz: -3 },
  { px: -0.86, py: 0, pz: 0.42, prx: -3, pry: 13, prz: 0 },
  { px: -0.95, py: 0, pz: -0.1, prx: -14, pry: -30, prz: 5 },
];
const SCREEN = [0, 1, 1];

export function Steps() {
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const scheme = useScheme();
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0);
  const [seen, setSeen] = useState(false);
  const byHand = useRef(false);
  useRise(title);
  const { devices } = useDevices(canvas, BASE, { phone: [`/screens/home-${scheme}.webp`, `/screens/preview-${scheme}.webp`] });
  const { rive, RiveComponent } = useRive({ src: flow, animations: 'pair', autoplay: false, layout: new Layout({ fit: Fit.Contain }) });

  useEffect(() => {
    const eye = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { threshold: 0.45 });
    eye.observe(root.current!);
    return () => eye.disconnect();
  }, []);

  useEffect(() => {
    if (!rive || !seen) return;
    rive.stop(['pair', 'print', 'done']);
    rive.play(STEPS[step].id);
  }, [rive, seen, step, run]);

  // One clock for the phone, the page and the move to the next step.
  useEffect(() => {
    if (!devices || !seen) return;
    const sheet = page.current;
    const tl = gsap.timeline();
    tl.to(devices.pose, { ...VIEWS[step], duration: 1.5, ease: 'power3.inOut' }, 0).to(devices.shown, { phone: SCREEN[step], duration: 0.7, ease: 'power2.inOut' }, step === 1 ? 0.25 : 0);
    if (step === 0) tl.to(sheet, { yPercent: -101, rotation: 0, y: 0, duration: 0.5, ease: 'power2.in' }, 0);
    if (step === 1) {
      // The motor pulls the page in three goes.
      tl.set(sheet, { yPercent: -101, rotation: 0, y: 0 }, 0);
      [-68, -34, 0].forEach((yPercent, i) => tl.to(sheet, { yPercent, duration: 0.8, ease: 'power1.inOut' }, 1.5 + i * 0.86));
    }
    if (step === 2) tl.set(sheet, { yPercent: 0 }, 0).to(sheet, { y: 14, rotation: -1.6, duration: 0.8, ease: 'power3.out' }, 0);
    tl.call(() => { if (!byHand.current && step < 2) setStep(step + 1); }, undefined, step === 1 ? 4.5 : 2.8);
    if (calm()) tl.progress(1);
    return () => void tl.kill();
  }, [devices, seen, step, run]);

  return (
    <section ref={root} id="steps" className="ln-steps ln-wrap" data-section>
      <h2 ref={title}>From phone to paper in three steps.</h2>
      <div className="ln-steps-grid">
        <div className="ln-flow" role="img" aria-label="A phone running the Seznik A4 app sends an ABC chart to a Seznik A4 Lite, and the page comes out">
          <div className="ln-flow-printer" style={{ aspectRatio: String(INFO.aspect) }}>
            <img src={INFO.src} alt="" width={2000} height={459} draggable={false} />
            <div className="ln-flow-slot" style={{ top: `${INFO.slot.y * 100}%`, left: `${INFO.slot.x0 * 100}%`, width: `${(INFO.slot.x1 - INFO.slot.x0) * 100}%` }}>
              <div ref={page} className="ln-flow-page">
                <img src="/screens/preview-light.webp" alt="" draggable={false} />
              </div>
            </div>
          </div>
          <canvas ref={canvas} className="ln-flow-phone" />
          <RiveComponent className="ln-flow-rive" />
        </div>
        <ol>
          {STEPS.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                aria-current={i === step ? 'step' : undefined}
                onClick={() => {
                  byHand.current = true;
                  setSeen(true);
                  setStep(i);
                  setRun((n) => n + 1);
                }}>
                <span className="ln-num">{i + 1}</span>
                <span>
                  <b>{s.title}</b>
                  <small>{s.text}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
