import { StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { BrandFonts } from '@/constants/theme';

/** The small gold "Plus" tag on a feature a Free account does not have. Tapping its row or card opens /plus. */
export function PlusTag() {
  return (
    <View style={styles.tag}>
      <AppIcon name="lock-closed" size={9} color="#3B2500" />
      <Text style={styles.text}>PLUS</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 3, backgroundColor: '#F4C152', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
  text: { fontFamily: BrandFonts.bold, fontSize: 10, lineHeight: 14, letterSpacing: 0.6, color: '#3B2500' },
});
