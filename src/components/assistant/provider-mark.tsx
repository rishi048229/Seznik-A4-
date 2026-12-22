import { StyleSheet, Text, View } from 'react-native';

import { BrandFonts, Colors, themedStyles } from '@/constants/theme';

/** A neutral lettered mark for each AI provider (no third-party logos). */
const MARKS: Record<string, { letters: string; bg: string }> = {
  anthropic: { letters: 'Cl', bg: '#B5653F' },
  gemini: { letters: 'Ge', bg: '#3A6FD8' },
  openai: { letters: 'Ch', bg: '#2F7D67' },
};

export function ProviderMark({ provider, size = 36 }: { provider: string; size?: number }) {
  const mark = MARKS[provider] ?? { letters: 'AI', bg: Colors.light.primaryInk };
  return (
    <View style={[styles.mark, { width: size, height: size, borderRadius: size / 2, backgroundColor: mark.bg }]}>
      <Text maxFontSizeMultiplier={1} style={[styles.letters, { fontSize: Math.round(size * 0.38) }]}>
        {mark.letters}
      </Text>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    mark: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    letters: {
      color: '#FFFFFF',
      fontFamily: BrandFonts.bold,
    },
  }),
);
