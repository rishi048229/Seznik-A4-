/**
 * No ink, and Print from anywhere.
 * Each has its own scene, driven by a clock that runs only while the scene is on screen.
 */
import { Check, Droplet, Flame, RefreshCw, Zap } from '~/components/icons/glyph';

import { Reveal } from '~/components/motion';

import { ph, seg, useSceneClock } from './engine';
import { FarScene } from './FarScene';
import { Checks, Head } from './kit';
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
              '203 dpi on the A4 Lite, 300 dpi on the A4 HD',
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

export function Anywhere() {
  return (
    <section className="band hm-sec hm-anywhere" id="print-anywhere">
      <div className="container">
        <Head
          align="center"
          eyebrow="Print from anywhere · Pro"
          title={
            <>
              Make it at home. <em>It prints at the office.</em>
            </>
          }
          lead="Anything you make on the website goes through the Seznik cloud to your phone with the app. The Seznik next to that phone prints it."
        />
        <Reveal y={30}>
          <FarScene />
        </Reveal>
        <Reveal className="an-note" y={14}>
          <Check size={18} aria-hidden />
          <p>
            <b>What you need:</b> Seznik Professional, the same account on both, and the Seznik A4 app on the phone that is connected to the printer. Jobs sent while
            the phone is away wait in its inbox.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
