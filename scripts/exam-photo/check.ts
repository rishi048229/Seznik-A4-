/**
 * Tests for the exam photo and signature tool (src/lib/exam-photo.ts, src/lib/jpeg.ts). Run:
 *   npx tsx scripts/exam-photo/check.ts
 * A stand-in encoder makes real JPEG markers around filler, so sizes are exact and nothing needs a browser.
 */
import { byteRange, clampExamCrop, cleanInk, cleanSignature, CUSTOM_START, EXAM_PRESETS, fitJpeg, looksSoft, presetsFor, specProblem, zoomLimits, type ExamSpec } from '../../src/lib/exam-photo';
import { asStored, jpegOrientation, padJpeg, readJpeg, setJpegDpi } from '../../src/lib/jpeg';

let failed = 0;
let passed = 0;
function ok(cond: boolean, msg: string) {
  if (cond) passed += 1;
  else {
    failed += 1;
    console.log('FAIL', msg);
  }
}

/** A JPEG skeleton of `size` bytes: start, (JFIF), frame header with the size, scan, end. */
function fake(w: number, h: number, size: number, jfif = true) {
  const head = [0xff, 0xd8, ...(jfif ? [0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0] : []), 0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xff, 0xda, 0, 2];
  const out = new Uint8Array(Math.max(size, head.length + 2)).fill(7);
  out.set(head);
  out.set([0xff, 0xd9], out.length - 2);
  return out;
}

