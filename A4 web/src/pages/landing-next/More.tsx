/** Sections 6 to 12: convert, read a photo, templates, kinds of work, print from anywhere, safety and Made in India. */
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { motion } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { AUDIENCES, TEMPLATES, templatePreviewDoc, type Audience } from '@/lib/canvas/templates';
import { CONVERT_TOOLS } from '@/lib/convert/tools';
import { FREE_LIMITS } from '@/lib/convert/usage';
import { AGREEMENT_DOCS } from '@/lib/printables/agreements';
import { KIDS_TOOLS, STUDY_TOOLS } from '@/lib/tools/registry';
import { PRINTER_PHOTO_INFO } from '~/components/PrinterPhoto';
import { useScheme } from '~/lib/theme';
import { PageView } from '~/pages/canvas/PageView';

import { Sheet, type DocKind } from '../site/home/docs';
import { useNarrow } from '../site/home/engine';
import { FileIcon, PrinterFeed } from '../site/home/screens';
import type { Pose } from '../site/home/devices3d';
import { calm, gsap, SplitText, useRise, useScroll } from './motion';
import { useDevices } from '../site/home/useDevices';

gsap.registerPlugin(MotionPathPlugin, ScrambleTextPlugin);

/* ================================================================ Convert */

const FILES: { ext: string; name: string; page: DocKind }[] = [
  { ext: 'DOCX', name: 'Word', page: 'resume' },
  { ext: 'XLSX', name: 'Excel', page: 'bill' },
  { ext: 'PPTX', name: 'PowerPoint', page: 'notes' },
  { ext: 'JPG', name: 'Photo', page: 'idphotos' },
  { ext: 'HTML', name: 'Web page', page: 'notice' },
];

