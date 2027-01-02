/**
 * How well "Remove handwriting" works: makes worksheet photos whose truth is known, cleans them and counts.
 *
 *   npx tsx scripts/handwriting/check.ts                 every ink on every sheet
 *   npx tsx scripts/handwriting/check.ts --out <folder>  also writes before and after pictures
 *   npx tsx scripts/handwriting/check.ts --java          also compares PageCleaner.java with clean-page.ts (needs a JDK)
 *   npx tsx scripts/handwriting/check.ts --java-only     only that
 *
 * Removed: handwriting dots (away from print) that are light in the result. Print lost: printed dots that came out less
 * than half as dark as on the same sheet before anyone wrote on it. "Hard" photos have weaker light, more blur and noise.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cleanPage, composePage, MIDDLE } from '../../src/lib/handwriting/clean-page';
import { RUB_SKSL, rubUniforms } from '../../src/lib/handwriting/rub-shader';
import { type InkName, type Layout, photo, type Photo, png, shaded, start } from './pages';

const LAYOUTS: Layout[] = ['questions', 'table', 'ruled', 'maths'];
const INKS: InkName[] = ['blue', 'darkblue', 'red', 'green', 'pencil', 'darkpencil', 'black'];
const COLOURED = ['blue', 'darkblue', 'red', 'green', 'mixed'];
const args = process.argv.slice(2);
const folder = args.includes('--out') ? args[args.indexOf('--out') + 1] : '';

const lum = (a: ArrayLike<number>, i: number) => (a[i * 4] * 77 + a[i * 4 + 1] * 150 + a[i * 4 + 2] * 29) >> 8;

type Count = { ink: number; inkLeft: number; print: number; lost: number; over: number; overLost: number };
const zero = (): Count => ({ ink: 0, inkLeft: 0, print: 0, lost: 0, over: 0, overLost: 0 });

function measure(p: Photo): Count & { ms: number; out: Uint8ClampedArray; blankLost: number } {
  const t = performance.now();
  const clean = cleanPage(p.filled, p.w, p.h);
  const ms = performance.now() - t;
  const out = composePage(clean, MIDDLE);
  const blank = cleanPage(p.blank, p.w, p.h);
  const truth = composePage(blank, 0);
  const blankOut = composePage(blank, MIDDLE);
  const c = zero();
  let blankLost = 0;
  for (let i = 0; i < p.w * p.h; i++) {
    const light = lum(out, i);
    if (p.ink[i] > 90 && p.print[i] < 12) {
      c.ink++;
      if (light < 215) c.inkLeft++;
    }
    if (p.print[i] <= 70) continue;
    const half = (255 - lum(truth, i)) * 0.5;
    c.print++;
    if (255 - light < half) c.lost++;
    if (255 - lum(blankOut, i) < half) blankLost++;
    if (p.ink[i] > 90) {
      c.over++;
      if (255 - light < half) c.overLost++;
    }
  }
  return { ...c, ms, out, blankLost };
}

const percent = (part: number, all: number) => (all ? (100 * part) / all : 0);
const show = (v: number) => v.toFixed(2).padStart(7);

function compareJava(photos: Photo[]) {
  const dir = mkdtempSync(join(tmpdir(), 'page-cleaner-'));
  const source = join(__dirname, '../../modules/thermal-printer/android/src/main/java/expo/modules/thermalprinter/PageCleaner.java');
  const bin = process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin/') : '';
  execFileSync(`${bin}javac`, ['-d', dir, source, join(__dirname, 'PageCleanerMain.java')], { stdio: 'inherit' });
  let bad = 0;
  for (const p of photos) {
    writeFileSync(join(dir, 'in.raw'), p.filled);
    const said = execFileSync(`${bin}java`, ['-Xmx600m', '-cp', dir, 'expo.modules.thermalprinter.PageCleanerMain', join(dir, 'in.raw'), String(p.w), String(p.h), dir]).toString().trim();
    const ours = cleanPage(p.filled, p.w, p.h);
    const page = readFileSync(join(dir, 'page.raw'));
    const map = readFileSync(join(dir, 'map.raw'));
    let differ = 0;
    for (let i = 0; i < page.length; i++) if (page[i] !== ours.page[i] || map[i] !== ours.map[i]) differ++;
    console.log(`java ${p.w}x${p.h}: ${said}, bytes that differ: ${differ}`);
    bad += differ;
  }
  rmSync(dir, { recursive: true, force: true });
  return bad;
}

/** The phone draws the result with a shader: how many bytes come out different from composePage(). */
function compareShader(p: Photo) {
  const clean = cleanPage(p.filled, p.w, p.h);
  let bad = 0;
  for (const edit of [{ strength: MIDDLE, off: [] }, { strength: 0, off: [] }, { strength: 100, off: [1] }, { strength: 30, off: [2, 3] }]) {
    const ours = composePage(clean, edit.strength, edit.off);
    const theirs = shaded(RUB_SKSL, rubUniforms(edit, 0), p.w, p.h, [clean.page, clean.map]);
    for (let i = 0; i < ours.length; i++) if (Math.abs(ours[i] - theirs[i]) > 1) bad++;
  }
  console.log(`shader: bytes that differ: ${bad}`);
  return bad;
}

