/**
 * Login design lab: shared contract. Every variant is a default-exported React component that takes
 * `LoginVariantProps`. Variants are pure mock-ups: they never call the network. The real sign-in
 * wiring is added to the chosen design later.
 */

/** The screens a login design must cover. */
export type LoginScreen = 'signin' | 'signup' | 'code' | 'forgot' | 'phone';

export type LoginVariantProps = {
  /** Dark or light theme (variants must look great in both). */
  dark: boolean;
  /** When true, play no motion (still show the final state). Comes from prefers-reduced-motion. */
  reducedMotion: boolean;
  /** Which screen to show; the gallery can drive it, a variant may also change it from its own links. */
  screen: LoginScreen;
  onScreenChange?: (screen: LoginScreen) => void;
  /** Mock submit. Resolves after ~1.2 s. Variants play their loading + success animation around it. */
  onSubmit?: () => Promise<void>;
};

export type LoginVariantMeta = {
  id: string;
  name: string;
  idea: string;
  /** What the phone version would use (Reanimated, Skia, SVG). */
  phonePlan: string;
};

export const LOGIN_VARIANTS: LoginVariantMeta[] = [
  { id: 'v1', name: 'Sheet Feed', idea: 'A printer prints the sign-in sheet out of its slot; fields ink in line by line; success slides the page out.', phonePlan: 'Reanimated translate + clip masks, Skia for ink-in text reveal' },
  { id: 'v2', name: 'Paper Stack', idea: 'A drifting stack of real A4 documents (bill, resume, certificate, labels) in parallax; the front sheet is the form.', phonePlan: 'Reanimated shared values + gyroscope-style tilt, SVG documents' },
  { id: 'v3', name: 'Blueprint', idea: 'The form sits inside an A4 outline with mm rulers, crop marks and dimension lines that draw themselves on.', phonePlan: 'react-native-svg stroke-dash draw-on with Reanimated' },
  { id: 'v4', name: 'Thermal Dots', idea: 'A dot-matrix halftone field "thermally prints" the Seznik mark and the form, green on black.', phonePlan: 'Skia canvas dot grid with a shared-value print head' },
  { id: 'v5', name: 'Stamp & Fold', idea: 'A calm desk with a sheet; a rubber stamp lands on success and the sheet folds into a paper plane.', phonePlan: 'Reanimated 3D rotate/fold transforms, SVG stamp' },
  { id: 'v6', name: 'Desk Stack (V2 + V5)', idea: 'The warm desk with lamp, props and a paper plane, plus the drifting stack of A4 documents; SIGNED IN stamp, fold into a plane that flies through the fanned-out stack.', phonePlan: 'Reanimated stack + lamp gradient, SVG stamp and plane; Skia for lamp/shadow' },
  { id: 'v7', name: 'Stamped Stack (V2 + V5)', idea: 'The bold floating stack of documents as the stage, with the stamp, pen underline and paper-plane finish on the form sheet; no desk props.', phonePlan: 'Reanimated parallax stack, SVG seal/stamps/plane; Skia noise for ink' },
];
