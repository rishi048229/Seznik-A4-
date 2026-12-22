/**
 * Heat presets for thermal tattoo stencil paper (the purple carbon "thermal transfer" sheets).
 *
 * What the printers really take (vendor SDK, PrinterConstantPool): a density level 0–15 per job
 * (A4 Lite/A80: 0–4 light, 5–9 normal, 10–15 dark) and a paper type, where 3 = tattoo paper.
 * There is NO print-speed control on the A4 printers: the SDK's speed command does nothing on the A80,
 * and the website's ESC/POS path has none either (speed exists only for TSPL label printers). Slower,
 * hotter printing is what darker density gives you, so the presets only set density.
 */

export type StencilPaperPresetId = 'fine' | 'standard' | 'bold';

export type StencilPaperPreset = {
  id: StencilPaperPresetId;
  label: string;
  hint: string;
  /** SDK density 0–15. */
  density: number;
  /** Line thickness the stencil maker suggests with it, 1–5. */
  thickness: number;
};

export const STENCIL_PAPER_PRESETS: StencilPaperPreset[] = [
  { id: 'fine', label: 'Fine line', hint: 'Minimal, script, single-needle work. Least bleed.', density: 9, thickness: 1 },
  { id: 'standard', label: 'Standard', hint: 'Most stencils. Crisp purple lines that last the session.', density: 12, thickness: 2 },
  { id: 'bold', label: 'Bold / dark', hint: 'Blackwork, big pieces, a cold room or older paper.', density: 15, thickness: 3 },
];

export const DEFAULT_STENCIL_PRESET: StencilPaperPresetId = 'standard';

export function stencilPreset(id: string | undefined | null) {
  return STENCIL_PAPER_PRESETS.find((item) => item.id === id) ?? STENCIL_PAPER_PRESETS[1];
}

/** Steps for loading stencil paper, shown in the app and on the website. */
export const STENCIL_PAPER_STEPS = [
  'Use thermal stencil paper (4 layers: white top sheet, tissue, purple carbon, yellow backing). Take out the tissue.',
  'Feed the white sheet into the printer with the purple carbon layer under it, so the head heats the white top sheet. Plain receipt paper will not transfer.',
  'Print a test strip first on a new pack of paper: it shows the right heat and whether Mirror suits your paper.',
  'Clean and shave the skin, apply stencil solution, press the purple side down, smooth it and peel off slowly. Let it dry 10–15 minutes before tattooing.',
];

export const MIRROR_EXPLAINER =
  'Mirror is ON for transfers, so lettering reads the right way once the stencil is pressed onto skin. Papers differ: transfer the test strip once, and if "SEZNIK →" reads backwards on the skin, turn Mirror off. The app remembers your choice.';
