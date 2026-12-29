import { BlendMode, FilterMode, FontWeight, ImageFormat, MipmapMode, PaintStyle, Skia, StrokeCap, StrokeJoin, TileMode, type SkCanvas, type SkImage } from '@shopify/react-native-skia';

import { readBytes, writeFile } from '@/lib/convert/phone-files';
import { EDIT_MAX_PX, cropPx, frameOf, photoMatrix, sharpKernel, tiltScale, type PhotoEdit, type Size, type TextMark } from '@/lib/photo-edit';
import { downscaleForPrint } from '@/lib/printables/image-data';
import { base64ToBytes } from '@/lib/sync/core/base64';

/** Drawing an edited photo on the phone. The screen and the saved picture use the same drawing. */

export type Photo = { image: SkImage } & Size;

export async function openPhoto(uri: string, mimeType?: string): Promise<Photo> {
  // Shrinks while decoding and applies the camera's turn.
  const small = await downscaleForPrint(uri, mimeType, EDIT_MAX_PX);
  const bytes = small ? base64ToBytes(small.base64) : await readBytes(uri);
  const image = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(bytes));
  if (!image) throw new Error('This picture could not be opened. Try a JPG or PNG.');
  return { image, w: image.width(), h: image.height() };
}

function paragraphOf(m: Pick<TextMark, 'text' | 'size' | 'color' | 'bold'>) {
  const builder = Skia.ParagraphBuilder.Make({});
  builder.pushStyle({ color: Skia.Color(m.color), fontFamilies: ['sans-serif'], fontSize: m.size, fontStyle: { weight: m.bold ? FontWeight.Bold : FontWeight.Normal } });
  builder.addText(m.text || ' ');
  builder.pop();
  const paragraph = builder.build();
  paragraph.layout(100_000);
  return paragraph;
}

export function textSize(m: TextMark): Size {
  const p = paragraphOf(m);
  return { w: Math.max(m.size * 0.5, p.getLongestLine()), h: p.getHeight() };
}

/** The whole frame in its own pixels, from (0, 0). */
export function drawPhoto(canvas: SkCanvas, image: SkImage, source: Size, e: PhotoEdit) {
  const f = frameOf(source, e.turn);
  const paper = Skia.Paint();
  paper.setColor(Skia.Color('#FFFFFF'));
  const frame = Skia.XYWHRect(0, 0, f.w, f.h);
  canvas.drawRect(frame, paper);
  // The layer holds the paper too, so see-through pictures are coloured like the rest.
  const look = Skia.Paint();
  look.setColorFilter(Skia.ColorFilter.MakeMatrix(photoMatrix(e)));
  if (e.sharpen > 0) look.setImageFilter(Skia.ImageFilter.MakeMatrixConvolution(3, 3, sharpKernel(e.sharpen * 0.8), 1, 0, 1, 1, TileMode.Clamp, false));
  canvas.save();
  canvas.clipRect(frame, 1, true);
  canvas.saveLayer(look, frame);
  canvas.drawRect(frame, paper);
  canvas.translate(f.w / 2, f.h / 2);
  canvas.rotate(e.tilt, 0, 0);
  const grow = tiltScale(f, e.tilt);
  canvas.scale(grow * (e.flipX ? -1 : 1), grow * (e.flipY ? -1 : 1));
  canvas.rotate(e.turn * 90, 0, 0);
  canvas.drawImageRectOptions(image, Skia.XYWHRect(0, 0, image.width(), image.height()), Skia.XYWHRect(-source.w / 2, -source.h / 2, source.w, source.h), FilterMode.Linear, MipmapMode.Linear, null);
  canvas.restore();
  for (const m of e.marks) {
    if (m.kind === 'text') {
      paragraphOf(m).paint(canvas, m.x, m.y);
      continue;
    }
    const pen = Skia.Paint();
    pen.setAntiAlias(true);
    pen.setBlendMode(BlendMode.SrcOver);
    pen.setStyle(PaintStyle.Stroke);
    pen.setStrokeCap(StrokeCap.Round);
    pen.setStrokeJoin(StrokeJoin.Round);
    pen.setStrokeWidth(m.width);
    pen.setColor(Skia.Color(m.color));
    const path = Skia.PathBuilder.Make();
    path.moveTo(m.points[0], m.points[1]);
    // A dot is a very short line.
    if (m.points.length === 2) path.lineTo(m.points[0] + 0.1, m.points[1]);
    for (let i = 2; i < m.points.length; i += 2) path.lineTo(m.points[i], m.points[i + 1]);
    canvas.drawPath(path.build(), pen);
  }
  canvas.restore();
}

/** Draws the finished picture into a new JPG and returns where it is. */
export function savePhoto(image: SkImage, source: Size, e: PhotoEdit, name: string): string {
  const c = cropPx(e, source);
  const w = Math.max(1, Math.round(c.w));
  const h = Math.max(1, Math.round(c.h));
  const surface = Skia.Surface.MakeOffscreen(w, h) ?? Skia.Surface.Make(w, h);
  if (!surface) throw new Error('Not enough memory for this picture. Try a smaller one.');
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('#FFFFFF'));
  canvas.translate(-c.x, -c.y);
  drawPhoto(canvas, image, source, e);
  surface.flush();
  const bytes = surface.makeImageSnapshot().encodeToBytes(ImageFormat.JPEG, 92);
  if (!bytes?.length) throw new Error('This picture could not be saved.');
  return writeFile(bytes, name);
}
