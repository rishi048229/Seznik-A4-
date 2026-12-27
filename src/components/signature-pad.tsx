import { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Path, Svg } from 'react-native-svg';

import { useScreenScroll } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Colors, themedStyles } from '@/constants/theme';

import { SIGNATURE_BOX } from '@/lib/signature-svg';

export { SIGNATURE_BOX, signatureSvg } from '@/lib/signature-svg';

function round(value: number) {
  return Math.round(value * 10) / 10;
}

/**
 * Draw with a finger. Strokes are SVG path strings in a 300×120 box.
 * The gesture runs on the JS thread (runOnJS), so there are no worklets here.
 */
export function SignaturePad({ strokes, onChange }: { strokes: string[]; onChange: (strokes: string[]) => void }) {
  const [current, setCurrent] = useState('');
  const [size, setSize] = useState({ width: 1, height: 1 });

  // A stroke that goes up or down must draw, not scroll the page.
  const { holdScroll } = useScreenScroll();
  useEffect(() => () => holdScroll(false), [holdScroll]);

  const sx = SIGNATURE_BOX.width / size.width;
  const sy = SIGNATURE_BOX.height / size.height;

  const pan = Gesture.Pan()
    .runOnJS(true)
    .minDistance(0)
    .onBegin((event) => {
      holdScroll(true);
      setCurrent(`M${round(event.x * sx)} ${round(event.y * sy)}`);
    })
    .onUpdate((event) => setCurrent((path) => `${path} L${round(event.x * sx)} ${round(event.y * sy)}`))
    .onFinalize(() => {
      holdScroll(false);
      setCurrent((path) => {
        if (path) onChange([...strokes, path.includes('L') ? path : `${path} l0.1 0.1`]);
        return '';
      });
    });

  function onLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width: Math.max(1, width), height: Math.max(1, height) });
  }

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.pad} onLayout={onLayout} accessibilityLabel="Signature pad. Draw your signature with your finger.">
        <Svg width="100%" height="100%" viewBox={`0 0 ${SIGNATURE_BOX.width} ${SIGNATURE_BOX.height}`}>
          {[...strokes, current].filter(Boolean).map((d, index) => (
            <Path key={index} d={d} stroke="#000" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </Svg>
        {strokes.length === 0 && !current ? (
          <View style={styles.hint} pointerEvents="none">
            <ThemedText type="small" themeColor="textSecondary">
              Sign here
            </ThemedText>
          </View>
        ) : null}
        <View style={styles.line} pointerEvents="none" />
      </View>
    </GestureDetector>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  pad: {
    width: '100%',
    aspectRatio: SIGNATURE_BOX.width / SIGNATURE_BOX.height,
    borderRadius: 18,
    backgroundColor: Colors.light.paper,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    overflow: 'hidden',
  },
  hint: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 28,
    height: 1,
    backgroundColor: Colors.light.border,
  },
})
);
