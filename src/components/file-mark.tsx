import { StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { BrandFonts, Colors, themedStyles } from '@/constants/theme';
import { fileBadge, fileIcon } from '@/lib/printables/kind';
import type { PrintKind } from '@/lib/printer/types';

type Props = {
  kind: PrintKind;
  mimeType?: string;
  title?: string;
  size?: number;
  selected?: boolean;
};

export function FileMark({ kind, mimeType, title, size = 18, selected }: Props) {
  const badge = fileBadge(kind, mimeType, title);
  return (
    <View style={styles.wrap}>
      <AppIcon name={fileIcon(kind, mimeType, title)} size={size} selected={selected} />
      {badge ? (
        <View style={[styles.badge, badge === 'IMG' && styles.img, badge === 'DOC' && styles.doc]}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  wrap: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    bottom: 0,
    backgroundColor: Colors.light.primaryInk,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  img: {
    backgroundColor: Colors.light.primaryDark,
  },
  doc: {
    backgroundColor: Colors.light.text,
  },
  badgeText: {
    color: Colors.light.white,
    fontSize: 8,
    lineHeight: 10,
    fontFamily: BrandFonts.bold,
    letterSpacing: 0.4,
  },
})
);
