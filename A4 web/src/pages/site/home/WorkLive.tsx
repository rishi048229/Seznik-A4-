/** The screens of the work panels being used: a cursor fills an affidavit in the Studio, a finger makes a tracing sheet in the app. Every picture is the real screen. */
import { useRef, type RefObject } from 'react';

import { useScheme } from '~/lib/theme';

import { RealLaptop, RealPhone } from './Devices';
import { playInView, useScene } from './scene';
import './work-live.css';

type Kit = Parameters<Parameters<typeof useScene>[1]>[0];
type Line = ReturnType<Kit['gsap']['timeline']>;

/** Later screens lie over the first one, unseen until the loop brings them in. */
export function Later({ names, width, height }: { names: string[]; width: number; height: number }) {
  const scheme = useScheme();
  return names.map((name) => <img key={name} className="lv-shot" src={`/screens/${name}-${scheme}.webp`} alt="" width={width} height={height} loading="lazy" decoding="async" draggable={false} />);
}

/** The holder is as big as the screen, so moving it by a percentage moves the pointer to that place on the screen. */
export function pointer(line: Line, el: HTMLElement) {
  const hand = el.querySelector('.lv-hand');
  const ring = el.querySelector('.lv-ring');
  return {
    show: (x: number, y: number, at: string | number) => line.set(hand, { xPercent: x, yPercent: y }, at).to(hand, { opacity: 1, duration: 0.3 }, '<'),
    go: (x: number, y: number, at?: string | number) => line.to(hand, { xPercent: x, yPercent: y, duration: 0.85, ease: 'power3.inOut' }, at),
    press: () => line.fromTo(ring, { scale: 0.2, opacity: 0.9 }, { scale: 1, opacity: 0, duration: 0.45, ease: 'power2.out', immediateRender: false }).to(hand, { scale: 0.86, duration: 0.09, yoyo: true, repeat: 1 }, '<'),
    hide: (at?: string | number) => line.to(hand, { opacity: 0, duration: 0.25 }, at),
  };
}

export function Hand() {
  return (
    <span className="lv-hand" aria-hidden>
      <i className="lv-ring" />
      <svg viewBox="0 0 24 24" width="22" height="22">
        <path d="M4 2.5v17l4.6-4.3 3 6.6 3.1-1.4-3-6.5h6.4z" fill="#111" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function LiveAffidavit() {
  const ref = useRef<HTMLSpanElement>(null);
  useScene(ref as RefObject<HTMLElement | null>, ({ gsap }, el) => {
    const [blank, named, full] = gsap.utils.toArray<HTMLElement>('.lv-shot', el);
    const line = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.8, delay: 0.8 });
    const hand = pointer(line, el);
    hand.show(62, 78, 0);
    hand.go(35, 51);
    hand.press();
    line.to(blank, { opacity: 1, duration: 0.35 }, '-=0.2');
    hand.go(31, 43, '+=0.5');
    hand.press();
    // Only the name field shows at first, and it opens letter by letter.
    line
      .set(named, { opacity: 1, clipPath: 'inset(40.4% 75.4% 56% 24%)' })
      .to(named, { clipPath: 'inset(40.4% 60% 56% 24%)', duration: 1.1, ease: 'steps(12)' })
      .to(named, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.01 });
    hand.go(41, 25, '+=0.5');
    hand.press();
    line.to(full, { opacity: 1, duration: 0.45 }, '-=0.2');
    hand.go(79, 24.5, '+=1.1');
    hand.press();
    hand.hide('+=1.2');
    line.set([blank, named], { opacity: 0 }).to(full, { opacity: 0, duration: 0.45 });
    return playInView(el, line);
  });
  return (
    <span ref={ref} className="lv">
      <RealLaptop screens={['agree']} alts={['Agreements and letters in the Workspace']}>
        <Later names={['web-affidavit-1', 'web-affidavit-2', 'web-affidavit-3']} width={1280} height={800} />
        <Hand />
      </RealLaptop>
    </span>
  );
}

export function LiveTracing() {
  const ref = useRef<HTMLSpanElement>(null);
  useScene(ref as RefObject<HTMLElement | null>, ({ gsap }, el) => {
    const [capitals, small] = gsap.utils.toArray<HTMLElement>('.lv-shot', el);
    /** How far the phone comes up to show the options at its lower end. */
    const up = () => -Math.max(0, el.offsetHeight - (el.parentElement?.clientHeight ?? 0) + 14);
    const line = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.8, delay: 1.6 });
    const hand = pointer(line, el);
    hand.show(70, 62, 0);
    hand.go(27, 50);
    hand.press();
    line.to(capitals, { opacity: 1, duration: 0.35 }, '-=0.2');
    line.to(el, { y: up, duration: 1, ease: 'power3.inOut' }, '+=1.1');
    hand.go(50, 86, '<');
    hand.press();
    line.to(small, { opacity: 1, duration: 0.35 }, '-=0.2');
    line.to(el, { y: 0, duration: 1, ease: 'power3.inOut' }, '+=0.6');
    hand.hide('<');
    line.set(capitals, { opacity: 0 }, '+=2.4').to(small, { opacity: 0, duration: 0.45 });
    return playInView(el.parentElement ?? el, line);
  });
  return (
    <span ref={ref} className="lv">
      <RealPhone screens={['kids']} alts={['Kids corner in the app']}>
        <Later names={['tracing-1', 'tracing-2']} width={576} height={1248} />
        <span className="lv-hand is-finger" aria-hidden>
          <i className="lv-ring" />
          <i className="lv-tip" />
        </span>
      </RealPhone>
    </span>
  );
}
