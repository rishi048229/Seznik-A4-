/**
 * A real render of a canvas page (Skia, the same nodes as the editor): template thumbnails and the
 * full-size template preview draw the page itself, not a sketch of boxes.
 */
import { Canvas, Group, Rect, Skia, type SkTypefaceFontProvider } from '@shopify/react-native-skia';
import { memo } from 'react';

import type { Doc } from '@/lib/canvas/types';

import { ElementBody, PageSurface } from './nodes';
import { boxOf, staticTransform } from './scene-math';

/** The page's elements at mm scale (origin top-left). Use inside a Skia Canvas. */
export function PageLayer({ doc, pageIndex, provider }: { doc: Doc; pageIndex: number; provider: SkTypefaceFontProvider | null }) {
  const page = doc.pages[pageIndex] ?? doc.pages[0];
  const paper = Skia.XYWHRect(0, 0, doc.w, doc.h);
  return (
    <Group clip={paper}>
      <PageSurface page={page} w={doc.w} h={doc.h} />
      {page.elements.map((el) => (
        <Group key={el.id} transform={staticTransform(boxOf(el))} opacity={el.opacity}>
          <ElementBody el={el} provider={provider} />
        </Group>
      ))}
    </Group>
  );
}

/** A page drawn `width` px wide. */
export const PageCanvas = memo(function PageCanvas({ doc, pageIndex = 0, width, provider }: { doc: Doc; pageIndex?: number; width: number; provider: SkTypefaceFontProvider | null }) {
  const k = width / doc.w;
  const height = doc.h * k;
  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Rect x={0} y={0} width={width} height={height} color="#FFFFFF" />
      <Group transform={[{ scale: k }]}>
        <PageLayer doc={doc} pageIndex={pageIndex} provider={provider} />
      </Group>
    </Canvas>
  );
});
