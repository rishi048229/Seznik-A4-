import { StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';
import { sketchOf } from '@/lib/canvas/ops';
import type { Page, SketchBox } from '@/lib/canvas/types';

/** A cheap stand-in for a page: its background and a box for each element. */
export function Sketch({ boxes, bg, w, h, width }: { boxes: SketchBox[]; bg: string; w: number; h: number; width: number }) {
  const scale = width / w;
  return (
    <View style={[styles.page, { width, height: h * scale, backgroundColor: bg }]}>
      {boxes.map((box, index) => {
        const text = box.kind === 'text';
        return (
          <View
            key={index}
            style={{
              position: 'absolute',
              left: box.x * scale,
              top: box.y * scale,
              width: Math.max(1.5, box.w * scale),
              height: Math.max(1.5, (text ? Math.min(box.h, 8) : box.h) * scale),
              borderRadius: box.kind === 'shape' ? 2 : 1,
              backgroundColor: box.color,
              opacity: text ? 0.55 : box.kind === 'image' ? 0.7 : 0.9,
            }}
          />
        );
      })}
    </View>
  );
}

export function PageThumb({ page, w, h, width }: { page: Page; w: number; h: number; width: number }) {
  return <Sketch boxes={sketchOf(page)} bg={page.bg} w={w} h={h} width={width} />;
}

const styles = StyleSheet.create({
  page: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: '#9AA39E', borderRadius: 2 },
});

void Colors;
