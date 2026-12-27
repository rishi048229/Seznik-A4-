import { StyleSheet, Text, type TextProps } from 'react-native';

import { BrandFonts, Fonts, ThemeColor, themedStyles, Colors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?:
    | 'default'
    | 'display'
    | 'title'
    | 'heading'
    | 'subheading'
    | 'small'
    | 'smallBold'
    | 'caption'
    | 'label'
    | 'subtitle'
    | 'link'
    | 'linkPrimary'
    | 'code';
  themeColor?: ThemeColor;
};

/** Hindi and Marathi text: its marks above and below the line are cut off by our tight line heights. */
function hasDevanagari(children: TextProps['children']): boolean {
  if (typeof children === 'string') return /[\u0900-\u097f]/.test(children);
  return Array.isArray(children) && children.some((child) => typeof child === 'string' && /[\u0900-\u097f]/.test(child));
}

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return (
    <Text
      style={[
        { color: theme[themeColor ?? 'text'] },
        styles[type],
        style,
        hasDevanagari(rest.children) && styles.devanagari,
      ]}
      // Large system fonts stay readable but cannot grow past what the fixed line heights hold.
      maxFontSizeMultiplier={1.3}
      {...rest}
    />
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  default: {
    fontFamily: BrandFonts.medium,
    fontSize: 16,
    lineHeight: 23,
  },
  display: {
    fontFamily: BrandFonts.black,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.8,
  },
  title: {
    fontFamily: BrandFonts.bold,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -0.8,
  },
  heading: {
    fontFamily: BrandFonts.bold,
    fontSize: 26,
    lineHeight: 31,
    letterSpacing: -0.5,
  },
  subheading: {
    fontFamily: BrandFonts.semibold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: BrandFonts.semibold,
    fontSize: 30,
    lineHeight: 38,
  },
  small: {
    fontFamily: BrandFonts.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  smallBold: {
    fontFamily: BrandFonts.semibold,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: BrandFonts.medium,
    fontSize: 12,
    lineHeight: 16,
  },
  label: {
    fontFamily: BrandFonts.semibold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  link: {
    fontFamily: BrandFonts.medium,
    lineHeight: 30,
    fontSize: 14,
  },
  linkPrimary: {
    fontFamily: BrandFonts.semibold,
    lineHeight: 30,
    fontSize: 14,
    color: Colors.light.primaryInk,
  },
  // No fixed height: the system font's own line height fits the marks.
  devanagari: {
    lineHeight: undefined,
  },
  code: {
    fontFamily: Fonts.mono,
    fontSize: 12,
  },
})
);
