import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';

import { Dots, Page } from './art';
import { NO_INK, PRINTERS, SPEC_ROWS } from './content';
import { Btn, Cta, EASE, Mask, Rise, SecHead, stagger, up, VIEW } from './kit';

const PAPERS = [
  { t: 'A4 thermal paper', b: 'The everyday refill. Sharp black print, smooth feed.' },
  { t: 'Long-life A4 paper', b: 'For bills, agreements and records you keep. Stays readable for 10+ years.' },
  { t: 'A4 fan-fold paper', b: '200 joined sheets in one stack for big print runs.' },
  { t: 'A4 sticker sheets', b: 'Self-adhesive sheets for labels, name stickers and price tags.' },
  { t: 'Tattoo stencil paper', b: 'Thermal transfer sheets for the Tattoo studio in the app.' },
];

const ROUTES = [
  {
    k: 'Phone app · Android',
    t: 'Bluetooth from your phone',
    b: 'Switch the printer on, open the Seznik A4 app and tap Connect. The app recognises the model, sets the page width and prints every tool, offline.',
    list: ['Android phone', 'Bluetooth', 'Works offline'],
  },
  {
    k: 'Website · Chrome or Edge',
    t: 'Direct print from a browser',
    b: 'On Windows, macOS, Linux or ChromeOS, pair the printer once in Bluetooth settings (or plug in over USB), then tap Connect on the Printer page. On Android, Chrome connects over Bluetooth directly.',
    list: ['Chrome or Edge 117+', 'Bluetooth or USB', 'Nothing to install'],
  },
  {
    k: 'Plus · any browser',
    t: 'From anywhere, through your phone',
    b: 'Tap Send to phone on the website or another phone. The app on the phone next to the printer picks up the job and prints it.',
    list: ['Any browser', 'Seznik Plus', 'Jobs wait in a queue'],
  },
];

const BROWSERS = [
  { b: 'Chrome or Edge on a computer', how: 'Web Serial: Bluetooth paired in the system, or USB', ok: true },
  { b: 'Chrome on Android', how: 'Web Bluetooth, straight to the printer', ok: true },
  { b: 'Safari, and every iPhone browser', how: 'Cannot reach Bluetooth printers. Send to an Android phone, or save a PDF', ok: false },
];

export function Printers() {
  const reduce = useReducedMotion();
  return (
    <>
      <Hero />

      {PRINTERS.map((p, i) => (
        <Unit key={p.id} p={p} i={i} />
      ))}

      <section className="v8-sec v8-green" id="v8-p03">
        <div className="v8-wrap">
          <SecHead n="03" label="Side by side" lines={['The same page,', 'two *bodies.*']} lead="These are the only specs we state. Both work with the Seznik A4 app and the web Studio." side="Spec sheet" />
          <Rise className="v8-table v8-table-3 v8-spec">
            <div className="v8-tr v8-th">
              <span>Spec</span>
              <span>
                <img src={PRINTERS[0].src} alt="" />
                A4 Lite
              </span>
              <span>
                <img src={PRINTERS[1].src} alt="" />
                A4 HD
              </span>
            </div>
            {SPEC_ROWS.map((r) => (
              <div className="v8-tr" key={r.label}>
                <span>
                  <b>{r.label}</b>
                </span>
                <span>{r.lite}</span>
                <span>{r.hd}</span>
              </div>
            ))}
            <div className="v8-tr v8-tr-wide">
              <span>
                <b>Also works</b>
              </span>
              <span>Seznik label printers (TSPL), 100 mm labels, 8 dots/mm, Bluetooth</span>
            </div>
          </Rise>
        </div>
      </section>

      <section className="v8-sec" id="v8-p04">
        <div className="v8-wrap">
          <SecHead n="04" label="How it prints" lines={['Heat does', 'the *printing.*']} lead="A row of tiny heaters in the print head warms special thermal paper, dot by dot. Where it warms, the paper turns black. That’s the whole trick." side="Nothing to refill" />
          <div className="v8-split">
            <motion.ol className="v8-points" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.08)}>
              {NO_INK.map((p, i) => (
                <motion.li key={p.title} variants={up}>
                  <span>04.{i + 1}</span>
                  <b>{p.title}</b>
                  <p>{p.body}</p>
                </motion.li>
              ))}
            </motion.ol>
            <Dots />
          </div>
        </div>
      </section>

      <section className="v8-sec v8-black" id="v8-p05">
        <div className="v8-wrap">
          <SecHead n="05" label="Connect" lines={['Three ways to', 'reach the *printer.*']} lead="Bluetooth from the phone app, direct from a browser on a computer, or from anywhere through your phone." side="Bluetooth · USB · Cloud" />
          <motion.div className="v8-routes" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.12)}>
            {ROUTES.map((r, i) => (
              <motion.article key={r.t} variants={up}>
                <span className="v8-route-n">{i + 1}</span>
                <span className="v8-card-k">{r.k}</span>
                <h3>{r.t}</h3>
                <p>{r.b}</p>
                <ul>
                  {r.list.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </motion.article>
            ))}
          </motion.div>
          <Rise className="v8-table v8-browsers">
            {BROWSERS.map((b) => (
              <div className="v8-tr" key={b.b}>
                <span>
                  <b>{b.b}</b>
                </span>
                <span>{b.how}</span>
                <span className={b.ok ? 'yes' : 'no'}>{b.ok ? 'Prints' : 'Send or PDF'}</span>
              </div>
            ))}
          </Rise>
        </div>
      </section>

      <section className="v8-sec" id="v8-p06">
        <div className="v8-wrap">
          <SecHead n="06" label="Paper" lines={['Paper is the', 'only *refill.*']} lead="Thermal paper only. The heat from the printer turns the coating black." side="Shop paper" />
          <motion.ol className="v8-papers" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.07)}>
            {PAPERS.map((p, i) => (
              <motion.li key={p.t} variants={up}>
                <a href="/store?cat=paper">
                  <span className="n">06.{i + 1}</span>
                  <span className="t">{p.t}</span>
                  <span className="d">{p.b}</span>
                  <span className="go" aria-hidden>
                    →
                  </span>
                </a>
              </motion.li>
            ))}
          </motion.ol>
          <Rise as="p" className="v8-fine">
            Keep printed pages away from heat, and store them out of direct sun so they don’t fade.
          </Rise>
        </div>
      </section>

      <Cta
        n="07"
        lines={['Never buy', '*ink* again.']}
        lead="Add a printer to your cart and send the order to us on WhatsApp. The app and the Studio are free."
        links={[
          { href: '/store?cat=printers', label: 'Shop printers' },
          { href: '/download', label: 'Get the free app' },
        ]}
      />
    </>
  );
}

