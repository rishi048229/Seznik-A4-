/** Signatures are stored in this box; the pad scales touches into it. */
export const SIGNATURE_BOX = { width: 300, height: 120 } as const;

/** The signature as inline SVG for print HTML. */
export function signatureSvg(strokes: string[], widthMm: number) {
  const paths = strokes
    .map((d) => `<path d="${d}" stroke="#000" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)
    .join('');
  const heightMm = (widthMm * SIGNATURE_BOX.height) / SIGNATURE_BOX.width;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIGNATURE_BOX.width} ${SIGNATURE_BOX.height}" style="width:${widthMm}mm;height:${heightMm}mm">${paths}</svg>`;
}
