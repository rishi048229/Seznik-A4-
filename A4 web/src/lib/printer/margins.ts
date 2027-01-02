/**
 * Reading a print document's @page margins. Shared by the printer renderer (render.ts) and the on-screen A4 preview
 * (components/A4Preview.tsx), so both lay the page out with the same margins the print dialog uses.
 */
export type Margins = { top: number; right: number; bottom: number; left: number };

const UNIT_MM: Record<string, number> = { mm: 1, cm: 10, in: 25.4, px: 25.4 / 96, pt: 25.4 / 72, pc: 25.4 / 6, q: 0.25 };

export function lengthMm(token: string): number | null {
  const match = /^(-?\d*\.?\d+)([a-z]*)$/i.exec(token.trim());
  if (!match) return null;
  const value = parseFloat(match[1]);
  const unit = match[2].toLowerCase();
  if (!unit) return value === 0 ? 0 : null;
  const factor = UNIT_MM[unit];
  return factor === undefined ? null : value * factor;
}

/**
 * The page margins the document asks for, in mm, as the cascade resolves them: every plain
 * `@page` rule in order, later declarations winning. Printables use one `@page { size: A4;
 * margin: 8mm }` (pageCss in src/lib/documents/html.ts). Without one, 10 mm all round (close
 * to Chrome's default).
 */
export function pageMargins(html: string): Margins {
  const margins = { top: 10, right: 10, bottom: 10, left: 10 };
  // What is printed inside a margin (@bottom-center { … }) has margins of its own, which are not the page's.
  const rules = html.replace(/@(?:top|bottom|left|right)-[a-z-]+\s*\{[^}]*\}/gi, '');
  for (const rule of rules.matchAll(/@page\s*\{([^}]*)\}/gi)) {
    for (const declaration of rule[1].split(';')) {
      const colon = declaration.indexOf(':');
      if (colon < 0) continue;
      const property = declaration.slice(0, colon).trim().toLowerCase();
      const value = declaration.slice(colon + 1).replace(/!important/i, '').trim();
      if (property === 'margin') {
        const values = value.split(/\s+/).map(lengthMm);
        if (values.length >= 1 && values.length <= 4 && values.every((v): v is number => v !== null)) {
          const [t, r = t, b = t, l = r] = values;
          Object.assign(margins, { top: t, right: r, bottom: b, left: l });
        }
      } else if (/^margin-(top|right|bottom|left)$/.test(property)) {
        const length = lengthMm(value);
        if (length !== null) margins[property.slice(7) as keyof Margins] = length;
      }
    }
  }
  for (const side of ['top', 'right', 'bottom', 'left'] as const) margins[side] = Math.max(0, Math.min(margins[side], 80));
  return margins;
}