function Hero() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const ya = useTransform(scrollYProgress, [0, 1], ['0%', '-30%']);
  const yb = useTransform(scrollYProgress, [0, 1], ['0%', '-60%']);
  return (
    <section className="v8-hero v8-hero-page" ref={ref}>
      <div className="v8-wrap">
        <motion.div className="v8-hero-meta" initial={reduce ? false : 'hidden'} animate="show" variants={stagger(0.08, 0.1)}>
          <motion.span variants={up}>Printers</motion.span>
          <motion.span variants={up}>A4 Lite and A4 HD</motion.span>
          <motion.span variants={up}>216 mm · 8 dots/mm</motion.span>
          <motion.span variants={up}>Bluetooth · USB</motion.span>
        </motion.div>
        <div className="v8-phero">
          <Mask as="h1" lines={['Small printer.', 'Real A4.', 'No *ink.*']} className="v8-h1 v8-h1-m" immediate delay={0.1} />
          <div className="v8-phero-art" aria-hidden>
            <motion.div className="v8-phero-u lite" style={reduce ? undefined : { y: ya }} initial={reduce ? false : { x: '40%', opacity: 0 }} animate={{ x: '0%', opacity: 1 }} transition={{ duration: 1.1, delay: 0.3, ease: EASE }}>
              <div className="v8-hero-feed">
                <Page kind="bill" className="v8-hero-sheet" />
              </div>
              <img src={PRINTERS[0].src} alt="" />
              <span>01 · A4 Lite · dark</span>
            </motion.div>
            <motion.div className="v8-phero-u hd" style={reduce ? undefined : { y: yb }} initial={reduce ? false : { x: '40%', opacity: 0 }} animate={{ x: '0%', opacity: 1 }} transition={{ duration: 1.1, delay: 0.45, ease: EASE }}>
              <div className="v8-hero-feed">
                <Page kind="worksheet" className="v8-hero-sheet late" />
              </div>
              <img src={PRINTERS[1].src} alt="" />
              <span>02 · A4 HD · white</span>
            </motion.div>
          </div>
        </div>
        <div className="v8-hero-foot">
          <Rise as="p" className="v8-hero-lead" delay={0.5}>
            Seznik printers use heat, not ink. The page comes out sharp and black, and there is never a cartridge to buy. Both print full-width A4 from the phone app and from Chrome or Edge on a computer.
          </Rise>
          <Rise className="v8-row" delay={0.65}>
            <Btn href="/store?cat=printers">Shop printers</Btn>
            <Btn href="#v8-p03" kind="line">
              Compare specs
            </Btn>
          </Rise>
        </div>
      </div>
    </section>
  );
}

type P = (typeof PRINTERS)[number];

function Unit({ p, i }: { p: P; i: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.86, 1.02, 1.08]);
  const x = useTransform(scrollYProgress, [0, 1], [i ? '8%' : '-8%', i ? '-4%' : '4%']);
  const dark = i === 0;
  return (
    <section className={`v8-sec v8-unit ${dark ? 'v8-black' : ''}`} id={`v8-p0${i + 1}`} ref={ref}>
      <div className="v8-wrap">
        <SecHead n={`0${i + 1}`} label={`${p.short} · ${p.family}`} lines={[`A4 *${p.short.replace('A4 ', '')}.*`]} side={`${p.body} body`} />
        <motion.div className="v8-unit-img" style={reduce ? undefined : { scale, x }}>
          <img src={p.src} alt={p.name} />
        </motion.div>
        <div className="v8-unit-grid">
          <Rise className="v8-unit-for">
            <span className="v8-card-k">Who it’s for</span>
            <Mask as="h3" lines={[p.forWho + '.']} className="v8-h3" />
            <p>{p.forBody}</p>
            <ul className="v8-dashlist">
              {p.forList.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </Rise>
          <Rise className="v8-unit-spec" delay={0.12}>
            <p className="v8-lead">{p.tagline}</p>
            <dl>
              {[
                ['Paper', '216 mm thermal, full A4'],
                ['Resolution', '8 dots/mm ≈ 200 dpi'],
                ['Ink', 'None, ever'],
                ['Connection', 'Bluetooth'],
                ['Prints from', 'Android app · Chrome or Edge'],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <div className="v8-row">
              <Btn href="/store?cat=printers" kind={dark ? 'green' : 'black'}>
                Shop the {p.short}
              </Btn>
            </div>
          </Rise>
        </div>
      </div>
    </section>
  );
}
