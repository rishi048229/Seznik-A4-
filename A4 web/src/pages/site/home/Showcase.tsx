/**
 * Four home page sections with bigger scenes: any file becomes an A4 page, the wall of templates, the phone that
 * turns through how papers are kept safe, and the two printers. They use the page's own heads, bands and container.
 */
import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { motion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';

import { TEMPLATES, templatePreviewDoc, type Audience } from '@/lib/canvas/templates';
import { CONVERT_TOOLS } from '@/lib/convert/tools';
import { FREE_LIMITS } from '@/lib/convert/usage';
import { Bluetooth, Smartphone } from '~/components/icons/glyph';
import { EASE, Reveal } from '~/components/motion';
import { PRINTER_PHOTO_INFO, type PrinterPhotoModel } from '~/components/PrinterPhoto';
import { useScheme } from '~/lib/theme';
import { PageView } from '~/pages/canvas/PageView';

import type { Pose } from './devices3d';
import { Sheet, type DocKind } from './docs';
import { ph, useNarrow, useOnScreen, useSceneClock } from './engine';
import { A4_ONLY, PREMIUM, TABS } from './FeaturesB';
import { FadeNote, Head, MoreLink } from './kit';
import { IndiaStrip, SAFE, SAFE_SHOTS } from './Real';
import { playInView, playOnce, useScene } from './scene';
import { FileIcon, PrinterFeed } from './screens';
import { useDevices } from './useDevices';
import './showcase.css';

gsap.registerPlugin(MotionPathPlugin);

/* ================================================================ Convert */

const FILES: { ext: string; name: string; page: DocKind }[] = [
  { ext: 'DOCX', name: 'Word', page: 'resume' },
  { ext: 'XLSX', name: 'Excel', page: 'bill' },
  { ext: 'PPTX', name: 'PowerPoint', page: 'notes' },
  { ext: 'JPG', name: 'Photo', page: 'idphotos' },
  { ext: 'HTML', name: 'Web page', page: 'notice' },
];
const LEAN = [-5, 4, -2.5, 3, 0];

export function ConvertSection() {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, (kit, el) => {
    const pile = el.querySelector<HTMLElement>('.cv-pile')!;
    const files = kit.gsap.utils.toArray<HTMLElement>('.cv-file', el);
    const pages = kit.gsap.utils.toArray<HTMLElement>('.cv-page', el);
    const icons = kit.gsap.utils.toArray<HTMLElement>('.cv-file .s-file', el);
    const tl = kit.gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.6 });
    files.forEach((file, i) => {
      const icon = file.querySelector<HTMLElement>('.s-file')!;
      const gap = () => {
        const a = icon.getBoundingClientRect();
        const b = pile.getBoundingClientRect();
        // Measured without the movement already on it, so a resize mid-way stays right.
        const x = Number(kit.gsap.getProperty(icon, 'x'));
        const y = Number(kit.gsap.getProperty(icon, 'y'));
        return { x: b.left + b.width / 2 - (a.left - x + a.width / 2), y: b.top + b.height * 0.4 - (a.top - y + a.height / 2) };
      };
      const arc = () => {
        const g = gap();
        return [{ x: 0, y: 0 }, { x: g.x * 0.45, y: Math.min(0, g.y) - 110 }, { x: g.x, y: g.y }];
      };
      const at = 0.4 + i * 1.1;
      // The file leaves its shelf in an arc, and lands on the pile as a finished page.
      tl.to(icon, { motionPath: { path: arc, curviness: 1.3 } as unknown as gsap.TweenVars['motionPath'], rotation: 14, scale: 1.5, duration: 1, ease: 'power2.inOut' }, at)
        .to(icon, { autoAlpha: 0, duration: 0.12 }, at + 0.88)
        .fromTo(pages[i], { autoAlpha: 0, scale: 0.5, rotation: 16 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.5, ease: 'back.out(1.6)' }, at + 0.86)
        .to(file, { opacity: 0.45, duration: 0.3 }, at + 0.6);
    });
    // The finished pile stays for a moment, then the shelf fills again and it starts over.
    tl.to(pages, { autoAlpha: 0, y: -24, duration: 0.45, stagger: { each: 0.05, from: 'end' } }, '+=2.2')
      .set(icons, { x: 0, y: 0, rotation: 0, scale: 0.7 })
      .to(files, { opacity: 1, duration: 0.3 }, '<')
      .to(icons, { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'back.out(1.6)', stagger: 0.06 }, '<');
    const stop = playInView(el.querySelector('.cv-stage')!, tl);
    // A new window size moves the shelf and the pile, so the arcs are measured again from the start.
    let width = window.innerWidth;
    const resized = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      const playing = !tl.paused();
      tl.pause(0).invalidate();
      if (playing) tl.play();
    };
    window.addEventListener('resize', resized);
    return () => {
      stop();
      window.removeEventListener('resize', resized);
    };
  });
  return (
    <section ref={ref} className="hm-sec band-alt cv" id="convert">
      <div className="cv-pin">
        <div className="container cv-grid">
          <div>
            <Head
              eyebrow={`Convert · ${CONVERT_TOOLS.length} tools`}
              title={
                <>
                  Any file in. <em>A clean A4 page out.</em>
                </>
              }
              lead="Turn files into PDFs and back, on your own device. Merge, split, compress and number the pages too."
            />
            <p className="cv-free">
              Starter: {FREE_LIMITS.convert} conversions a day. Professional: 500 a day for each converter.
            </p>
            <MoreLink to="/pdf">See all PDF tools</MoreLink>
          </div>
          <div className="cv-stage" aria-hidden>
            <ul>
              {FILES.map((f) => (
                <li key={f.ext} className="cv-file">
                  <span className="cv-seat">
                    <FileIcon ext={f.ext} size={52} />
                  </span>
                  {f.name}
                </li>
              ))}
            </ul>
            <div className="cv-pile">
              {FILES.map((f, i) => (
                <div key={f.ext} className="cv-page" style={{ rotate: `${LEAN[i]}deg` }}>
                  <Sheet kind={f.page} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ Templates */

/** Upright pages only, so every column of the wall lines up. */
const UPRIGHT = A4_ONLY.filter((t) => {
  const d = templatePreviewDoc(t);
  return d.h > d.w;
});
const ROWS = 3;

function Wall({ audience, columns }: { audience: Audience; columns: number }) {
  const list = UPRIGHT.filter((t) => t.audience.includes(audience));
  const wide = columns > 2 ? 224 : 168;
  return (
    <motion.div className="tw-cols" style={{ '--cols': columns } as CSSProperties} initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
      {Array.from({ length: columns }, (_, c) => {
        const mine = Array.from({ length: ROWS }, (_, r) => list[(c + r * columns) % list.length]);
        return (
          <div key={c} className="tw-col">
            {/* The column is its list twice and moves by half its height, so the join never shows. */}
            <div className={`tw-run ${c % 2 ? 'is-up' : ''}`} style={{ animationDuration: `${44 + ((c * 7) % 17)}s` }}>
              {[0, 1].map((copy) =>
                mine.map((t, r) => (
                  <Link key={`${copy}-${r}`} to={`/templates/${t.id}`} className="tw-page" aria-hidden={copy ? true : undefined} tabIndex={copy ? -1 : undefined} aria-label={`Open the ${t.label} template`}>
                    <PageView doc={templatePreviewDoc(t)} width={wide} lazy />
                    <span className="tw-name">
                      {t.label}
                      <small>{t.premium ? 'Pro' : 'Free'}</small>
                    </span>
                  </Link>
                )),
              )}
            </div>
          </div>
        );
      })}
    </motion.div>
  );
}

export function TemplateWall() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref);
  const [tab, setTab] = useState<Audience>(TABS[0].key);
  const small = useNarrow(760);
  const medium = useNarrow(1080);
  // The wall leans back as it comes in and stands straight, in line with the page, once it is there.
  useScene(ref, ({ gsap: g }, el) => {
    g.fromTo('.tw-plane', { rotationX: 22, rotationZ: -5, scale: 0.92 }, { rotationX: 0, rotationZ: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 25%', scrub: 0.5 } });
  });
  return (
    <section className="band hm-sec hm-templates" id="templates">
      <div className="container">
        <Head
          align="center"
          eyebrow={`${TEMPLATES.length} templates · ${PREMIUM} premium`}
          title={
            <>
              Ready-made pages for <em>every desk.</em>
            </>
          }
          lead="Government notices, legal covers, certificates, worksheets and posters, already filled with sample text. Change the words and print. Premium templates come with Professional."
        />
        <div className="tp-tabs" role="group" aria-label="Templates for">
          {TABS.map((a) => (
            <button key={a.key} type="button" aria-pressed={a.key === tab} className={a.key === tab ? 'on' : ''} onClick={() => setTab(a.key)}>
              {a.key === tab ? <motion.span layoutId="tw-tab-bg" className="tp-tab-bg" transition={{ duration: 0.4, ease: EASE }} /> : null}
              <span>{a.label}</span>
            </button>
          ))}
        </div>
        <div ref={ref} className={`tw ${on ? 'is-on' : ''}`}>
          <div className="tw-plane">
            <Wall key={`${tab}-${small}-${medium}`} audience={tab} columns={small ? 2 : medium ? 4 : 5} />
          </div>
        </div>
        <Reveal className="hm-center" y={12}>
          <MoreLink to="/templates">Browse all {TEMPLATES.length} templates</MoreLink>
        </Reveal>
      </div>
    </section>
  );
}

/* ================================================================ Safety */

const HOLD: Pose = { az: 0, el: 2, dist: 2.75, tx: 0, ty: 0, tz: 0, lx: 0, ly: 0, lz: 0, lr: 0, lid: 0, px: 0, py: 0, pz: 0, prx: -5, pry: 30, prz: -4 };
/** Turned one way, then lying back, then once right round (its back shows on the way), then straight on. */
const TURNS = [
  { prx: -5, pry: 30, prz: -4 },
  { prx: -24, pry: -26, prz: 8 },
  { prx: -4, pry: 334, prz: 3 },
  { prx: 0, pry: 360, prz: 0 },
];

export function SafePhone() {
  const ref = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scheme = useScheme();
  const { devices, failed } = useDevices(canvas, HOLD, { phone: SAFE_SHOTS.map((s) => `/screens/${s}-${scheme}.webp`) });
  const turn = useRef({ at: 0 });
  const live = useRef(devices);
  /** Puts the phone where the scroll says: `at` counts the points, and half-way values are half-way turns. */
  const place = useRef(() => {
    const d = live.current;
    if (!d) return;
    const { at } = turn.current;
    const i = Math.min(TURNS.length - 2, Math.floor(at));
    const k = at - i;
    const [a, b] = [TURNS[i], TURNS[i + 1]];
    d.pose.prx = a.prx + (b.prx - a.prx) * k;
    d.pose.pry = a.pry + (b.pry - a.pry) * k;
    d.pose.prz = a.prz + (b.prz - a.prz) * k;
    d.shown.phone = i + Math.min(1, Math.max(0, (k - 0.3) / 0.5));
  });
  useEffect(() => {
    live.current = devices;
    place.current();
  }, [devices]);
  useScene(ref, ({ gsap: g }, el, wide) => {
    const rows = g.utils.toArray<HTMLElement>('.sp-list li', el);
    rows.forEach((row, i) => {
      if (!i) return;
      g.fromTo(turn.current, { at: i - 1 }, { at: i, ease: 'power1.inOut', immediateRender: false, overwrite: false, onUpdate: place.current, scrollTrigger: { trigger: row, start: wide ? 'top 62%' : 'top 92%', end: wide ? 'top 26%' : 'top 58%', scrub: 0.4 } });
    });
  });
  return (
    <section ref={ref} className="band band-alt hm-sec" id="safe">
      <div className="container">
        <div className="sp-grid">
          <div className="sp-phone">
            {failed ? <img src={`/screens/home-${scheme}.webp`} alt="The Seznik A4 app" width={576} height={1248} /> : <canvas ref={canvas} role="img" aria-label="The Seznik A4 app on a phone: home, print preview, cloud files and app lock" />}
          </div>
          <div className="sp-copy">
            <Head
              eyebrow="Safe with Seznik"
              title={
                <>
                  Your papers are yours. <em>We keep it that way.</em>
                </>
              }
            />
            <ul className="sp-list">
              {SAFE.map((s) => (
                <li key={s.title}>
                  <s.icon size={30} aria-hidden />
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ul>
            <MoreLink to="/privacy">Read the privacy policy</MoreLink>
          </div>
        </div>
        <IndiaStrip />
      </div>
    </section>
  );
}

/* ================================================================ Printers */

const MODELS: { model: PrinterPhotoModel; doc: DocKind; line: string; dpi: string }[] = [
  { model: 'a4-lite', doc: 'notice', line: 'Bag-sized A4 for notices, drafts, worksheets and bills.', dpi: '203 dpi' },
  { model: 'a4-hd', doc: 'certificate', line: 'The HD model: finer text, and smoother greys in photos.', dpi: '300 dpi' },
];

function PrinterRow({ model, doc, line, dpi, delay }: (typeof MODELS)[number] & { delay: number }) {
  const { ref, t } = useSceneClock(8, 0.7);
  const info = PRINTER_PHOTO_INFO[model];
  const local = (t + delay) % 1;
  return (
    <article className={`pn-row is-${model}`}>
      <div ref={ref} className="pn-art" aria-hidden>
        <PrinterFeed model={model} p={ph(local, 0.08, 0.7)} kind={doc} busy={local > 0.08 && local < 0.6} />
      </div>
      <div className="pn-copy">
        <span className="chip chip-green">{info.family}</span>
        <h3>{info.name}</h3>
        <p>{line}</p>
        <dl>
          {[
            ['Sharpness', dpi],
            ['Paper width', '216 mm, full A4'],
            ['Power', 'Battery'],
            ['Ink', 'None, ever'],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}

export function PrinterRows() {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, ({ gsap: g }, el, wide) => {
    // Each printer slides in once with its facts after it. Short enough to stay inside the page edges the whole way.
    const stops = g.utils.toArray<HTMLElement>('.pn-row', el).map((row, i) => {
      const line = g
        .timeline({ paused: true, defaults: { ease: 'power3.out' } })
        .from(row.querySelector('.pn-art'), { x: wide ? (i ? 34 : -34) : 0, y: 50, opacity: 0, duration: 1 }, 0)
        .from(row.querySelectorAll('.pn-copy > *'), { y: 26, opacity: 0, stagger: 0.07, duration: 0.8 }, 0.15);
      return playOnce(row, line);
    });
    return () => stops.forEach((stop) => stop());
  });
  return (
    <section ref={ref} className="band hm-sec hm-printers" id="printers">
      <div className="container">
        <Head
          align="center"
          eyebrow="The printers"
          title={
            <>
              Two printers, <em>both full A4.</em>
            </>
          }
          lead="Seznik A4 Lite and A4 HD print full-width A4 pages with heat, not ink. Charge it, pair it once, and print wherever the work is."
        />
        <div className="pn-rows">
          {MODELS.map((m, i) => (
            <PrinterRow key={m.model} {...m} delay={i * 0.5} />
          ))}
        </div>
        <Reveal className="pr-connect" y={12}>
          <span>
            <Smartphone size={16} aria-hidden /> Phone app over Bluetooth
          </span>
          <span>
            <Bluetooth size={16} aria-hidden /> Chrome or Edge on a computer
          </span>
        </Reveal>
        <Reveal className="hm-center hm-center-row" y={12}>
          <Link to="/printers" className="btn btn-ghost btn-lg">
            Compare printers
          </Link>
          <Link to="/store" className="btn btn-primary btn-lg">
            Shop printers & paper
          </Link>
        </Reveal>
        <FadeNote />
      </div>
    </section>
  );
}
