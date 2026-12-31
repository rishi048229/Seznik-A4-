/**
 * Print from anywhere, filmed: a camera moves over one long desk. It zooms in on the laptop while the page is sent,
 * follows the page through the cloud, looks at the phone taking it, then at the printer, and pulls back to show it all.
 * Every screen and the page are the real ones.
 */
import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import { Cloud, House, Printer, Smartphone } from '~/components/icons/glyph';

import { RealLaptop, RealPhone } from './Devices';
import { useNarrow } from './engine';
import { playInView, useScene } from './scene';
import { PrinterFeed } from './screens';
import { Hand, Later, pointer } from './WorkLive';
import './far-scene.css';

gsap.registerPlugin(MotionPathPlugin);

/** What the camera looks at: a middle point on the desk and how much of the desk must fit in the frame. */
type Shot = { x: number; y: number; w: number; h: number };
const DESK = { w: 2560, h: 1120 };
const ALL: Shot = { x: 1280, y: 570, w: 2500, h: 1090 };
const LAPTOP: Shot = { x: 430, y: 560, w: 760, h: 500 };
const SEND: Shot = { x: 580, y: 500, w: 430, h: 270 };
const PICK: Shot = { x: 430, y: 545, w: 400, h: 250 };
const CLOUD: Shot = { x: 1060, y: 330, w: 860, h: 520 };
const PHONE: Shot = { x: 1560, y: 420, w: 430, h: 400 };
const PRINTER: Shot = { x: 2160, y: 620, w: 760, h: 790 };

/** From the page on the laptop, up through the cloud, down to the phone. */
const FLIGHT = 'M600 700 C680 420 860 300 1060 300 C1290 300 1440 330 1560 380';
const BLUETOOTH = 'M1702 560 C1790 560 1810 430 1912 430';

const STEPS = [
  { at: 'send', icon: House, title: 'Send it from home', text: 'Pick the phone at the office.' },
  { at: 'cloud', icon: Cloud, title: 'Through Seznik cloud', text: 'The page goes to your account.' },
  { at: 'phone', icon: Smartphone, title: 'Your phone takes it', text: 'The app opens the page by itself.' },
  { at: 'print', icon: Printer, title: 'The Seznik prints it', text: 'Full A4, next to that phone.' },
];

export function FarScene() {
  const narrow = useNarrow(760);
  return <Film key={narrow ? 'near' : 'wide'} narrow={narrow} />;
}

