import { useRef } from 'react';

import { AI_ASKS, AI_NAMES } from '@/lib/ai-marks';
import { Check } from '~/components/icons/glyph';
import { playInView, useScene } from '~/pages/site/home/scene';
import { AiMark } from './AiMark';
import './ai-scene.css';

const WIRES = ['M0 22 C 110 22, 130 66, 300 66', 'M0 66 L 300 66', 'M0 110 C 110 110, 130 66, 300 66'];

/** One request after another: typed, sent by one of the AI apps, and the page it makes. Moves only while it can be seen. */
export function AiScene() {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, ({ gsap }, el) => {
    const q = gsap.utils.selector(el);
    const says = q('.ais-say span') as HTMLElement[];
    const line = gsap.timeline({ repeat: -1, paused: true });
    gsap.set(q('.ais-say span, .ais-doc'), { autoAlpha: 0 });
    gsap.set(q('.ais-ok'), { scale: 0 });
    AI_ASKS.forEach((ask, i) => {
      const at = i * 3.9;
      const doc = q('.ais-doc')[i];
      const chip = q('.ais-ai')[i];
      const typed = { n: 0 };
      line
        .set(says[i], { autoAlpha: 1 }, at)
        .to(chip, { scale: 1.14, borderColor: '#00b451', boxShadow: '0 0 0 5px rgba(0,180,81,0.22), 0 0 26px rgba(0,180,81,0.5)', duration: 0.35, ease: 'back.out(2)' }, at)
        .fromTo(chip.querySelector('svg'), { rotation: 0 }, { rotation: i === 1 ? 120 : 180, duration: 1.5, ease: 'power2.inOut' }, at + 0.1)
        .fromTo(typed, { n: 0 }, { n: ask.say.length, duration: 1, ease: 'none', onUpdate: () => void (says[i].textContent = ask.say.slice(0, Math.round(typed.n))) }, at + 0.1)
        .fromTo(q('.ais-pulse')[i], { strokeDashoffset: 0.24 }, { strokeDashoffset: -1.02, duration: 0.85, ease: 'power1.in' }, at + 1.1)
        .set(q('.ais-pulse')[i], { opacity: 1 }, at + 1.1)
        .set(q('.ais-pulse')[i], { opacity: 0 }, at + 1.94)
        .set(doc, { autoAlpha: 1 }, at + 1.8)
        .fromTo(q('.ais-page'), { scale: 1 }, { scale: 1.07, duration: 0.16, yoyo: true, repeat: 1, ease: 'power2.out' }, at + 1.8)
        .fromTo(doc.children, { scaleX: 0 }, { scaleX: 1, duration: 0.32, stagger: 0.09, ease: 'power2.out' }, at + 1.85)
        .fromTo(q('.ais-ok'), { scale: 0 }, { scale: 1, duration: 0.4, ease: 'back.out(2.6)' }, at + 2.6)
        .to([doc, says[i]], { autoAlpha: 0, duration: 0.25 }, at + 3.6)
        .to(q('.ais-ok'), { scale: 0, duration: 0.2 }, at + 3.6)
        .to(chip, { scale: 1, borderColor: '#3d3d3d', boxShadow: '0 0 0 0px rgba(0,180,81,0), 0 0 0px rgba(0,180,81,0)', duration: 0.3 }, at + 3.5);
    });
    const stop = playInView(el, line, 0.3);
    return () => {
      stop();
      says.forEach((say, i) => (say.textContent = AI_ASKS[i].say));
    };
  });
  return (
    <div ref={ref} className="ais" role="img" aria-label={`Ask ${AI_ASKS.map((ask) => AI_NAMES[ask.id]).join(', ')} for a page and print it.`}>
      <div className="ais-say" aria-hidden>
        {AI_ASKS.map((ask) => (
          <span key={ask.id}>{ask.say}</span>
        ))}
      </div>
      <div className="ais-stage" aria-hidden>
        <svg viewBox="0 0 300 132" preserveAspectRatio="none">
          {WIRES.map((d) => (
            <path key={d} d={d} />
          ))}
          {WIRES.map((d) => (
            <path key={`p${d}`} className="ais-pulse" d={d} pathLength={1} />
          ))}
        </svg>
        {AI_ASKS.map((ask, i) => (
          <span key={ask.id} className={`ais-ai n${i}`}>
            <AiMark id={ask.id} size={22} />
          </span>
        ))}
        <span className="ais-page">
          {AI_ASKS.map((ask) => (
            <span key={ask.id} className="ais-doc">
              <b>{ask.makes}</b>
              <i />
              <i />
              <i className="is-short" />
              <i />
              <i className="is-green" />
            </span>
          ))}
          <span className="ais-ok">
            <Check size={15} />
          </span>
        </span>
      </div>
    </div>
  );
}
