import { Spacing } from '@/constants/theme';

/** The one side margin of every page: titles, cards, bars and buttons all start and end on it. */
export const PAGE_MARGIN = Spacing.four;

/**
 * A sideways-scrolling row (chips, thumbnails) that starts on the page margin and runs off the edge of the
 * screen, instead of being cut at the margin. `bleed.row` goes on the ScrollView's style, `bleed.content` in
 * its contentContainerStyle.
 */
export const bleed = {
  row: { marginHorizontal: -PAGE_MARGIN, flexGrow: 0 },
  content: { paddingHorizontal: PAGE_MARGIN },
} as const;

/** The same inside a card with 16 dp padding (forms, tattoo tools). */
export const cardBleed = {
  row: { marginHorizontal: -Spacing.three, flexGrow: 0 },
  content: { paddingHorizontal: Spacing.three },
} as const;
