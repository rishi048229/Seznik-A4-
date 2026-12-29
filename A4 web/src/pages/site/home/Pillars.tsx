/**
 * The three sections straight after the hero: No ink, Print from anywhere and Seznik Cloud.
 * Each has its own scene, driven by a clock that runs only while the scene is on screen.
 */
import { Bluetooth, Check, Cloud, Droplet, Flame, Laptop, Printer, RefreshCw, Smartphone, Zap } from '~/components/icons/glyph';
import { useRef } from 'react';

import { Reveal } from '~/components/motion';

import { PhoneHead } from './demos';
import { Fit, Sheet, type DocKind } from './docs';
import { lerp, ph, seg, useLoop, useNarrow, useOnScreen, useSceneClock, win } from './engine';
import { Checks, Head, MoreLink } from './kit';
import { Browser, Cursor, Phone, PrinterFeed } from './screens';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/* ================================================================ 1. No ink */

const GLYPHS: Record<string, string[]> = {
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  I: ['111', '010', '010', '010', '010', '010', '111'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  '.': ['0', '0', '0', '0', '0', '0', '1'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};

/** Dot positions of the two lines, centred on a grid. */
function bitmap(lines: string[]) {
  const widths = lines.map((line) => line.split('').reduce((w, ch) => w + GLYPHS[ch][0].length + 1, -1));
  const cols = Math.max(...widths) + 4;
  const rows = lines.length * 7 + (lines.length - 1) * 3 + 4;
  const dots: [number, number][] = [];
  lines.forEach((line, li) => {
    let x = Math.floor((cols - widths[li]) / 2);
    const y0 = 2 + li * 10;
    for (const ch of line) {
      const g = GLYPHS[ch];
      g.forEach((row, ry) => row.split('').forEach((v, rx) => v === '1' && dots.push([x + rx, y0 + ry])));
      x += g[0].length + 1;
    }
  });
  return { cols, rows, dots };
}
const INK = bitmap(['NO INK', 'EVER.']);

function ThermalScene() {
  const { ref, t } = useSceneClock(6.5, 0.8);
  const p = ph(t, 0.06, 0.74);
  const fade = 1 - seg(t, 0.92, 0.99);
  const heat = t > 0.06 && t < 0.76;
  const strike = ph(t, 0.18, 0.34);
  return (
    <div ref={ref} className="ni-scene" aria-hidden>
      <div className="ni-paper">
        <svg viewBox={`0 0 ${INK.cols} ${INK.rows}`} className="ni-dots">
          <defs>
            <clipPath id="ni-clip">
              <rect x="0" y="0" width={INK.cols} height={p * INK.rows} />
            </clipPath>
            <pattern id="ni-grid" width="1" height="1" patternUnits="userSpaceOnUse">
              <circle cx="0.5" cy="0.5" r="0.16" className="ni-dot-faint" />
            </pattern>
          </defs>
          <rect width={INK.cols} height={INK.rows} fill="url(#ni-grid)" />
          <g clipPath="url(#ni-clip)" opacity={fade}>
            {INK.dots.map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r="0.42" fill="#111" />
            ))}
          </g>
        </svg>
        <div className={`ni-head ${heat ? 'is-hot' : ''}`} style={{ top: `calc(16px + (100% - 32px) * ${p})` }}>
          <span className="ni-head-glow" />
          <span className="ni-head-bar">
            <Flame size={12} /> Heat, not ink
          </span>
        </div>
      </div>
      <div className="ni-tiles">
        <div className="ni-tile">
          <StoryBox className="ni-cart">
            <Droplet size={22} />
            <svg viewBox="0 0 40 40" className="ni-strike">
              <path d="M6 34 L34 6" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - strike} />
            </svg>
          </StoryBox>
          <b>₹0</b>
          <small>spent on ink or toner</small>
        </div>
        <div className="ni-tile">
          <StoryBox className="ni-ico">
            <RefreshCw size={20} />
          </StoryBox>
          <b>0</b>
          <small>cartridges to change</small>
        </div>
        <div className="ni-tile">
          <StoryBox className="ni-ico">
            <Zap size={20} />
          </StoryBox>
          <b>{Math.round(p * 100)}%</b>
          <small>{p >= 1 ? 'printed on battery' : 'printing on battery'}</small>
        </div>
      </div>
    </div>
  );
}

