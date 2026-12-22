import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';

import { NO_INK, PRINTERS, SPEC_ROWS } from './content';
import { ChapterHead, Cta, EASE, ProgressRail, Reveal, Tick, VIEW, Words, rise, stagger, type RailItem } from './parts';
import { Sheet } from './Sheets';

const RAIL: RailItem[] = [
  { id: 'v7-p01', n: '01', label: 'Meet them' },
  { id: 'v7-p02', n: '02', label: 'Side by side' },
  { id: 'v7-p03', n: '03', label: 'Who it’s for' },
  { id: 'v7-p04', n: '04', label: 'How it prints' },
  { id: 'v7-p05', n: '05', label: 'Connect' },
  { id: 'v7-p06', n: '06', label: 'Paper' },
];

export function Printers() {
  const reduce = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const yLite = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const yHd = useTransform(scrollYProgress, [0, 1], [0, 60]);
  return (
    <>
      <ProgressRail items={RAIL} />
      <section className="v7-phero v7-prhero" ref={heroRef}>
        <div className="v7-hero-sky" aria-hidden>
          <span className="a" />
          <span className="b" />
        </div>
        <div className="v7-wrap v7-prhero-grid">
          <div>
            <motion.span className="v7-eyebrow" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <i /> Printers · A4 Lite and A4 HD
            </motion.span>
            <Words as="h1" text={'Small printer. Real A4. No\u00a0ink.'} accent={['No\u00a0ink.']} className="v7-h1" immediate />
            <motion.p className="v7-lead" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.7, ease: EASE }}>
              Seznik printers use heat, not ink. The page comes out sharp and black, and there is never a cartridge to buy. Both print full-width A4 from the phone app and from Chrome or Edge on a computer.
            </motion.p>
            <motion.div className="v7-row" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65, duration: 0.7, ease: EASE }}>
              <a href="/store?cat=printers" className="v7-btn v7-btn-lg">
                Shop printers
              </a>
              <a href="#v7-p02" className="v7-btn v7-btn-ghost v7-btn-lg">
                Compare specs ↓
              </a>
            </motion.div>
          </div>
          <div className="v7-prhero-art" aria-hidden>
            <motion.div className="v7-prhero-unit lite" style={reduce ? undefined : { y: yLite }} initial={reduce ? false : { opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, delay: 0.2, ease: EASE }}>
              <div className="v7-prhero-feed">
                <Sheet kind="bill" className="v7-prhero-sheet" />
              </div>
              <img src={PRINTERS[0].src} alt="" />
              <span className="v7-prhero-tag">A4 Lite · dark</span>
            </motion.div>
            <motion.div className="v7-prhero-unit hd" style={reduce ? undefined : { y: yHd }} initial={reduce ? false : { opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, delay: 0.4, ease: EASE }}>
              <div className="v7-prhero-feed">
                <Sheet kind="worksheet" className="v7-prhero-sheet late" />
              </div>
              <img src={PRINTERS[1].src} alt="" />
              <span className="v7-prhero-tag">A4 HD · white</span>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="v7-band" id="v7-p01">
        <div className="v7-wrap">
          <ChapterHead n="01" eyebrow="Meet them" title="A4 Lite and A4 HD." accent={['A4', 'HD.']} lead="Both print full-width A4 pages. The app tells them apart by their Bluetooth name and sets the page width for each." />
          <div className="v7-meet">
            {PRINTERS.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.12} className={`v7-meet-card ${i === 0 ? 'dark' : ''}`}>
                <div className="v7-meet-photo">
                  <motion.img src={p.src} alt={p.name} whileHover={{ scale: 1.04, rotate: -1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }} />
                </div>
                <div className="v7-meet-body">
                  <span className="v7-pill">{p.family}</span>
                  <h3>{p.name}</h3>
                  <p>{p.tagline}</p>
                  <dl>
                    <div>
                      <dt>Paper</dt>
                      <dd>216 mm</dd>
                    </div>
                    <div>
                      <dt>Dots</dt>
                      <dd>8 / mm</dd>
                    </div>
                    <div>
                      <dt>Ink</dt>
                      <dd>None</dd>
                    </div>
                  </dl>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="v7-band v7-band-soft" id="v7-p02">
        <div className="v7-wrap">
          <ChapterHead n="02" eyebrow="Side by side" title="The same page, two bodies." accent={['two', 'bodies.']} lead="These are the only specs we state. Both work with the A4 Print app and the web Studio." />
          <Reveal>
            <div className="v7-table-wrap">
              <table className="v7-table v7-spec">
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="v7-sr">Spec</span>
                    </th>
                    {PRINTERS.map((p) => (
                      <th scope="col" key={p.id}>
                        <img src={p.src} alt="" aria-hidden />
                        {p.short}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SPEC_ROWS.map((row, i) => (
                    <motion.tr key={row.label} initial={reduce ? false : { opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={VIEW} transition={{ duration: 0.5, delay: i * 0.05, ease: EASE }}>
                      <th scope="row">{row.label}</th>
                      <td>{row.lite}</td>
                      <td>{row.hd}</td>
                    </motion.tr>
                  ))}
                  <tr>
                    <th scope="row">Also works</th>
                    <td colSpan={2}>Seznik label printers (TSPL), 100 mm labels, 8 dots/mm, Bluetooth</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="v7-band" id="v7-p03">
        <div className="v7-wrap">
          <ChapterHead n="03" eyebrow="Who it’s for" title="Pick by where it will live." accent={['where']} lead="They print the same pages. The difference is the body: a slim dark bar, or a softer white one." />
          <motion.div className="v7-for" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.14)}>
            {PRINTERS.map((p, i) => (
              <motion.article key={p.id} variants={rise} className={i === 0 ? 'dark' : ''}>
                <span className="v7-for-n">{p.short}</span>
                <h3>{p.forWho}</h3>
                <p>{p.forBody}</p>
                <ul>
                  {p.forList.map((f) => (
                    <li key={f}>
                      <Tick /> {f}
                    </li>
                  ))}
                </ul>
              </motion.article>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="v7-band v7-band-soft" id="v7-p04">
        <div className="v7-wrap v7-fchap">
          <div className="v7-fchap-text">
            <ChapterHead n="04" eyebrow="How it prints" title="Heat does the printing. Nothing to refill." accent={['Heat']} lead="A row of tiny heaters in the print head warms special thermal paper, dot by dot. Where it warms, the paper turns black. That’s the whole trick." />
            <div className="v7-mini-grid">
              {NO_INK.map((n, i) => (
                <Reveal key={n.title} delay={i * 0.06} y={18}>
                  <h4>{n.title}</h4>
                  <p>{n.body}</p>
                </Reveal>
              ))}
            </div>
          </div>
          <Reveal className="v7-fchap-art" y={40}>
            <DotSquare />
          </Reveal>
        </div>
      </section>

      <section className="v7-band" id="v7-p05">
        <div className="v7-wrap">
          <ChapterHead n="05" eyebrow="Connect" title="Three ways to reach the printer." accent={['Three']} lead="Bluetooth from the phone app, direct from a browser on a computer, or from anywhere through your phone." />
          <motion.div className="v7-routes" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.14)}>
            <motion.article variants={rise}>
              <RouteArt kind="phone" />
              <span className="v7-pill">Phone app · Android</span>
              <h3>Bluetooth from your phone</h3>
              <p>Switch the printer on, open the Seznik A4 app and tap Connect. The app recognises the model and prints every tool, offline.</p>
            </motion.article>
            <motion.article variants={rise}>
              <RouteArt kind="web" />
              <span className="v7-pill">Website · Chrome or Edge</span>
              <h3>Direct print from a browser</h3>
              <p>On Windows, macOS, Linux or ChromeOS, pair the printer once in Bluetooth settings (or plug in over USB), then tap Connect on the Printer page. Nothing to install.</p>
            </motion.article>
            <motion.article variants={rise}>
              <RouteArt kind="anywhere" />
              <span className="v7-pill">Plus · any browser</span>
              <h3>From anywhere, through your phone</h3>
              <p>Tap Send to phone on the website or another phone. The app on the phone next to the printer picks up the job and prints it.</p>
            </motion.article>
          </motion.div>
          <Reveal>
            <p className="v7-note">
              <b>iPhone and Safari:</b> these browsers cannot reach Bluetooth printers. Make the page on the website and send it to an Android phone with the app, or save a PDF.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="v7-band v7-band-soft" id="v7-p06">
        <div className="v7-wrap">
          <ChapterHead n="06" eyebrow="Paper" title="Paper is the only refill." accent={['only']} lead="Thermal paper only. The heat from the printer turns the coating black." />
          <motion.div className="v7-papers" initial={reduce ? false : 'hidden'} whileInView="show" viewport={VIEW} variants={stagger(0.08)}>
            {[
              { t: 'A4 thermal paper', b: 'The everyday refill. Sharp black print, smooth feed.' },
              { t: 'Long-life A4 paper', b: 'For bills, agreements and records you keep. Stays readable for 10+ years.' },
              { t: 'A4 fan-fold paper', b: '200 joined sheets in one stack for big print runs.' },
              { t: 'A4 sticker sheets', b: 'Self-adhesive sheets for labels, name stickers and price tags.' },
              { t: 'Tattoo stencil paper', b: 'Thermal transfer sheets for the Tattoo studio in the app.' },
            ].map((p, i) => (
              <motion.a key={p.t} href="/store?cat=paper" variants={rise} whileHover={{ y: -6 }} className="v7-paper">
                <span className="v7-paper-stack" style={{ ['--i' as string]: i }}>
                  <i />
                  <i />
                  <i />
                </span>
                <h4>{p.t}</h4>
                <p>{p.b}</p>
              </motion.a>
            ))}
          </motion.div>
          <Reveal>
            <p className="v7-fine v7-center">Keep printed pages away from heat, and store them out of direct sun so they don’t fade.</p>
          </Reveal>
        </div>
      </section>

      <Cta title="Get a printer that never needs ink." accent={['never']} lead="Add it to your cart and send the order to us on WhatsApp. The app and the Studio are free."
        links={[
          { href: '/store?cat=printers', label: 'Shop printers' },
          { href: '/download', label: 'Get the free app →' },
        ]}
      />
    </>
  );
}

function DotSquare() {
  const reduce = useReducedMotion();
  const dots = 8;
  const step = 120 / dots;
  // The heated dots spell a small "A": that is all thermal printing is.
  const art = ['...##...', '..#..#..', '.#....#.', '.#....#.', '.######.', '.#....#.', '.#....#.', '........'];
  return (
    <figure className="v7-dotsq">
      <svg viewBox="0 0 120 120" role="img" aria-label="8 by 8 dots in one square millimetre">
        <rect width="120" height="120" rx="10" className="bg" />
        {Array.from({ length: dots }, (_, row) =>
          Array.from({ length: dots }, (_, col) => (
            <motion.circle
              key={`${row}-${col}`}
              cx={step * col + step / 2}
              cy={step * row + step / 2}
              r={step * 0.34}
              className={art[row][col] === '#' ? 'on' : undefined}
              initial={reduce ? false : { scale: 0, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={VIEW}
              transition={{ delay: row * 0.06 + col * 0.02, type: 'spring', stiffness: 300, damping: 18 }}
            />
          )),
        )}
      </svg>
      <figcaption>
        <b>8 × 8</b> dots in one square millimetre. Over 1,600 heaters across the page.
      </figcaption>
    </figure>
  );
}

function RouteArt({ kind }: { kind: 'phone' | 'web' | 'anywhere' }) {
  return (
    <div className={`v7-route-art ${kind}`} aria-hidden>
      <span className="dev">{kind === 'web' ? <i className="lap" /> : <i className="ph" />}</span>
      <span className="wire">
        <b />
      </span>
      {kind === 'anywhere' ? (
        <>
          <span className="dev">
            <i className="ph" />
          </span>
          <span className="wire">
            <b />
          </span>
        </>
      ) : null}
      <span className="dev pr">
        <img src="/printers/a4-lite.webp" alt="" />
      </span>
    </div>
  );
}
