import { cropPx, frameOf, photoMatrix, tiltScale, type PhotoEdit, type Rect, type Size, type TextMark } from '@/lib/photo-edit';

/** Drawing an edited photo in the browser. The phone draws the same edit with Skia (src/lib/photo-draw.ts). */

const LINE = 1.2;
const fontOf = (m: TextMark) => `${m.bold ? 700 : 400} ${m.size}px system-ui, sans-serif`;
let ruler: CanvasRenderingContext2D | null = null;

export function textSize(m: TextMark): Size {
  ruler ??= document.createElement('canvas').getContext('2d');
  const lines = m.text.split('\n');
  if (!ruler) return { w: m.size, h: m.size };
  ruler.font = fontOf(m);
  return { w: Math.max(m.size * 0.5, ...lines.map((l) => ruler!.measureText(l).width)), h: lines.length * m.size * LINE };
}

/** Light, look and sharpness, dot by dot: canvas filters do not work in every browser. */
function colour(image: ImageData, e: PhotoEdit) {
  const m = photoMatrix(e);
  const d = image.data;
  if (e.look !== 'color' || e.brightness || e.contrast || e.whiten) {
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
      d[i] = r * m[0] + g * m[1] + b * m[2] + m[4] * 255;
      d[i + 1] = r * m[5] + g * m[6] + b * m[7] + m[9] * 255;
      d[i + 2] = r * m[10] + g * m[11] + b * m[12] + m[14] * 255;
    }
  }
  if (!e.sharpen) return;
  const from = new Uint8ClampedArray(d);
  const { width: w, height: h } = image;
  const s = e.sharpen * 0.8;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      for (let c = i; c < i + 3; c++) d[c] = from[c] * (1 + 4 * s) - s * (from[c - 4] + from[c + 4] + from[c - w * 4] + from[c + w * 4]);
    }
  }
}

/** Draws `part` (frame pixels) of the edited photo to fill the canvas. */
export function drawPhoto(canvas: HTMLCanvasElement, image: CanvasImageSource, source: Size, e: PhotoEdit, part: Rect, k: number) {
  canvas.width = Math.max(1, Math.round(part.w * k));
  canvas.height = Math.max(1, Math.round(part.h * k));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  const f = frameOf(source, e.turn);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.setTransform(k, 0, 0, k, -part.x * k, -part.y * k);
  ctx.translate(f.w / 2, f.h / 2);
  ctx.rotate((e.tilt * Math.PI) / 180);
  const grow = tiltScale(f, e.tilt);
  ctx.scale(grow * (e.flipX ? -1 : 1), grow * (e.flipY ? -1 : 1));
  ctx.rotate((e.turn * Math.PI) / 2);
  ctx.drawImage(image, -source.w / 2, -source.h / 2, source.w, source.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  colour(pixels, e);
  ctx.putImageData(pixels, 0, 0);

  ctx.setTransform(k, 0, 0, k, -part.x * k, -part.y * k);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.textBaseline = 'middle';
  for (const m of e.marks) {
    if (m.kind === 'text') {
      ctx.fillStyle = m.color;
      ctx.font = fontOf(m);
      m.text.split('\n').forEach((line, i) => ctx.fillText(line, m.x, m.y + (i + 0.5) * m.size * LINE));
      continue;
    }
    ctx.strokeStyle = m.color;
    ctx.lineWidth = m.width;
    ctx.beginPath();
    ctx.moveTo(m.points[0], m.points[1]);
    if (m.points.length === 2) ctx.lineTo(m.points[0] + 0.1, m.points[1]);
    for (let i = 2; i < m.points.length; i += 2) ctx.lineTo(m.points[i], m.points[i + 1]);
    ctx.stroke();
  }
}

/** The finished picture as a JPG data address. */
export function savePhoto(image: CanvasImageSource, source: Size, e: PhotoEdit): { uri: string; width: number; height: number } {
  const canvas = document.createElement('canvas');
  drawPhoto(canvas, image, source, e, cropPx(e, source), 1);
  const uri = canvas.toDataURL('image/jpeg', 0.92);
  if (uri.length < 100) throw new Error('This picture could not be saved. Try a smaller one.');
  return { uri, width: canvas.width, height: canvas.height };
}

/** The picture, upright and no larger than the printer can use. */
export async function openPhoto(uri: string, max: number): Promise<{ image: HTMLCanvasElement } & Size> {
  const img = new Image();
  img.src = uri;
  await img.decode();
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const image = document.createElement('canvas');
  image.width = Math.max(1, Math.round(img.naturalWidth * scale));
  image.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = image.getContext('2d');
  if (!ctx) throw new Error('This browser could not open the picture.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, image.width, image.height);
  return { image, w: image.width, h: image.height };
}
