import { FontSlant, FontWeight, Skia, TextAlign, useFonts, type SkParagraph, type SkTypefaceFontProvider } from '@shopify/react-native-skia';

import { fontDef, PT_MM } from '@/lib/canvas/fonts';
import type { TextEl } from '@/lib/canvas/types';

/** The editor draws text at 4 px per mm and scales the layer down, so glyph metrics stay crisp. */
export const U = 4;

/** Switzer ships with the app. Everything else (and Hindi) is the phone's own fonts. */
export function useCanvasFonts() {
  return useFonts({
    Switzer: [
      require('../../../assets/fonts/Switzer-Regular.ttf'),
      require('../../../assets/fonts/Switzer-Medium.ttf'),
      require('../../../assets/fonts/Switzer-Semibold.ttf'),
      require('../../../assets/fonts/Switzer-Bold.ttf'),
      require('../../../assets/fonts/Switzer-Black.ttf'),
    ],
  });
}

const ALIGN = { left: TextAlign.Left, center: TextAlign.Center, right: TextAlign.Right } as const;

/** A laid-out paragraph for a text element, in U px per mm. */
export function buildParagraph(
  el: Pick<TextEl, 'text' | 'font' | 'size' | 'bold' | 'italic' | 'color' | 'align' | 'lineHeight' | 'letterSpacing' | 'w'>,
  provider: SkTypefaceFontProvider | null,
  color?: string
): SkParagraph {
  const font = fontDef(el.font);
  const px = el.size * PT_MM * U;
  const builder = Skia.ParagraphBuilder.Make({ textAlign: ALIGN[el.align] }, provider ?? undefined);
  builder.pushStyle({
    color: Skia.Color(color ?? el.color),
    fontFamilies: font.skia,
    fontSize: px,
    fontStyle: { weight: el.bold ? FontWeight.Bold : FontWeight.Normal, slant: el.italic ? FontSlant.Italic : FontSlant.Upright },
    heightMultiplier: el.lineHeight,
    halfLeading: true,
    letterSpacing: el.letterSpacing * px,
  });
  builder.addText(el.text.length > 0 ? el.text : ' ');
  builder.pop();
  const paragraph = builder.build();
  paragraph.layout(Math.max(1, el.w * U));
  return paragraph;
}

/** Height in mm the text needs at its current width. */
export function measureTextHeightMm(el: Parameters<typeof buildParagraph>[0], provider: SkTypefaceFontProvider | null) {
  try {
    return buildParagraph(el, provider).getHeight() / U;
  } catch {
    return 0;
  }
}