async function main() {
  // ---- jpeg bytes
  const j = fake(200, 230, 900);
  ok(readJpeg(j)?.width === 200 && readJpeg(j)?.height === 230, 'size is read from the file');
  ok(readJpeg(j.slice(0, 500)) === null, 'a cut-off file is refused');
  ok(readJpeg(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0])) === null, 'a PNG is refused');
  for (const size of [900, 904, 5000, 66436, 66437, 66438, 66439, 66440, 66441, 200000]) {
    const p = padJpeg(j, size);
    ok(p?.length === size && readJpeg(p)?.width === 200 && readJpeg(p)?.height === 230, `padded to exactly ${size}`);
  }
  ok(padJpeg(j, 902) === null && padJpeg(j, 800) === null, 'impossible padding is refused');
  for (const jf of [true, false]) {
    const d = setJpegDpi(fake(50, 60, 700, jf), 300);
    ok(d[2] === 0xff && d[3] === 0xe0 && d[13] === 1 && ((d[14] << 8) | d[15]) === 300 && ((d[16] << 8) | d[17]) === 300, `dpi written (jfif ${jf})`);
    ok(readJpeg(d)?.width === 50 && d.length === (jf ? 700 : 718), 'dpi keeps the picture');
  }
  const exif = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0, 0xff, 0xd9]);
  ok(jpegOrientation(exif) === 6 && jpegOrientation(asStored(exif)) === 1 && jpegOrientation(exif) === 6, 'the turn note is taken out of a copy');

  // ---- presets
  ok(new Set(EXAM_PRESETS.map((p) => p.id)).size === EXAM_PRESETS.length, 'preset ids are unique');
  for (const p of EXAM_PRESETS) {
    ok(/^https:\/\/([\w.-]+\.)?(gov\.in|nic\.in|nta\.ac\.in|ibps\.in|iitm\.ac\.in|proteantech\.in)\//.test(p.source), `${p.id}: official source`);
    for (const kind of ['photo', 'signature'] as const) {
      const s = p[kind];
      if (!s) continue;
      ok(specProblem(s) === null, `${p.id} ${kind} is valid`);
      const r = byteRange(s);
      ok(r.min >= s.minKb * 1024 && r.max <= s.maxKb * 1000 && r.min <= r.max, `${p.id} ${kind} fits both readings of KB`);
    }
  }
  ok(!presetsFor('photo').some((p) => p.id === 'ssc' || p.id === 'rrb'), 'live-photo forms have no photo preset');
  const within = (s: ExamSpec | undefined, a: [number, number], b: [number, number]) => !!s && s.w >= a[0] && s.h >= a[1] && s.w <= b[0] && s.h <= b[1];
  const get = (id: string) => EXAM_PRESETS.find((p) => p.id === id)!;
  ok(within(get('gate').photo, [200, 260], [530, 690]) && within(get('gate').signature, [250, 80], [580, 180]), 'GATE sizes are inside its range');
  const gate = get('gate').photo!;
  ok(gate.w / gate.h >= 0.66 && gate.w / gate.h <= 0.89, 'GATE photo shape is allowed');
  ok(within(get('upsc').photo, [350, 350], [1000, 1000]) && within(get('upsc').signature, [350, 350], [500, 500]), 'UPSC sizes are inside its range');
  ok(within(get('rrb').signature, [140, 60], [4000, 4000]), 'RRB signature is over the minimum');

  // ---- the KB search
  const grow = (spec: ExamSpec, base: number, top: number) => (q: number) => fake(spec.w, spec.h, Math.round(base + (top - base) * Math.pow(q / 100, 3)));
  for (const p of [...EXAM_PRESETS.flatMap((x) => [x.photo, x.signature]), ...Object.values(CUSTOM_START)]) {
    if (!p) continue;
    const { min, max } = byteRange(p);
    for (const [name, base, top] of [['tiny', 700, 2500], ['middling', 900, max * 1.5], ['huge', 900, max * 12], ['jumps over the range', min * 0.5, max * 3]] as const) {
      const r = await fitJpeg(p, grow(p, base, top));
      ok(r.ok && r.bytes.length >= min && r.bytes.length <= max && readJpeg(r.bytes)?.width === p.w, `${p.w}x${p.h} ${p.minKb}-${p.maxKb} ${name}: ${r.ok ? r.bytes.length : r.reason}`);
    }
  }
  const s = CUSTOM_START.photo;
  const big = await fitJpeg(s, () => fake(s.w, s.h, 90_000));
  ok(!big.ok && big.reason === 'too-big' && big.smallest === 90_000, 'a picture that cannot fit is refused, with its size');
  const exact = await fitJpeg({ ...s, minKb: 20, maxKb: 20 }, grow(s, 1000, 60_000));
  ok(exact.ok && exact.bytes.length === 20 * 1024, 'exactly 20 KB is possible');
  const nearly = await fitJpeg({ ...s, minKb: 20, maxKb: 20 }, () => fake(s.w, s.h, 20 * 1024 - 2));
  ok(!nearly.ok, 'two bytes short with no room is refused, not faked');
  const wrong = await fitJpeg(s, () => fake(199, 230, 30_000));
  ok(!wrong.ok && wrong.reason === 'broken', 'a file of other pixels is refused');
  const sharp = await fitJpeg(s, grow(s, 1000, 200_000));
  ok(sharp.ok && !sharp.padded && sharp.bytes.length > 45_000, 'the best quality that fits is used');
  const small = await fitJpeg(s, grow(s, 1000, 9_000));
  ok(small.ok && small.padded && small.quality === 100, 'filler only after the best quality');
  ok(specProblem({ ...s, minKb: 60 }) !== null && specProblem({ ...s, w: 0 }) !== null && specProblem({ ...s, maxKb: NaN }) !== null && specProblem({ ...s, h: 20.5 }) !== null, 'bad numbers are caught');

  // ---- crop
  const limits = zoomLimits('signature', 4 / 3, 3);
  const c = clampExamCrop({ scale: 0.01, x: 9, y: -9 }, 1, 3 / (4 / 3), limits);
  ok(Math.abs(c.scale * 2.25 - 1) < 1e-9 && Math.abs(c.y) < 1e-9 && c.x > 0 && c.x < 0.5, 'a signature can be zoomed out until it is whole');
  ok(clampExamCrop({ scale: 0.2, x: 0, y: 0 }, 1, 2, zoomLimits('photo', 1, 1)).scale === 1, 'a photo always fills the frame');
  ok(looksSoft({ w: 700, h: 900, minKb: 0, maxKb: 100 }, { width: 300, height: 400 }, { scale: 1, x: 0, y: 0 }) && !looksSoft({ w: 200, h: 230, minKb: 0, maxKb: 100 }, { width: 1200, height: 1600 }, { scale: 2, x: 0, y: 0 }), 'small photos are noticed');

  // ---- signature clean-up: blue ink on paper that darkens to the right
  const W = 300;
  const H = 100;
  const px = new Uint8Array(W * H * 4);
  const isInk = (x: number, y: number) => x > 40 && x < 260 && Math.abs(y - 50 - 20 * Math.sin(x / 14)) < 2;
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      const paper = 235 - (x / W) * 110;
      const k = isInk(x, y) ? 0.45 : 1;
      px.set([paper * k, paper * k, Math.min(255, paper * (k === 1 ? 1 : 0.8)), 255], (y * W + x) * 4);
    }
  const blank = px.slice();
  ok(cleanInk(px, W, H), 'ink is found');
  let inkOk = 0;
  let inkN = 0;
  let paperOk = 0;
  let paperN = 0;
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      const v = px[(y * W + x) * 4];
      if (isInk(x, y)) {
        inkN += 1;
        if (v < 90) inkOk += 1;
      } else {
        paperN += 1;
        if (v > 245) paperOk += 1;
      }
    }
  ok(inkOk / inkN > 0.98, `ink is dark (${inkOk}/${inkN})`);
  ok(paperOk / paperN > 0.99, `paper is white, shadow gone (${paperOk}/${paperN})`);
  for (let i = 0; i < blank.length; i += 4) blank[i] = blank[i + 1] = blank[i + 2] = 200 - ((i / 4) % W) / 10;
  const before = blank.slice();
  ok(!cleanInk(blank, W, H) && blank.every((v, i) => v === before[i]), 'an empty page is left alone');

  // ---- the same, zoomed out onto white: the margin must not turn the paper grey
  const F = 400;
  const at = { left: 50.4 / F, top: 150.4 / F, width: W / F, height: H / F };
  const framed = new Uint8Array(F * F * 4).fill(255);
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      const v = (235 - (x / W) * 110) * (isInk(x, y) ? 0.45 : 1);
      framed.set([v, v, v, 255], ((y + 150) * F + x + 50) * 4);
    }
  ok(cleanSignature(framed, F, F, at), 'ink is found when zoomed out');
  let grey = 0;
  let black = 0;
  for (let y = 0; y < F; y += 1)
    for (let x = 0; x < F; x += 1) {
      const v = framed[(y * F + x) * 4];
      if (isInk(x - 50, y - 150)) black += v < 90 ? 1 : 0;
      else if (v <= 245) grey += 1;
    }
  ok(black / inkN > 0.98 && grey < F * F * 0.001, `zoomed out: dark ink, white paper (${black}/${inkN}, ${grey} grey)`);

  console.log(`${passed} passed, ${failed} failed`);
  if (failed) process.exit(1);
}
void main();
