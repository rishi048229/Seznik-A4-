import { ReactNode } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { A4_RATIO, Colors, themedStyles } from '@/constants/theme';

type Props = {
  children: ReactNode;
  landscape?: boolean;
  dashed?: boolean;
  mirrored?: boolean;
  style?: ViewStyle;
};

export function A4Sheet({ children, landscape, dashed, mirrored, style }: Props) {
  return (
    <View style={[styles.shadow, style]}>
      <View
        style={[
          styles.paper,
          landscape ? styles.landscape : styles.portrait,
          dashed && styles.dashed,
          mirrored && styles.mirrored,
        ]}>
        {children}
      </View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  shadow: {
    alignSelf: 'center',
    width: '72%',
    maxWidth: 280,
    boxShadow: '0 14px 30px rgba(0, 92, 42, 0.16)',
    elevation: 4,
  },
  paper: {
    backgroundColor: Colors.light.paper,
    borderRadius: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.light.border,
    alignItems: 'stretch',
    justifyContent: 'center',
    padding: 12,
  },
  portrait: {
    aspectRatio: A4_RATIO,
  },
  landscape: {
    aspectRatio: 1.414,
  },
  dashed: {
    borderStyle: 'dashed',
    borderColor: Colors.light.primary,
    backgroundColor: '#FCFFFD',
  },
  mirrored: {
    transform: [{ scaleX: -1 }],
  },
})
);
