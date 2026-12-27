import { Image, StyleSheet, View, type ViewStyle } from 'react-native';

import { byScheme, currentScheme, themedStyles } from '@/constants/theme';
import { PHOTO_ASPECT, printerPhoto, type PrinterFamily } from '@/lib/printer/models';

/**
 * A printer product photo on a small "stage", so both printers stay visible in both themes: the white A4 HD gets
 * a tinted stage and a contact shadow in the light theme; the dark A4 Lite gets a soft light backdrop in the dark one.
 * Renders nothing for a family without a photo.
 *
 * Pass `height` to get a box of a fixed size: the photo is fitted inside and centred, so the wide A4 Lite and the
 * taller A4 HD line up in lists and side by side.
 */
export function PrinterPhoto({
  family,
  width,
  height: boxHeight,
  style,
  label,
}: {
  family: PrinterFamily | null;
  width: number;
  height?: number;
  style?: ViewStyle;
  label?: string;
}) {
  const source = printerPhoto(family);
  if (!source || (family !== 'a4-lite' && family !== 'a4-hd')) return null;
  const aspect = PHOTO_ASPECT[family];
  let imageWidth = width * 0.84;
  let imageHeight = imageWidth / aspect;
  if (boxHeight && imageHeight > boxHeight * 0.72) {
    imageHeight = boxHeight * 0.72;
    imageWidth = imageHeight * aspect;
  }
  const height = boxHeight ? Math.round(boxHeight) : Math.round(imageHeight + width * 0.16);
  const dark = currentScheme() === 'dark';
  const stage = family === 'a4-hd' ? (dark ? styles.stageHdDark : styles.stageHdLight) : dark ? styles.stageLiteDark : styles.stageLiteLight;
  return (
    <View style={[styles.stage, stage, { width, height, borderRadius: Math.min(18, width * 0.12) }, style]} accessibilityRole="image" accessibilityLabel={label}>
      <View style={[styles.shadow, { width: imageWidth * 0.9, height: Math.max(4, imageHeight * 0.16), bottom: (height - imageHeight) / 2 - imageHeight * 0.05 }]} />
      <Image source={source} style={{ width: imageWidth, height: imageHeight }} resizeMode="contain" accessibilityIgnoresInvertColors />
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    stage: {
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    // White printer on a light card: a soft green-grey stage gives it an edge.
    stageHdLight: {
      backgroundColor: '#DCE7E1',
    },
    stageHdDark: {
      backgroundColor: 'rgba(255, 255, 255, 0.06)',
    },
    stageLiteLight: {
      backgroundColor: '#EEF3F0',
    },
    // Dark printer on a dark card: a subtle light backdrop.
    stageLiteDark: {
      backgroundColor: 'rgba(255, 255, 255, 0.12)',
    },
    shadow: {
      position: 'absolute',
      borderRadius: 999,
      backgroundColor: byScheme('rgba(20, 40, 30, 0.22)', 'rgba(0, 0, 0, 0.45)'),
      transform: [{ scaleY: 0.6 }],
      boxShadow: byScheme('0 0 10px rgba(20, 40, 30, 0.25)', '0 0 10px rgba(0, 0, 0, 0.5)'),
    },
  }),
);
