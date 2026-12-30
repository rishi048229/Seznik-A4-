import type { TextStyle } from 'react-native';

import type { SectionId } from '@/lib/sections';

/** Loaded with the app's own fonts in app/_layout.tsx. Licence: assets/fonts/OFL.txt. */
export const SectionFontFiles = {
  'PlaywriteIN-Regular': require('@/assets/fonts/PlaywriteIN-Regular.ttf'),
  'Baloo2-SemiBold': require('@/assets/fonts/Baloo2-SemiBold.ttf'),
  'Outfit-Bold': require('@/assets/fonts/Outfit-Bold.ttf'),
  'SourceSerif4-Bold': require('@/assets/fonts/SourceSerif4-Bold.ttf'),
  'BarlowCondensed-SemiBold': require('@/assets/fonts/BarlowCondensed-SemiBold.ttf'),
  'GrenzeGotisch-Bold': require('@/assets/fonts/GrenzeGotisch-Bold.ttf'),
};

/** The page title of each section. Sizes differ so that all of them look equally large. */
export const SectionTitle: Record<SectionId, TextStyle> = {
  kids: { fontFamily: 'PlaywriteIN-Regular', fontSize: 23, lineHeight: 38, letterSpacing: 0 },
  study: { fontFamily: 'Outfit-Bold', fontSize: 26, lineHeight: 32, letterSpacing: -0.3 },
  legal: { fontFamily: 'SourceSerif4-Bold', fontSize: 26, lineHeight: 32, letterSpacing: -0.2 },
  shop: { fontFamily: 'BarlowCondensed-SemiBold', fontSize: 30, lineHeight: 33, letterSpacing: 0.2, textTransform: 'uppercase' },
  tattoo: { fontFamily: 'GrenzeGotisch-Bold', fontSize: 32, lineHeight: 35, letterSpacing: 0 },
};

/** Names of the kids tools: round and easy to read, unlike joined writing at this size. */
export const KidsName: TextStyle = { fontFamily: 'Baloo2-SemiBold', fontSize: 15, lineHeight: 19 };
