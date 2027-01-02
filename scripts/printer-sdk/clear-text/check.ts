/**
 * Checks that the phone app and the website make the same dots of a text page, and that the words survive. Run:
 *   npx tsx scripts/printer-sdk/clear-text/check.ts
 * Needs a JDK (javac and java) on the path.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { clearText } from '../../../A4 web/src/lib/printer/clear-text';

type Page = { name: string; w: number; h: number; grey: Uint8Array; level: number };
const dir = mkdtempSync(join(tmpdir(), 'clear-text-'));

/** Strokes 0.6 dot wide (so never fully dark), a thick stroke beside them, and boxes filled with grey. */
function page(name: string, w: number, paper: number, ink: number, box: number | null, level = 128): Page {
  const h = 400;
  const grey = new Uint8Array(w * h).fill(paper);
  const mix = Math.round(paper + (ink - paper) * 0.6);
  for (let y = 40; y < 90; y++) for (let x = 40; x < w - 40; x += 12) grey[y * w + x] = mix;
  for (let y = 40; y < 90; y++) for (let x = 41; x < 46; x++) grey[y * w + x] = ink;
  if (box !== null) {
    for (let y = 150; y < 300; y++) for (let x = 100; x < 700; x++) grey[y * w + x] = box;
    for (let y = 200; y < 230; y++) for (let x = 200; x < 400; x += 9) grey[y * w + x] = ink;
  }
  // A pale table line right under dark words: it vanished there on a real print.
  for (let x = 40; x < w - 40; x++) grey[97 * w + x] = Math.round(paper + (ink - paper) * 0.5);
  return { name, w, h, grey, level };
}
function noise(w: number, h: number): Page {
  let seed = 7;
  const grey = Uint8Array.from({ length: w * h }, (_, i) => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return Math.max(0, Math.min(255, 128 + 100 * Math.sin(i / 37) * Math.cos(i / w / 23) + ((seed >> 16) % 50) - 25));
  });
  return { name: 'picture', w, h, grey, level: 150 };
}
const pages = [
  page('black', 1664, 255, 0, 200),
  page('blue', 2544, 255, 110, 190),
  page('scan', 1664, 190, 80, null, 112),
  page('grey', 2544, 255, 150, 190, 172),
  noise(1664, 500),
  noise(2545, 333),
];

let failed = 0;
const ok = (good: boolean, text: string) => {
  if (!good) failed += 1;
  console.log(good ? 'ok  ' : 'FAIL', text);
};
try {
  const files = pages.map((p, i) => {
    const file = join(dir, `${i}.raw`);
    writeFileSync(file, p.grey);
    return file;
  });
  const java = 'modules/thermal-printer/android/src/main/java/expo/modules/thermalprinter/ClearText.java';
  execFileSync('javac', ['-d', dir, java, 'scripts/printer-sdk/clear-text/ClearTextCheck.java']);
  execFileSync('java', ['-cp', dir, 'expo.modules.thermalprinter.ClearTextCheck', ...pages.flatMap((p, i) => [files[i], String(p.w), String(p.level)])]);
  pages.forEach((p, i) => {
    const web = clearText(p.grey, p.w, p.h, p.level);
    ok(Buffer.compare(Buffer.from(web), readFileSync(`${files[i]}.dots`)) === 0, `${p.name}: app and website make the same dots`);
    if (p.name === 'picture') return;
    let kept = 0;
    let all = 0;
    for (let x = 40; x < p.w - 40; x += 12) {
      all += 1;
      if (web[60 * p.w + x]) kept += 1;
    }
    ok(kept === all, `${p.name}: thin strokes kept ${kept} of ${all}`);
    let line = 0;
    for (let x = 40; x < p.w - 40; x++) line += web[97 * p.w + x];
    ok(line === p.w - 80, `${p.name}: the line under the words is whole`);
    ok(!web[120 * p.w + 500], `${p.name}: paper stays white`);
    const inBox = [[101, 151], [699, 299], [400, 170], [104, 250], [697, 200], [204, 215]].filter(([x, y]) => web[y * p.w + x]).length;
    ok(inBox === 0, `${p.name}: a grey box stays paper`);
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
if (failed) process.exit(1);
