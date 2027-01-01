import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { CONVERT_TOOLS, TOOL_GROUPS } from '@/lib/convert/tools';
import { PLAN_GUIDE, type GuideChapter } from '@/lib/plan-guide';
import { PLUS_SCENES } from '@/lib/plus-scenes';
import { Bot, Cloud, Palette, Printer, RefreshCw, Smartphone, type LucideIcon } from '~/components/icons/glyph';
import { PlusScene } from '~/components/PlusScene';
import { useScheme } from '~/lib/theme';
import { playOnce, useScene } from '~/pages/site/home/scene';
import { AiPrompts, AiSteps } from './AiGuide';
import './plan-guide.css';

const ICONS: Record<string, LucideIcon> = { 'free-printing': Printer, 'far-print': Smartphone, cloud: Cloud, converters: RefreshCw, templates: Palette, 'your-ai': Bot };

/** The list of chapters, the one being read marked. A side list on a computer, a row that stays on top on a phone. */
function Index({ now }: { now: string }) {
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const box = row.current;
    const link = box?.querySelector<HTMLElement>('[aria-current]');
    if (box && link && box.scrollWidth > box.clientWidth) box.scrollTo({ left: link.offsetLeft - (box.clientWidth - link.offsetWidth) / 2, behavior: 'smooth' });
  }, [now]);
  return (
    <nav ref={row} className="pg-index" aria-label="Parts of the plans">
      <i className="pg-line" aria-hidden />
      {PLAN_GUIDE.map((c) => {
        const Icon = ICONS[c.id];
        return (
          <Link key={c.id} to={`#${c.id}`} replace aria-current={c.id === now ? 'true' : undefined}>
            <Icon size={19} aria-hidden /> {c.tab}
          </Link>
        );
      })}
    </nav>
  );
}

/** The real app on a real page, for the part that has no moving scene. */
function RealApp() {
  const scheme = useScheme();
  return (
    <div className="pg-real">
      <img className="pg-phone" src={`/screens/home-${scheme}.webp`} alt="Home of the Seznik A4 app" loading="lazy" width={576} height={1248} />
      <div className="pg-out">
        <div>
          <img src="/plus/rent.webp" alt="" loading="lazy" width={440} height={622} />
        </div>
        <img src="/printers/a4-lite.webp" alt="Seznik A4 Lite printer" loading="lazy" width={2000} height={459} />
      </div>
    </div>
  );
}

/** Every converter by its own name, so nobody has to ask. */
function Tools() {
  return (
    <div className="pg-tools">
      {TOOL_GROUPS.map((group) => (
        <div key={group.id}>
          <b>{group.title}</b>
          <p>
            {CONVERT_TOOLS.filter((t) => t.group === group.id && t.web)
              .map((t) => t.title)
              .join(', ')}
          </p>
        </div>
      ))}
    </div>
  );
}

function Chapter({ c }: { c: GuideChapter }) {
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  useScene(ref, ({ gsap }, el) => {
    const q = gsap.utils.selector(el);
    const line = gsap.timeline({ paused: true, defaults: { ease: 'power3.out', clearProps: 'transform,opacity' } });
    line
      .from(q('.pg-stage'), { y: 40, opacity: 0, scale: 0.97, duration: 0.7 })
      .from(q('.pg-steps li, .pg-plans > div, .pg-example, .pg-know > div'), { y: 20, opacity: 0, duration: 0.5, stagger: 0.06 }, 0.2);
    if (q('.pg-out > div img').length) line.from(q('.pg-out > div img'), { yPercent: 100, duration: 2.2, ease: 'none' }, 0.5);
    return playOnce(el, line);
  });
  return (
    <article ref={ref} id={c.id} className="pg-chapter" aria-labelledby={`${c.id}-t`}>
      <h3 id={`${c.id}-t`}>
        {c.title} <em>{c.accent}</em>
      </h3>
      <p className="pg-text">{c.text}</p>
      <div className={c.scene ? 'pg-show' : 'pg-show is-one'}>
        <div className="pg-stage">{c.scene ? <PlusScene id={c.scene} onStep={setStep} /> : <RealApp />}</div>
        {c.scene ? (
          <ol className="pg-steps">
            {PLUS_SCENES[c.scene].steps.map((s, i) => (
              <li key={s.title} className={i === step ? 'is-now' : undefined}>
                <b>{s.title}</b>
                <span>{s.text}</span>
              </li>
            ))}
          </ol>
        ) : null}
      </div>
      <div className="pg-plans">
        <div>
          <span>Starter</span>
          <b>{c.starter}</b>
        </div>
        <div className="is-pro">
          <span>Professional</span>
          <b>{c.pro}</b>
        </div>
      </div>
      <p className="pg-example">
        <b>{c.example.who}</b> {c.example.text}
      </p>
      {c.id === 'converters' ? <Tools /> : null}
      {c.id === 'your-ai' ? (
        <>
          <section className="pg-how">
            <h4>Connect it once</h4>
            <AiSteps />
          </section>
          <section className="pg-how">
            <h4>Then ask like this</h4>
            <AiPrompts />
          </section>
        </>
      ) : null}
      <div className="pg-know">
        {c.know.map((k) => (
          <div key={k.q}>
            <h4>{k.q}</h4>
            <p>{k.a}</p>
          </div>
        ))}
      </div>
    </article>
  );
}

/** Every part of the plans explained: what it does, how it goes, an example, what each plan has and what people ask. */
export function PlanGuide() {
  const ref = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(PLAN_GUIDE[0].id);
  useEffect(() => {
    // The chapter that crosses the upper third of the screen is the one being read.
    const seen = new IntersectionObserver((all) => all.forEach((e) => (e.isIntersecting || (e.target.id === PLAN_GUIDE[0].id && e.boundingClientRect.top > 0)) && setNow(e.target.id)), { rootMargin: '-30% 0px -65% 0px' });
    ref.current?.querySelectorAll('.pg-chapter').forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, []);
  useScene(ref, ({ gsap }, el, wide) => {
    if (wide) gsap.fromTo(el.querySelector('.pg-line'), { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: el.querySelector('.pg-chapters'), start: 'top 35%', end: 'bottom 60%', scrub: 0.4 } });
  });
  return (
    <div ref={ref} className="pg">
      <Index now={now} />
      <div className="pg-chapters">
        {PLAN_GUIDE.map((c) => (
          <Chapter key={c.id} c={c} />
        ))}
      </div>
    </div>
  );
}
