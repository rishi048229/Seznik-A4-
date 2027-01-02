import { MARK_MM, MARK_SHAPES } from '@/lib/page-mark';

/** Draws the "Powered by" mark on a finished sheet of `width` × `height` mm. */
export function drawMark(context: CanvasRenderingContext2D, { width, height }: { width: number; height: number }, dotsPerMm: number, turned: boolean) {
  context.save();
  context.scale(dotsPerMm, dotsPerMm);
  if (turned) {
    context.translate(MARK_MM.edge + MARK_MM.height, (height - MARK_MM.width) / 2);
    context.rotate(Math.PI / 2);
  } else {
    context.translate((width - MARK_MM.width) / 2, height - MARK_MM.edge - MARK_MM.height);
  }
  for (const shape of MARK_SHAPES) {
    context.save();
    context.translate(shape.x, shape.y);
    context.scale(shape.scale, shape.scale);
    context.fillStyle = shape.white ? '#ffffff' : '#000000';
    context.fill(new Path2D(shape.d), 'evenodd');
    context.restore();
  }
  context.restore();
}
