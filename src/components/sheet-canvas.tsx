import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { A4Sheet } from '@/components/a4-sheet';
import { themedStyles } from '@/constants/theme';

/** A4 is 210 mm wide; layouts are drawn in mm from the 8 mm print margin. */
export const SHEET_MARGIN_MM = 8;

/**
 * An A4 preview you draw on in millimetres: children get the pixels per mm once the
 * sheet has been measured, so on-screen layouts match the printed ones.
 */
export function SheetCanvas({ children }: { children: (pxPerMm: number) => ReactNode }) {
  const [width, setWidth] = useState(0);
  return (
    <A4Sheet>
      <View style={styles.fill} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 ? children(width / 210) : null}
      </View>
    </A4Sheet>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  // Cancels A4Sheet's inner padding so the canvas is the whole page.
  fill: {
    flex: 1,
    margin: -12,
    overflow: 'hidden',
  },
})
);