function Film({ narrow }: { narrow: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const desk = useRef<HTMLDivElement>(null);
  const cam = useRef<Shot>({ ...ALL });
  const film = useRef<gsap.core.Timeline | null>(null);
  const [step, setStep] = useState(-1);

  const frame = useCallback(() => {
    const box = stage.current;
    const el = desk.current;
    if (!box || !el) return;
    const { x, y, w, h } = cam.current;
    const s = Math.min(box.clientWidth / w, box.clientHeight / h);
    el.style.transform = `translate(${box.clientWidth / 2 - x * s}px, ${box.clientHeight / 2 - y * s}px) scale(${s})`;
  }, []);
  useLayoutEffect(() => {
    const watch = new ResizeObserver(frame);
    if (stage.current) watch.observe(stage.current);
    return () => watch.disconnect();
  }, [frame]);

  useScene(ref, ({ gsap: g }, el) => {
    const q = g.utils.selector(el);
    const [picking, sent] = q('.fr-laptop .lv-shot');
    const [getting, printing] = q('.fr-phone .lv-shot');
    const page = q('.fr-page');
    const [flight, bluetooth] = q('.fr-live');
    const paper = q('.s-pf-paper');
    const light = q('.s-pf-led');
    const home = narrow ? LAPTOP : ALL;
    Object.assign(cam.current, home);
    frame();

    const line = g.timeline({ paused: true, repeat: -1, defaults: { ease: 'power2.inOut' } });
    /** Moves the camera. While it moves the desk is one flat picture (smooth); at rest it is drawn sharp again. */
    const look = (shot: Shot, seconds: number, at?: string | number) =>
      line.to(
        cam.current,
        { ...shot, duration: seconds, ease: 'power3.inOut', onUpdate: frame, onStart: () => desk.current?.classList.add('is-moving'), onComplete: () => desk.current?.classList.remove('is-moving') },
        at,
      );
    const chapter = (name: string, index: number) => line.addLabel(name).call(() => setStep(index), undefined, `${name}+=0.01`);
    const hand = pointer(line, q('.fr-laptop')[0] as HTMLElement);

    line.set(paper, { clipPath: 'inset(0% 0% 100% 0%)' }, 0).set(light, { autoAlpha: 0 }, 0);
    line.set(page, { autoAlpha: 0, xPercent: -50, yPercent: -50 }, 0).set([flight, bluetooth], { strokeDashoffset: 1 }, 0);
    line.set('.fr-laptop', { transformPerspective: 2200, rotationY: 13, rotationX: 3 }, 0).set('.fr-phone', { transformPerspective: 1800, rotationY: -14 }, 0);

    // 1. At home
    line.to({}, { duration: 0.7 });
    chapter('send', 0);
    look(LAPTOP, 1.5, 'send');
    line.to('.fr-laptop', { rotationY: 0, rotationX: 0, duration: 1.5, ease: 'power3.inOut' }, 'send');
    hand.show(60, 70, '-=0.4');
    look(SEND, 1.2);
    hand.go(78, 38, '<0.1');
    hand.press();
    line.to(picking, { opacity: 1, duration: 0.3 }, '-=0.2');
    look(PICK, 1, '<');
    hand.go(51, 53, '<0.3');
    hand.press();
    line.to(sent, { opacity: 1, duration: 0.3 }, '-=0.2');
    look(LAPTOP, 1.1, '<');
    hand.hide('<0.3');

    // 2. Through the cloud
    chapter('cloud', 1);
    line
      .set(page, { autoAlpha: 1 }, 'cloud')
      .fromTo(page, { scale: 0.5 }, { scale: 1.15, duration: 0.6, ease: 'back.out(1.8)', immediateRender: false }, 'cloud')
      .fromTo(page, { motionPath: { path: FLIGHT, start: 0, end: 0 } }, { motionPath: { path: FLIGHT, start: 0, end: 0.5 }, duration: 1.5, ease: 'power2.inOut', immediateRender: false }, 'cloud+=0.35')
      .to(flight, { strokeDashoffset: 0.5, duration: 1.5 }, 'cloud+=0.35')
      .to(page, { scale: 0.35, duration: 0.5 }, 'cloud+=1.35')
      .fromTo('.fr-pulse', { scale: 0.7, opacity: 0.55 }, { scale: 2.1, opacity: 0, duration: 1.3, ease: 'power2.out', stagger: 0.25, immediateRender: false }, 'cloud+=1.7')
      .to('.fr-orb', { scale: 1.12, duration: 0.25, yoyo: true, repeat: 1 }, 'cloud+=1.7');
    look(CLOUD, 1.5, 'cloud+=0.3');

    // 3. The phone at the office
    line.addLabel('phone', 'cloud+=2.35').call(() => setStep(2), undefined, 'phone+=0.01');
    line
      .to(page, { motionPath: { path: FLIGHT, start: 0.5, end: 1 }, duration: 1.4 }, 'phone')
      .to(page, { scale: 0.85, duration: 0.6 }, 'phone')
      .to(flight, { strokeDashoffset: 0, duration: 1.4 }, 'phone')
      .to(page, { scale: 0.15, autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 'phone+=1.15')
      .to('.fr-phone', { rotationY: 0, duration: 1.5, ease: 'power3.inOut' }, 'phone+=0.1')
      .to(getting, { opacity: 1, duration: 0.3 }, 'phone+=1.5')
      .to(printing, { opacity: 1, duration: 0.3 }, 'phone+=2.9');
    look(PHONE, 1.5, 'phone+=0.1');

    // 4. The printer next to it
    line.addLabel('print', 'phone+=3.5').call(() => setStep(3), undefined, 'print+=0.01');
    line
      .to(bluetooth, { strokeDashoffset: 0, duration: 0.9 }, 'print')
      .set(light, { autoAlpha: 1 }, 'print+=0.9')
      .fromTo(paper, { clipPath: 'inset(0% 0% 100% 0%)', yPercent: -8 }, { clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, duration: 3.4, ease: 'none', immediateRender: false }, 'print+=1.1')
      .set(light, { autoAlpha: 0 }, 'print+=4.5');
    look(PRINTER, 1.5, 'print+=0.1');
    if (!narrow) {
      look(ALL, 1.8, 'print+=5');
      line.to('.fr-laptop', { rotationY: 13, rotationX: 3, duration: 1.8 }, '<').to('.fr-phone', { rotationY: -14, duration: 1.8 }, '<');
    }
    // Back to the start, unseen: only what changed fades away.
    line.to({}, { duration: 1.8 }).addLabel('end');
    line.to([flight, bluetooth, picking, sent, getting, printing, paper], { opacity: 0, duration: 0.5 }, 'end');
    if (narrow) look(LAPTOP, 1.4, 'end');
    film.current = line;
    const stop = playInView(stage.current!, line, 0.3);
    return () => {
      stop();
      film.current = null;
    };
  });

  const go = (index: number) => {
    setStep(index);
    film.current?.play(STEPS[index].at);
  };

  return (
    <div ref={ref} className="fr">
      <div ref={stage} className="fr-stage" role="img" aria-label="An affidavit is sent from the Workspace on a laptop, goes through Seznik cloud to a phone at the office, and prints on the Seznik A4 Lite next to it">
        <div ref={desk} className="fr-desk" style={{ width: DESK.w, height: DESK.h }} aria-hidden>
          <svg className="fr-lines" viewBox={`0 0 ${DESK.w} ${DESK.h}`} fill="none">
            <path className="fr-track" d={FLIGHT} />
            <path className="fr-track" d={BLUETOOTH} />
            <path className="fr-live" pathLength={1} d={FLIGHT} />
            <path className="fr-live" pathLength={1} d={BLUETOOTH} />
          </svg>
          <div className="fr-laptop">
            <RealLaptop screens={['far-1']}>
              <Later names={['web-far-2', 'web-far-3']} width={1280} height={800} />
              <Hand />
            </RealLaptop>
          </div>
          <div className="fr-cloud">
            <i className="fr-pulse" />
            <i className="fr-pulse" />
            <span className="fr-orb">
              <Cloud size={64} />
            </span>
          </div>
          <div className="fr-phone">
            <RealPhone screens={['far-0']}>
              <Later names={['far-1', 'far-2']} width={576} height={1248} />
            </RealPhone>
          </div>
          <div className="fr-printer">
            <PrinterFeed model="a4-lite" p={1} kind="affidavit" page="/screens/affidavit-page.webp" busy />
          </div>
          <img className="fr-page" src="/screens/affidavit-page.webp" alt="" width={794} height={1123} loading="lazy" decoding="async" />
          {[
            [430, 'At home'],
            [1060, 'Seznik cloud'],
            [1560, 'At the office'],
          ].map(([x, label]) => (
            <b key={label} className={`fr-name ${label === 'Seznik cloud' ? 'is-cloud' : ''}`} style={{ left: x }}>
              {label}
            </b>
          ))}
        </div>
      </div>
      <ol className="fr-steps">
        {STEPS.map((s, i) => (
          <li key={s.at}>
            <button type="button" className={i === step ? 'on' : ''} aria-pressed={i === step} onClick={() => go(i)}>
              <s.icon size={20} aria-hidden />
              <span>
                <b>{s.title}</b>
                <small>{s.text}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
