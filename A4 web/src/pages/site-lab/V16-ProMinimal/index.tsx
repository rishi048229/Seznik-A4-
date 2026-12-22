import { useEffect } from 'react';

import type { SitePage, VariantMeta, VariantProps } from '../types';
import { FeaturesPage } from './Features';
import { HomePage } from './Home';
import { Footer, Nav } from './parts';
import { PrintersPage } from './Printers';
import './v16.css';

export const meta: VariantMeta = {
  id: 'v16',
  name: 'Pro Minimal',
  idea: 'A premium hardware-brand site: a huge printer that turns flat and prints as you scroll, a pinned screen that changes per tool, short copy, specs and a framed film.',
};

export default function Variant({ page, onNavigate }: VariantProps) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  const go = (p: SitePage) => onNavigate(p);
  return (
    <div className="sl-v16">
      <Nav page={page} go={go} dark={page !== 'features'} />
      <main>
        {page === 'home' ? <HomePage go={go} /> : null}
        {page === 'features' ? <FeaturesPage go={go} /> : null}
        {page === 'printers' ? <PrintersPage go={go} /> : null}
      </main>
      <Footer go={go} />
    </div>
  );
}