export function Convert() {
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useRise(title);
  useScroll(root, (el) => {
    const pile = el.querySelector<HTMLElement>('.ln-pile')!;
    const files = gsap.utils.toArray<HTMLElement>('.ln-file', el);
    const pages = gsap.utils.toArray<HTMLElement>('.ln-pile-page', el);
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 15%', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } });
    files.forEach((file, i) => {
      const icon = file.querySelector<HTMLElement>('.s-file')!;
      const gap = () => {
        const a = icon.getBoundingClientRect();
        const b = pile.getBoundingClientRect();
        // Measured without the movement already on it, so a resize mid-way stays right.
        const x = Number(gsap.getProperty(icon, 'x'));
        const y = Number(gsap.getProperty(icon, 'y'));
        return { x: b.left + b.width / 2 - (a.left - x + a.width / 2), y: b.top + b.height * 0.4 - (a.top - y + a.height / 2) };
      };
      const at = i * 0.8;
      // The file leaves its shelf in an arc, and lands on the pile as a finished page.
      tl.to(icon, { motionPath: { path: () => { const g = gap(); return [{ x: 0, y: 0 }, { x: g.x * 0.45, y: Math.min(0, g.y) - 110 }, { x: g.x, y: g.y }]; }, curviness: 1.3 } as unknown as gsap.TweenVars['motionPath'], rotation: 14, scale: 1.5, duration: 1, ease: 'power2.inOut' }, at)
        .to(icon, { autoAlpha: 0, duration: 0.12 }, at + 0.88)
        .from(pages[i], { autoAlpha: 0, scale: 0.5, rotation: 16, duration: 0.5, ease: 'back.out(1.6)' }, at + 0.86)
        .to(file, { opacity: 0.45, duration: 0.3 }, at + 0.6);
    });
    tl.to({}, { duration: 0.5 });
  });
  return (
    <section ref={root} id="convert" className="ln-convert" data-section>
      <div className="ln-convert-pin ln-wrap">
        <div className="ln-convert-copy">
          <h2 ref={title}>Any file in. A clean A4 page out.</h2>
          <p>{CONVERT_TOOLS.length} tools turn files into PDFs and back, on your own device. Merge, split, compress and number the pages too.</p>
          <p>Free gives you {FREE_LIMITS.convert} conversions a day. Professional gives 500 a day for each converter.</p>
          <Link to="/pdf" className="ln-link">
            See all PDF tools
          </Link>
        </div>
        <div className="ln-convert-stage hm" aria-hidden>
          <ul>
            {FILES.map((f) => (
              <li key={f.ext} className="ln-file">
                <span className="ln-file-seat">
                  <FileIcon ext={f.ext} size={52} />
                </span>
                {f.name}
              </li>
            ))}
          </ul>
          <div className="ln-pile">
            {FILES.map((f, i) => (
              <div key={f.ext} className="ln-pile-page" style={{ rotate: `${[-5, 4, -2.5, 3, 0][i]}deg` }}>
                <Sheet kind={f.page} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ Read a photo */

const LINES: { text: string; kind: 'h' | 'b' | 'p' }[] = [
  { text: 'कार्यालय तहसीलदार, सदर', kind: 'h' },
  { text: 'Notice for verification', kind: 'h' },
  { text: 'Name: Ramesh Yadav', kind: 'b' },
  { text: 'Date: 18.12.2026', kind: 'b' },
  { text: 'You are asked to bring your land papers to the office for verification.', kind: 'p' },
  { text: 'Phone: 98765 43210', kind: 'b' },
];

export function Read() {
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useRise(title);
  useScroll(root, (el) => {
    const photo = el.querySelector<HTMLElement>('.ln-photo')!;
    const from = gsap.utils.toArray<HTMLElement>('.ln-photo-line', el);
    const to = gsap.utils.toArray<HTMLElement>('.ln-text-line', el);
    const tl = gsap.timeline({ scrollTrigger: { trigger: photo, start: 'top 62%', toggleActions: 'play none none reset' } });
    const seconds = 3.4;
    tl.set(to, { autoAlpha: 0 }, 0).fromTo('.ln-scan', { top: '0%', opacity: 1 }, { top: '100%', duration: seconds, ease: 'none' }, 0.2).to('.ln-scan', { opacity: 0, duration: 0.3 });
    from.forEach((line, i) => {
      const at = 0.2 + (seconds * (line.offsetTop + line.offsetHeight / 2)) / photo.clientHeight;
      tl.fromTo(line, { backgroundColor: 'rgba(0,180,81,0)' }, { backgroundColor: 'rgba(0,180,81,.24)', duration: 0.25 }, at)
        .set(to[i], { autoAlpha: 1 }, at)
        // The letters settle one by one, like the reader making up its mind.
        .to(to[i].firstElementChild!, { duration: 0.9, ease: 'none', scrambleText: { text: LINES[i].text, chars: i ? 'abcdefghknorstuv' : 'कखगतनपमरलस', speed: 0.6, tweenLength: false } }, at);
    });
    gsap.fromTo(photo, { rotation: -9, y: 50 }, { rotation: -3, y: -20, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  });
  return (
    <section ref={root} id="read" className="ln-read ln-wrap" data-section>
      <h2 ref={title}>Photo of a page in. Text out.</h2>
      <div className="ln-read-grid">
        <div className="ln-photo" aria-hidden>
          {LINES.map((l) => (
            <span key={l.text} className={`ln-photo-line is-${l.kind}`}>
              {l.text}
            </span>
          ))}
          <i className="ln-scan" />
        </div>
        <div className="ln-read-out">
          <div aria-hidden>
            {LINES.map((l) => (
              <p key={l.text} className={`ln-text-line is-${l.kind}`}>
                <span>{l.text}</span>
              </p>
            ))}
          </div>
          <p>Snap a notice, a form or an old letter in Hindi or English. Fix a word, then print a clean copy. The photo is not uploaded.</p>
          <Link to="/extract" className="ln-link">
            Read a page
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ Templates */

const TABS = AUDIENCES.filter((a) => TEMPLATES.some((t) => t.audience.includes(a.key)));
/** Upright A4 pages only: labels and tags stay in the gallery. */
const PAGES = TEMPLATES.filter((t) => !/\b(labels?|tags?|stickers?|shipping)\b/i.test(`${t.id} ${t.label} ${t.category}`)).filter((t) => {
  const d = templatePreviewDoc(t);
  return d.h > d.w;
});

export function Templates() {
  const root = useRef<HTMLElement>(null);
  const fan = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [tab, setTab] = useState<Audience>(TABS[0].key);
  const [shown, setShown] = useState<Audience>(TABS[0].key);
  const narrow = useNarrow(760);
  const seen = useRef(false);
  useRise(title);
  const list = PAGES.filter((t) => t.audience.includes(shown)).slice(0, narrow ? 5 : 7);

  // The old pages go back into one pile before the new ones are dealt.
  useEffect(() => {
    if (tab === shown) return;
    const cards = fan.current!.querySelectorAll('.ln-card');
    if (calm()) return setShown(tab);
    const out = gsap.to(cards, { x: 0, y: 30, rotation: 0, opacity: 0, duration: 0.32, stagger: 0.012, ease: 'power2.in', onComplete: () => setShown(tab) });
    return () => void out.kill();
  }, [tab, shown]);

  useLayoutEffect(() => {
    const el = fan.current!;
    const cards = gsap.utils.toArray<HTMLElement>('.ln-card', el);
    const middle = (cards.length - 1) / 2;
    const place = () => {
      const step = Math.min((el.clientWidth - cards[0].offsetWidth) / Math.max(1, cards.length - 1), cards[0].offsetWidth * 0.86);
      return { x: (i: number) => (i - middle) * step, y: (i: number) => (i - middle) ** 2 * (narrow ? 7 : 11), rotation: (i: number) => (i - middle) * (narrow ? 5 : 4.5), opacity: 1 };
    };
    const deal = () => gsap.fromTo(cards, { x: 0, y: 90, rotation: 0, opacity: 0 }, { ...place(), duration: 1, stagger: 0.045, ease: 'expo.out' });
    let moving: gsap.core.Tween | undefined;
    if (calm()) gsap.set(cards, place());
    else if (seen.current) moving = deal();
    else gsap.set(cards, { opacity: 0 });
    const eye = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || seen.current || calm()) return;
        seen.current = true;
        moving = deal();
      },
      { threshold: 0.3 },
    );
    eye.observe(el);
    let width = el.clientWidth;
    const size = new ResizeObserver(() => {
      if (width === el.clientWidth || !(seen.current || calm())) return;
      width = el.clientWidth;
      moving?.kill();
      gsap.set(cards, place());
    });
    size.observe(el);
    return () => {
      moving?.kill();
      eye.disconnect();
      size.disconnect();
    };
  }, [shown, narrow, list.length]);

  return (
    <section ref={root} id="templates" className="ln-templates" data-section>
      <div className="ln-wrap">
        <h2 ref={title}>{TEMPLATES.length} pages, already laid out.</h2>
        <p>Change the words and print. {TEMPLATES.filter((t) => t.premium).length} of them are premium and come with Professional.</p>
        <div className="ln-tabs" role="group" aria-label="Templates for">
          {TABS.map((a) => (
            <button key={a.key} type="button" aria-pressed={a.key === tab} onClick={() => setTab(a.key)}>
              {a.key === tab ? <motion.span layoutId="ln-tab" className="ln-tab-bg" transition={{ type: 'spring', stiffness: 380, damping: 34 }} /> : null}
              <span>{a.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="ln-wrap">
        <div ref={fan} className="ln-fan">
          {list.map((t) => {
            const doc = templatePreviewDoc(t);
            return (
              <Link key={`${shown}-${t.id}`} to={`/templates/${t.id}`} className="ln-card" aria-label={`Open the ${t.label} template`}>
                <span className="ln-card-page">
                  <PageView doc={doc} width={narrow ? 150 : 236} lazy />
                </span>
                <span className="ln-card-name">{t.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
      <div className="ln-wrap">
        <Link to="/templates" className="ln-btn is-quiet">
          Browse all templates
        </Link>
      </div>
    </section>
  );
}

/* ================================================================ Kinds of work */

const count = (tools: { href?: unknown }[]) => tools.filter((t) => !t.href).length;
const WORK: { to: string; face: string; name: string; text: string; page: DocKind; model: 'a4-lite' | 'a4-hd' }[] = [
  { to: '/agreements', face: 'is-legal', name: 'Agreements', text: `${AGREEMENT_DOCS.length} formats: affidavits, NOCs, rent agreements and applications.`, page: 'affidavit', model: 'a4-lite' },
  { to: '/kids', face: 'is-kids', name: 'Kids corner', text: `${count(KIDS_TOOLS)} sheets: tracing, mazes and colouring, with their name on top.`, page: 'worksheet', model: 'a4-hd' },
  { to: '/study', face: 'is-study', name: 'Study', text: `${count(STUDY_TOOLS)} sheets: maths practice, timetables, OMR and exam papers.`, page: 'notes', model: 'a4-lite' },
  { to: '/shop-kit', face: 'is-shop', name: 'Shop kit', text: 'GST bills, price tags, offer posters and a UPI QR for the counter.', page: 'bill', model: 'a4-hd' },
  { to: '/tattoos', face: 'is-tattoo', name: 'Tattoo stencils', text: 'From a photo or a ready design. Mirrored and true to size.', page: 'stencil', model: 'a4-lite' },
];

export function Work() {
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [at, setAt] = useState(0);
  const [feed, setFeed] = useState(calm() ? 1 : 0);
  useRise(title);
  useEffect(() => {
    const eye = new IntersectionObserver((all) => all.forEach((e) => e.isIntersecting && setAt(Number((e.target as HTMLElement).dataset.at))), { rootMargin: window.innerWidth < 900 ? '-69% 0px -30% 0px' : '-50% 0px -49% 0px' });
    root.current!.querySelectorAll('[data-at]').forEach((row) => eye.observe(row));
    return () => eye.disconnect();
  }, []);
  useEffect(() => {
    if (calm()) return;
    const run = { p: 0.04 };
    const move = gsap.to(run, { p: 1, duration: 1.5, ease: 'power2.inOut', onUpdate: () => setFeed(run.p) });
    return () => void move.kill();
  }, [at]);
  const now = WORK[at];
  return (
    <section ref={root} id="work" className="ln-work" data-section>
      <div className="ln-wrap">
        <h2 ref={title}>Your kind of paper has its own room.</h2>
        <div className="ln-work-grid">
          <ul>
            {WORK.map((w, i) => (
              <li key={w.to} data-at={i} className={i === at ? 'on' : ''}>
                <Link to={w.to} onFocus={() => setAt(i)}>
                  <b className={w.face}>{w.name}</b>
                  <span>{w.text}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="ln-work-art hm" aria-hidden>
            <PrinterFeed key={now.model} model={now.model} p={feed} kind={now.page} busy={feed > 0.05 && feed < 0.98} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ Print from anywhere */

const LEGS = ['Make it on the website, at home.', 'It goes through the Seznik cloud.', 'Your phone at the office picks it up.', 'The Seznik next to it prints.'];
const LITE = PRINTER_PHOTO_INFO['a4-lite'];
const WIDE = {
  w: 1160,
  h: 500,
  out: 'M 250 190 C 300 40, 400 30, 455 74',
  home: 'M 455 74 C 560 30, 660 90, 678 220',
  bt: 'M 730 190 C 770 120, 810 104, 852 112',
  pose: { az: 0, el: 5, dist: 10.2, tx: 0, ty: 0, tz: 0, lx: -2.95, ly: -1.2, lz: -0.6, lr: 24, lid: 106, px: 0.95, py: -0.25, pz: 0.6, prx: -5, pry: -22, prz: 2 } as Pose,
};
const TALL = {
  w: 360,
  h: 540,
  out: 'M 150 120 C 230 30, 280 60, 292 120',
  home: 'M 292 120 C 310 220, 150 210, 96 330',
  bt: 'M 140 330 C 170 290, 190 290, 214 310',
  pose: { az: 0, el: 5, dist: 11, tx: 0, ty: 0, tz: 0, lx: -0.95, ly: 1.5, lz: -0.6, lr: 20, lid: 106, px: -1.55, py: -2, pz: 0.6, prx: -5, pry: 22, prz: -2 } as Pose,
};

export function Anywhere() {
  const narrow = useNarrow(899);
  return <AnywhereScene key={narrow ? 'tall' : 'wide'} map={narrow ? TALL : WIDE} />;
}

function AnywhereScene({ map }: { map: typeof WIDE }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const scheme = useScheme();
  useRise(title);
  const { devices } = useDevices(canvas, map.pose, { laptop: [`/screens/web-kids-${scheme}.webp`], phone: [`/screens/home-${scheme}.webp`, `/screens/preview-${scheme}.webp`] });
  useScroll(
    root,
    (el) => {
      const legs = gsap.utils.toArray<HTMLElement>('.ln-legs li', el);
      const ride = (path: string) => ({ motionPath: { path, align: path, alignOrigin: [0.5, 0.5] as [number, number] } });
      const light = (i: number) => legs.forEach((leg, n) => leg.classList.toggle('on', n <= i));
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
      });
      tl.set('.ln-parcel', { scale: 0.25, autoAlpha: 0 })
        .to('.ln-parcel', { ...ride('#ln-out'), scale: 1, duration: 1.2, ease: 'power1.inOut' }, 0.25)
        .to('.ln-parcel', { autoAlpha: 1, duration: 0.2 }, 0.27)
        .fromTo('#ln-out', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, ease: 'power1.inOut' }, 0.25)
        .to('.ln-cloud', { scale: 1.14, duration: 0.2, yoyo: true, repeat: 1 }, 1.4)
        .to('.ln-parcel', { ...ride('#ln-home'), scale: 0.4, duration: 1.1, ease: 'power1.inOut' }, 1.65)
        .fromTo('#ln-home', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: 'power1.inOut' }, 1.65)
        .to('.ln-parcel', { autoAlpha: 0, duration: 0.15 }, 2.62)
        .fromTo('#ln-bt', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5, ease: 'none' }, 3)
        .fromTo('.ln-any-printer .ln-flow-page', { y: 0, yPercent: -101 }, { y: 0, yPercent: 0, duration: 1.3, ease: 'none' }, 3.4)
        .to({}, { duration: 0.4 });
      tl.eventCallback('onUpdate', () => { const t = tl.time(); light(t < 1.1 ? 0 : t < 2.4 ? 1 : t < 3.3 ? 2 : 3); });
      if (devices) tl.fromTo(devices.shown, { phone: 0 }, { phone: 1, duration: 0.4 }, 2.6).fromTo(devices.pose, { pry: map.pose.pry }, { pry: -map.pose.pry * 0.5, duration: 1.2, ease: 'power1.inOut' }, 2.5);
      light(0);
    },
    [devices],
  );
  return (
    <section ref={root} id="anywhere" className="ln-any" data-section>
      <div className="ln-any-pin ln-wrap">
        <h2 ref={title}>Make it at home. It prints at the office.</h2>
        <div className="ln-any-stage" style={{ aspectRatio: `${map.w} / ${map.h}`, ['--shape' as string]: map.w / map.h }} aria-hidden>
          <canvas ref={canvas} />
          <svg viewBox={`0 0 ${map.w} ${map.h}`} fill="none">
            {[map.out, map.home, map.bt].map((d) => (
              <path key={d} d={d} className="ln-route-bed" />
            ))}
            <path id="ln-out" d={map.out} pathLength={1} className="ln-route" />
            <path id="ln-home" d={map.home} pathLength={1} className="ln-route" />
            <path id="ln-bt" d={map.bt} pathLength={1} className="ln-route" />
          </svg>
          <svg className="ln-cloud" viewBox="0 0 64 44">
            <path d="M17 42a14 14 0 0 1-2-27.8A19 19 0 0 1 51 18.4 12 12 0 0 1 50 42Z" />
          </svg>
          <div className="ln-any-printer ln-flow-printer" style={{ aspectRatio: String(LITE.aspect) }}>
            <img src={LITE.src} alt="" width={2000} height={459} loading="lazy" />
            <div className="ln-flow-slot" style={{ top: `${LITE.slot.y * 100}%`, left: `${LITE.slot.x0 * 100}%`, width: `${(LITE.slot.x1 - LITE.slot.x0) * 100}%` }}>
              <div className="ln-flow-page">
                <img src="/screens/preview-light.webp" alt="" />
              </div>
            </div>
          </div>
          <div className="ln-parcel ln-flow-page">
            <img src="/screens/preview-light.webp" alt="" />
          </div>
        </div>
        <ol className="ln-legs">
          {LEGS.map((leg) => (
            <li key={leg} className="on">
              {leg}
            </li>
          ))}
        </ol>
        <p>Needs Seznik Professional, the same account on both, and the app on the phone paired with the printer. If that phone is away, the job waits in its inbox.</p>
      </div>
    </section>
  );
}

/* ================================================================ Safety */

const SAFE = [
  { shot: 'home', title: 'It stays on your device', text: 'On Starter, what you make is saved on your own phone or computer. We never see it.' },
  { shot: 'preview', title: 'It works without internet', text: 'Sign in once. After that make, convert and print with no network at all.' },
  { shot: 'files', title: 'Cloud is your choice', text: 'Your work goes to the cloud only with Professional, to show it on your other devices. Turn sync off and nothing is uploaded.' },
  { shot: 'lock', title: 'You hold the keys', text: 'App lock, a list of every signed-in device, download everything, delete everything. No ads, no selling data.' },
];
const HOLD: Pose = { az: 0, el: 2, dist: 2.75, tx: 0, ty: 0, tz: 0, lx: 0, ly: 0, lz: 0, lr: 0, lid: 0, px: 0, py: 0, pz: 0, prx: -5, pry: 30, prz: -4 };
/** Turned one way, then lying back, then once right round (its back shows on the way), then straight on. */
const TURNS: Partial<Pose>[] = [{ prx: -5, pry: 30, prz: -4 }, { prx: -24, pry: -26, prz: 8 }, { prx: -4, pry: 334, prz: 3 }, { prx: 0, pry: 360, prz: 0 }];

export function Safe() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const scheme = useScheme();
  useRise(title);
  const { devices } = useDevices(canvas, HOLD, { phone: SAFE.map((s) => `/screens/${s.shot}-${scheme}.webp`) });
  useScroll(
    root,
    (el, wide) => {
      if (!devices) return;
      gsap.utils.toArray<HTMLElement>('.ln-safe-list li', el).forEach((row, i) => {
        if (!i) return;
        const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: wide ? 'top 60%' : 'top 92%', end: wide ? 'top 24%' : 'top 58%', scrub: 0.4 } });
        tl.fromTo(devices.pose, { ...TURNS[i - 1] }, { ...TURNS[i], duration: 1, ease: 'power1.inOut', immediateRender: false }, 0).fromTo(devices.shown, { phone: i - 1 }, { phone: i, duration: 0.5, ease: 'none', immediateRender: false }, 0.3);
      });
    },
    [devices],
  );
  return (
    <section ref={root} id="safe" className="ln-safe" data-section>
      <div className="ln-wrap ln-safe-grid">
        <div className="ln-safe-phone">
          <canvas ref={canvas} role="img" aria-label="The Seznik A4 app on a phone: home, print preview, cloud files and app lock" />
        </div>
        <div className="ln-safe-copy">
          <h2 ref={title}>Your papers are yours.</h2>
          <ul className="ln-safe-list">
            {SAFE.map((s) => (
              <li key={s.shot}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ul>
          <Link to="/privacy" className="ln-link">
            Read the privacy policy
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ Made in India */

const INDIA = [
  { big: 'Pune', small: 'Where the app is made and support answers from.' },
  { big: 'हिंदी + English', small: 'Templates and text reading in both.' },
  { big: '₹ GST and UPI', small: 'Bills and QR codes the way shops here use them.' },
  { big: 'Real people', small: 'Call or WhatsApp us on an Indian number.' },
];

export function India() {
  const root = useRef<HTMLElement>(null);
  const line = useRef<HTMLHeadingElement>(null);
  useScroll(root, (el) => {
    // The sentence darkens word by word as it is read, the way a page prints.
    const split = SplitText.create(line.current!, { type: 'words' });
    gsap.fromTo(split.words, { opacity: 0.16 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: line.current, start: 'top 78%', end: 'bottom 48%', scrub: 0.4 } });
    gsap.from(el.querySelectorAll('li'), { y: 40, autoAlpha: 0, stagger: 0.08, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el.querySelector('ul'), start: 'top 85%', once: true } });
    return () => split.revert();
  });
  return (
    <section ref={root} id="india" className="ln-india ln-wrap" data-section>
      <h2 ref={line}>Made in India, for court corridors, school desks, shop counters and homes.</h2>
      <ul>
        {INDIA.map((x) => (
          <li key={x.big}>
            <b>{x.big}</b>
            <span>{x.small}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
