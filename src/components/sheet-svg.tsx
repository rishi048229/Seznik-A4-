import { useMemo } from 'react';
import { parse, SvgAst } from 'react-native-svg';

type Node = { children?: unknown };

const ENTITIES: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&amp;': '&' };

/** react-native-svg shows "&amp;" and "&lt;" as they are written, so typed text like "Ram & Sita" looked broken. */
function readable(node: Node) {
  if (!Array.isArray(node.children)) return;
  node.children = node.children.map((child: unknown) => {
    if (typeof child === 'string') return child.replace(/&(?:lt|gt|quot|#39|apos|amp);/g, (code) => ENTITIES[code]);
    if (child && typeof child === 'object') readable(child as Node);
    return child;
  });
}

function sheetAst(xml: string) {
  try {
    return parse(xml, (root) => {
      readable(root as Node);
      return root;
    });
  } catch {
    return null;
  }
}

/** The small on-screen copy of a printed sheet. The paper itself is made from the same SVG elsewhere. */
export function SheetSvg({ xml }: { xml: string }) {
  const ast = useMemo(() => sheetAst(xml), [xml]);
  return <SvgAst ast={ast} override={{ width: '100%', height: '100%' }} />;
}
