import { useEffect } from 'react';

import type { SitePage, VariantMeta, VariantProps } from '../types';
import { FeaturesPage } from './Features';
import { HomePage } from './Home';
import { Footer, Nav } from './parts';
import { PrintersPage } from './Printers';
import './v14.css';

export const meta: VariantMeta = {
  id: 'v14',
  name: 'Any File → Paper',
  idea: 'Converter- and PDF-editor-first: drag a Word, Markdown, photo or scanned file onto an A4 page and watch it convert, get signed and stamped, and print.',
};

export default function Variant({ page, onNavigate }: VariantProps) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  const go = (p: SitePage) => onNavigate(p);
  return (
    <div className="sl-v14">
      <Nav page={page} go={go} />
      <main>
        {page === 'home' ? <HomePage go={go} /> : null}
        {page === 'features' ? <FeaturesPage go={go} /> : null}
        {page === 'printers' ? <PrintersPage go={go} /> : null}
      </main>
      <Footer go={go} />
    </div>
  );
}
