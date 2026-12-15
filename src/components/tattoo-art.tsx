import { Image } from 'expo-image';
import type { StyleProp, ImageStyle } from 'react-native';

import type { TattooDesign } from '@/constants/tattoos/types';

export function tattooSource(design: TattooDesign) {
  return typeof design.image === 'number' ? design.image : { uri: design.image };
}

/** The design as line art on white. `mirrored` shows it the way it lands on skin from transfer paper. */
export function TattooArt({
  design,
  size = 120,
  mirrored,
  style,
}: {
  design: TattooDesign;
  size?: number;
  mirrored?: boolean;
  style?: StyleProp<ImageStyle>;
}) {
  return (
    <Image
      source={tattooSource(design)}
      style={[{ width: size, height: size }, mirrored && { transform: [{ scaleX: -1 }] }, style]}
      contentFit="contain"
      transition={120}
      recyclingKey={design.id}
      accessibilityIgnoresInvertColors
    />
  );
}