export function NoInk() {
  return (
    <section className="band hm-sec hm-noink" id="no-ink">
      <div className="container hm-split">
        <div>
          <Head
            eyebrow="No ink, ever"
            title={
              <>
                Heat does the printing. <em>Nothing to refill.</em>
              </>
            }
            lead="A row of tiny heaters in the print head warms the thermal paper, dot by dot. Where it warms, the paper turns black. No cartridge, no toner, no ribbon."
          />
          <Checks
            items={[
              'No ink or toner to buy, dry out or spill',
              '8 heat dots in every millimetre, about 200 dpi',
              'Battery powered: print where there is no plug point',
              'Quiet enough for a court corridor or a study table',
            ]}
          />
        </div>
        <Reveal y={30} delay={0.1}>
          <ThermalScene />
        </Reveal>
      </div>
    </section>
  );
}

/* ================================================================ 2. Print from anywhere */

type Pt = { x: number; y: number };
const ROUTE_WIDE = { w: 1120, h: 400, src: { x: 130, y: 170 }, cloud: { x: 430, y: 170 }, phone: { x: 700, y: 170 }, printer: { x: 965, y: 120 } };
const ROUTE_NARROW = { w: 380, h: 820, src: { x: 190, y: 105 }, cloud: { x: 190, y: 300 }, phone: { x: 190, y: 480 }, printer: { x: 190, y: 640 } };

function at(a: Pt, b: Pt, k: number): Pt {
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) };
}

function AnywhereScene() {
  const narrow = useNarrow(760);
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref);
  const T = useLoop(20, on, 0.32);
  const t = (T * 2) % 1;
  const second = Math.floor(T * 2) % 2 === 1;
  const R = narrow ? ROUTE_NARROW : ROUTE_WIDE;
  const leg1 = ph(t, 0.14, 0.32);
  const leg2 = ph(t, 0.4, 0.56);
  const packet = t < 0.36 ? at(R.src, R.cloud, leg1) : at(R.cloud, R.phone, leg2);
  const packetOn = win(t, 0.13, 0.57, 0.02);
  const cloudHot = win(t, 0.3, 0.42, 0.02);
  const phoneHot = t > 0.56 && t < 0.97;
  const bt = win(t, 0.62, 0.74, 0.02);
  const paper = ph(t, 0.7, 0.95);
  const doc: DocKind = second ? 'meeting' : 'certificate';
  const send = t > 0.08 && t < 0.13;
  const track = (a: Pt, b: Pt, k: number) => (
    <>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="an-track" />
      <line x1={a.x} y1={a.y} x2={lerp(a.x, b.x, k)} y2={lerp(a.y, b.y, k)} className="an-lit" />
    </>
  );
  return (
    <div ref={ref} className={`an-stage ${narrow ? 'is-narrow' : ''}`} aria-hidden>
      <Fit w={R.w} h={R.h}>
        <div className="an" style={{ width: R.w, height: R.h }}>
          <svg className="an-lines" width={R.w} height={R.h}>
            {track(R.src, R.cloud, leg1)}
            {track(R.cloud, R.phone, leg2)}
          </svg>

          {/* source: the website */}
          <div className="an-node an-src" style={{ left: R.src.x, top: R.src.y }}>
            <div className="an-card">
                <div className="an-web">
                  <span className="an-web-bar">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="an-web-sheet">
                    <Sheet kind={doc} />
                  </span>
                  <span className={`an-send ${send ? 'is-down' : ''}`}>Send to phone</span>
                </div>
            </div>
            <span className="an-label">
              <Laptop size={13} /> Website, at home
            </span>
          </div>

          <div className={`an-node an-cloud ${cloudHot > 0.5 ? 'is-hot' : ''}`} style={{ left: R.cloud.x, top: R.cloud.y }}>
            <span className="an-orb" style={{ boxShadow: `0 0 0 ${10 + cloudHot * 14}px rgba(0, 180, 81, ${0.08 + cloudHot * 0.12})` }}>
              <Cloud size={30} />
            </span>
            <span className="an-label">Seznik cloud</span>
          </div>

          <div className={`an-node an-phone ${phoneHot ? 'is-hot' : ''}`} style={{ left: R.phone.x, top: R.phone.y }}>
            <div className="an-ph">
              <div className="an-ph-head">
                <b>Print inbox</b>
                <span className="s-live" />
              </div>
              <div className={`an-job ${phoneHot ? 'on' : ''}`}>
                <span className="an-job-sheet">
                  <Sheet kind={doc} />
                </span>
                <span>
                  <b>{second ? 'Meeting notice' : 'Certificate'}</b>
                  <small>{t > 0.95 ? 'Printed' : t > 0.66 ? 'Printing…' : 'From website'}</small>
                </span>
              </div>
              <div className="an-job ghost">
                <span className="an-job-sheet" />
                <span>
                  <b>Duty roster</b>
                  <small>Printed · 9:10</small>
                </span>
              </div>
            </div>
            <span className="an-label">
              <Smartphone size={13} /> Phone with the app
            </span>
            <span className="an-bt" style={{ opacity: bt }}>
              <Bluetooth size={14} />
            </span>
          </div>

          <div className="an-node an-printer" style={{ left: R.printer.x, top: R.printer.y }}>
            <div className="an-pf">
              <PrinterFeed p={paper} kind={doc} busy={t > 0.68 && t < 0.96} />
            </div>
            <span className="an-label">
              <Printer size={13} /> Seznik, at the office
            </span>
          </div>

          <div className="an-packet" style={{ left: packet.x, top: packet.y, opacity: packetOn }}>
            <Sheet kind={doc} />
          </div>
        </div>
      </Fit>
    </div>
  );
}