async function main() {
  if (folder) mkdirSync(folder, { recursive: true });
  const failures: string[] = [];
  const sums = new Map<string, Count>();
  let slowest = 0;
  const all = !args.includes('--java-only');
  console.log('photo                        removed    lost  lost under ink  lost on a blank sheet');
  for (const harsh of all ? [false, true] : []) {
    for (const ink of [...INKS, 'mixed'] as (InkName | 'mixed')[]) {
      await start();
      LAYOUTS.forEach((layout, n) => {
        const seed = 21 + n * 7 + INKS.indexOf(ink as InkName) * 3 + (harsh ? 100 : 0);
        const mixed = ink === 'mixed';
        const p = photo({ layout, ink: mixed ? 'blue' : ink, seed, harsh, inks: mixed ? ['blue', 'red', 'green'] : undefined });
        const m = measure(p);
        slowest = Math.max(slowest, m.ms);
        const name = `${ink} ${harsh ? 'hard' : 'normal'}`;
        console.log(`${`${name} ${layout}`.padEnd(28)}${show(percent(m.ink - m.inkLeft, m.ink))} ${show(percent(m.lost, m.print))} ${show(percent(m.overLost, m.over))}         ${show(percent(m.blankLost, m.print))}`);
        const sum = sums.get(name) ?? zero();
        for (const key of Object.keys(sum) as (keyof Count)[]) sum[key] += m[key];
        sums.set(name, sum);
        if (percent(m.blankLost, m.print) > 1) failures.push(`${name} ${layout}: rubs print off a blank sheet`);
        if (folder) {
          writeFileSync(join(folder, `${layout}-${ink}${harsh ? '-hard' : ''}-1.png`), png(p.w, p.h, p.filled));
          writeFileSync(join(folder, `${layout}-${ink}${harsh ? '-hard' : ''}-2.png`), png(p.w, p.h, m.out));
        }
      });
    }
  }
  console.log('\nby ink                       removed    lost  lost under ink');
  for (const [name, c] of sums) {
    const removed = percent(c.ink - c.inkLeft, c.ink);
    const lost = percent(c.lost, c.print);
    console.log(`${name.padEnd(28)}${show(removed)} ${show(lost)} ${show(percent(c.overLost, c.over))}`);
    if (COLOURED.includes(name.split(' ')[0]) && (removed < 97 || lost > 1)) failures.push(`${name}: ${removed.toFixed(2)}% removed, ${lost.toFixed(2)}% print lost`);
  }
  console.log(`\nslowest page ${Math.round(slowest)} ms`);
  if (all) {
    await start();
    if (compareShader(photo({ layout: 'maths', ink: 'blue', seed: 9, harsh: false, inks: ['blue', 'red', 'green'] }))) failures.push('rub-shader.ts and composePage() differ');
  }
  if (args.includes('--java') || !all) {
    await start();
    const pages = LAYOUTS.map((layout, n) => photo({ layout, ink: INKS[n * 2], seed: 50 + n, harsh: n % 2 === 1, long: n === 3 ? 1400 : 2000 }));
    if (compareJava(pages)) failures.push('PageCleaner.java and clean-page.ts differ');
  }
  if (failures.length) {
    console.log(`\nNOT GOOD ENOUGH\n${failures.join('\n')}`);
    process.exit(1);
  }
  console.log('\nall good');
}

void main();
