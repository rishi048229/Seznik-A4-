/**
 * "Powered by Seznik A4" at the bottom of a page: only on pages made here, and only for Starter accounts.
 *
 * A page maker says "made here" with madeHere() (lib/documents/html.ts). People's own files, court papers, ID photos,
 * stickers, cards to cut and tattoo stencils never say it, so they never carry the mark. Professional pages never do.
 *
 * The mark sits inside the 8 mm page margin, so it does not touch what is on the page, and above the last 4 mm of the
 * sheet, which the printers cannot reach. On a landscape page printed sideways it runs along the page's own bottom edge.
 */
import { A4_PATHS, A4_X, PILL, WORDMARK_PATHS } from '@/lib/brand-paths';

/** "Powered by" in Switzer Medium, as shapes: 1000 units to the font size, baseline at 0. */
const WORDS = 'M73 0V-680H315Q434 -680 503 -622Q572 -563 572 -461Q572 -358 503 -300Q434 -241 317 -241H185V0ZM314 -590H185V-331H311Q381 -331 419 -366Q457 -400 457 -460Q457 -520 419 -555Q381 -590 314 -590ZM649 -266Q649 -400 716 -474Q782 -547 898 -547Q1014 -547 1080 -472Q1147 -397 1147 -266Q1147 -133 1080 -60Q1014 13 898 13Q782 13 716 -62Q649 -136 649 -266ZM898 -77Q966 -77 1002 -126Q1038 -174 1038 -266Q1038 -358 1002 -408Q965 -457 898 -457Q830 -457 794 -408Q758 -359 758 -266Q758 -175 794 -126Q831 -77 898 -77ZM1717 0 1611 -379 1600 -439 1588 -379 1482 0H1350L1196 -533H1311L1409 -137L1422 -77L1436 -137L1548 -533H1661L1774 -137L1786 -80L1798 -137L1896 -533H2006L1851 0ZM2554 -174Q2533 -83 2468 -35Q2403 13 2308 13Q2190 13 2122 -62Q2055 -136 2055 -266Q2055 -400 2122 -474Q2188 -547 2303 -547Q2418 -547 2484 -474Q2550 -400 2550 -272V-246H2164Q2169 -164 2206 -120Q2243 -76 2308 -76Q2415 -76 2442 -174ZM2303 -458Q2187 -458 2167 -319H2439Q2429 -387 2394 -422Q2360 -458 2303 -458ZM2657 0V-533H2764V-454Q2815 -547 2916 -547Q2951 -547 2967 -533V-439Q2945 -446 2910 -446Q2836 -446 2800 -405Q2764 -364 2764 -291V0ZM3513 -174Q3492 -83 3427 -35Q3362 13 3267 13Q3149 13 3082 -62Q3014 -136 3014 -266Q3014 -400 3080 -474Q3147 -547 3262 -547Q3377 -547 3443 -474Q3509 -400 3509 -272V-246H3123Q3128 -164 3165 -120Q3202 -76 3267 -76Q3374 -76 3401 -174ZM3262 -458Q3146 -458 3126 -319H3398Q3388 -387 3354 -422Q3319 -458 3262 -458ZM3816 13Q3710 13 3650 -61Q3590 -135 3590 -266Q3590 -400 3650 -474Q3711 -547 3816 -547Q3910 -547 3961 -473V-720H4068V0H3961V-65Q3908 13 3816 13ZM3830 -77Q3894 -77 3928 -126Q3961 -174 3961 -266Q3961 -357 3926 -407Q3892 -457 3830 -457Q3766 -457 3732 -408Q3699 -358 3699 -266Q3699 -175 3734 -126Q3768 -77 3830 -77ZM4500 0H4393V-720H4500V-471Q4553 -547 4645 -547Q4750 -547 4810 -472Q4870 -398 4870 -268Q4870 -134 4810 -60Q4750 13 4645 13Q4552 13 4500 -60ZM4631 -457Q4567 -457 4534 -408Q4500 -360 4500 -268Q4500 -176 4534 -126Q4568 -77 4631 -77Q4694 -77 4728 -126Q4761 -175 4761 -268Q4761 -359 4727 -408Q4693 -457 4631 -457ZM5012 233Q4983 233 4953 223V141H4982Q5030 141 5054 120Q5079 98 5112 18L5128 -19L4914 -533H5029L5161 -201L5184 -128L5207 -201L5335 -533H5444L5202 62Q5161 162 5122 198Q5083 233 5012 233Z';
const WORDS_WIDTH = 5449;
const CAP_HEIGHT = 738.0;

/* All in mm. */
const PILL_HIGH = 3.8;
const TEXT = 2.6;
const GAP = 1.3;
const PAD_X = 2;
const PAD_Y = 0.15;
const pillScale = PILL_HIGH / PILL.height;
const textWide = (WORDS_WIDTH / 1000) * TEXT;

export const MARK_MM = {
  width: PAD_X * 2 + textWide + GAP + PILL.width * pillScale,
  height: PILL_HIGH + PAD_Y * 2,
  /** From the sheet's edge to the mark. */
  edge: 3.95,
} as const;

export type MarkShape = { d: string; /** Where the shape's 0,0 lies in the mark, mm from its top-left corner. */ x: number; y: number; scale: number; white: boolean };

const round = PILL.height / 2;
const pillX = PAD_X + textWide + GAP;

/** The mark from back to front. */
export const MARK_SHAPES: readonly MarkShape[] = [
  { d: `M0 0H${MARK_MM.width}V${MARK_MM.height}H0Z`, x: 0, y: 0, scale: 1, white: true },
  { d: WORDS, x: PAD_X, y: PAD_Y + PILL_HIGH / 2 + ((CAP_HEIGHT / 1000) * TEXT) / 2, scale: TEXT / 1000, white: false },
  { d: `M${round} 0H${PILL.width - round}A${round} ${round} 0 0 1 ${PILL.width - round} ${PILL.height}H${round}A${round} ${round} 0 0 1 ${round} 0Z`, x: pillX, y: PAD_Y, scale: pillScale, white: false },
  ...WORDMARK_PATHS.map((d) => ({ d, x: pillX + PILL.x * pillScale, y: PAD_Y + PILL.y * pillScale, scale: pillScale, white: true })),
  ...A4_PATHS.map((d) => ({ d, x: pillX + (PILL.x + A4_X) * pillScale, y: PAD_Y + PILL.y * pillScale, scale: pillScale, white: true })),
];

/** The mark as a picture; `sideways` turns it a quarter clockwise. */
export function markSvg(sideways = false) {
  const { width: w, height: h } = MARK_MM;
  const shapes = MARK_SHAPES.map((s) => `<path fill="${s.white ? '#fff' : '#000'}" fill-rule="evenodd" transform="translate(${s.x} ${s.y}) scale(${s.scale})" d="${s.d}"/>`).join('');
  const [sw, sh] = sideways ? [h, w] : [w, h];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sw}mm" height="${sh}mm" viewBox="0 0 ${sw} ${sh}">${sideways ? `<g transform="translate(${h} 0) rotate(90)">${shapes}</g>` : shapes}</svg>`;
}