export function Anywhere() {
  return (
    <section className="band hm-sec hm-anywhere" id="print-anywhere">
      <div className="container">
        <Head
          align="center"
          eyebrow="Print from anywhere · Plus"
          title={
            <>
              Make it at home. <em>It prints at the office.</em>
            </>
          }
          lead="Anything you make on the website goes through the Seznik cloud to your phone with the app. The Seznik next to that phone prints it."
        />
        <Reveal y={30}>
          <AnywhereScene />
        </Reveal>
        <Reveal className="an-note" y={14}>
          <Check size={18} aria-hidden />
          <p>
            <b>What you need:</b> Seznik Plus, the same account on both, and the Seznik A4 app on the phone that is connected to the printer. Jobs sent while
            the phone is away wait in its inbox.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ================================================================ 3. Cloud */

const PHONE_ROWS: { title: string; meta: string; kind: DocKind }[] = [
  { title: 'Ward 14 certificates', meta: 'Mon', kind: 'certificate' },
  { title: 'Biology notes, ch. 6', meta: '12 Dec', kind: 'notes' },
  { title: 'Offer poster', meta: '10 Dec', kind: 'offer' },
];

function CloudScene() {
  const { ref, t } = useSceneClock(11, 0.5);
  const s1 = ph(t, 0.18, 0.36);
  const s2 = ph(t, 0.6, 0.78);
  const savedPhone = t > 0.1;
  const onWeb = t > 0.36;
  const edited = t > 0.56;
  const onPhone2 = t > 0.78;
  // Flying chip: phone (left) → cloud (top centre) → browser (right), then back.
  const P = { x: 130, y: 210 };
  const C = { x: 290, y: 36 };
  const W = { x: 520, y: 150 };
  const arc = (a: Pt, b: Pt, c: Pt, k: number) => (k < 0.5 ? at(a, b, k * 2) : at(b, c, (k - 0.5) * 2));
  const chip1 = arc(P, C, W, s1);
  const chip2 = arc(W, C, P, s2);
  const used = 38.4 + (onWeb ? 1.6 : 0) + (onPhone2 ? 0.3 : 0);
  const quota = 200;
  const cursor: [number, number, number][] = [
    [0, 640, 400],
    [0.46, 640, 400],
    [0.52, 520, 233],
    [0.58, 520, 233],
    [0.62, 690, 32],
    [1, 690, 32],
  ];
  return (
    <div ref={ref} className="cl-stage" aria-hidden>
      <Fit w={760} h={480}>
        <div className="cl">
          <div className="cl-phone">
            <Phone>
              <div className="s-app">
                <PhoneHead title="Your designs" sub="Synced · Seznik Cloud" />
                <div className="s-app-body cl-list">
                  <div className={`cl-row is-new ${savedPhone ? 'on' : ''} ${t > 0.1 && t < 0.2 ? 'is-hot' : ''}`}>
                    <span className="cl-row-sheet">
                      <Sheet kind="notice" />
                    </span>
                    <span>
                      <b>Exam date sheet</b>
                      <small>Saved on phone · now</small>
                    </span>
                  </div>
                  <div className={`cl-row ${onPhone2 ? 'is-hot' : ''}`}>
                    <span className="cl-row-sheet">
                      <Sheet kind="resume" />
                    </span>
                    <span>
                      <b>{edited ? 'Duty roster, January' : 'Duty roster'}</b>
                      <small>{onPhone2 ? 'Edited on website · now' : 'Sun'}</small>
                    </span>
                  </div>
                  {PHONE_ROWS.map((r) => (
                    <div key={r.title} className="cl-row">
                      <span className="cl-row-sheet">
                        <Sheet kind={r.kind} />
                      </span>
                      <span>
                        <b>{r.title}</b>
                        <small>{r.meta}</small>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Phone>
          </div>

          <div className="cl-orb">
            <Cloud size={26} />
            <small>Seznik Cloud</small>
          </div>

          <div className="cl-web">
            <Browser title="Seznik Studio · Designs">
              <div className="cl-web-in">
                <div className="cl-web-head">
                  <b>Your designs</b>
                  <span>
                    <RefreshCw size={11} /> Live
                  </span>
                </div>
                <div className="cl-grid">
                  <div className={`cl-card is-new ${onWeb ? 'on' : ''}`}>
                    <span className="cl-card-sheet">
                      <Sheet kind="notice" />
                    </span>
                    <b>Exam date sheet</b>
                    <small>From phone · now</small>
                  </div>
                  <div className={`cl-card ${t > 0.5 && t < 0.62 ? 'is-sel' : ''}`}>
                    <span className="cl-card-sheet">
                      <Sheet kind="resume" />
                    </span>
                    <b>{edited ? 'Duty roster, January' : 'Duty roster'}</b>
                    <small>{edited ? 'Edited · now' : 'Sun'}</small>
                  </div>
                  {PHONE_ROWS.map((r) => (
                    <div key={r.title} className="cl-card">
                      <span className="cl-card-sheet">
                        <Sheet kind={r.kind} />
                      </span>
                      <b>{r.title}</b>
                      <small>{r.meta}</small>
                    </div>
                  ))}
                </div>
                <Cursor pts={cursor} t={t} clicks={[0.53]} />
              </div>
            </Browser>
          </div>

          <div className="cl-meter">
            <div className="cl-meter-top">
              <b>Cloud storage</b>
              <span>
                {used.toFixed(1)} MB of {quota} MB
              </span>
            </div>
            <div className="cl-bar">
              <i className="d" style={{ width: `${(22.6 / quota) * 100 + (onWeb ? 0.8 : 0)}%` }} />
              <i className="p" style={{ width: `${(11.2 / quota) * 100 + (onPhone2 ? 0.2 : 0)}%` }} />
              <i className="s" style={{ width: `${(4.6 / quota) * 100}%` }} />
            </div>
            <div className="cl-legend">
              <span className="d">Designs</span>
              <span className="p">PDFs</span>
              <span className="s">Photos & settings</span>
            </div>
          </div>

          <span className="cl-chip" style={{ left: chip1.x, top: chip1.y, opacity: win(t, 0.18, 0.36, 0.02) }}>
            <Sheet kind="notice" />
          </span>
          <span className="cl-chip" style={{ left: chip2.x, top: chip2.y, opacity: win(t, 0.6, 0.78, 0.02) }}>
            <Sheet kind="resume" />
          </span>
        </div>
      </Fit>
    </div>
  );
}

export function CloudSync() {
  return (
    <section className="band band-alt hm-sec hm-cloud" id="cloud">
      <div className="container hm-split is-flip">
        <Reveal y={30}>
          <CloudScene />
        </Reveal>
        <div>
          <Head
            eyebrow="Seznik Cloud · Plus"
            title={
              <>
                Save on the phone. <em>Open it on the website.</em>
              </>
            }
            lead="Your designs, PDFs and settings sync between the phone app and the website in real time. Plus gives you 200 MB of cloud storage."
          />
          <Checks
            items={['Real-time sync, both ways', 'Designs, PDFs, photos and printer settings', '200 MB of storage with Plus', 'Or keep everything on this phone only: printing works the same']}
          />
          <MoreLink to="/how-it-works#cloud">How sync works</MoreLink>
        </div>
      </div>
    </section>
  );
}
