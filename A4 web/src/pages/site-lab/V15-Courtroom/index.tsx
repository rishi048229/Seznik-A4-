import { useEffect } from 'react';

import type { SitePage, VariantMeta, VariantProps } from '../types';
import { FeaturesPage } from './Features';
import { HomePage } from './Home';
import { Footer, Nav } from './parts';
import { PrintersPage } from './Printers';
import './v15.css';

export const meta: VariantMeta = {
  id: 'v15',
  name: 'Classroom to Courtroom',
  idea: 'Editorial and warm: persona chapters you swipe across, Kids to Police, each with its own colour, app screen and printed page. A short film to watch and a wall of who uses Seznik.',
};

export default function Variant({ page, onNavigate }: VariantProps) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  const go = (p: SitePage) => onNavigate(p);
  return (
    <div className="sl-v15">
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
