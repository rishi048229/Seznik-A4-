/** What each desk prints in the hero: real Canvas templates, drawn by scripts/hero-pages/generate.mjs into public/pages. */
import type { PersonaId } from './content';

export interface HeroPage {
  id: string;
  name: string;
}
export type HeroDesk = Exclude<PersonaId, 'kids'>;

export const HERO_PAGES: Record<HeroDesk, HeroPage[]> = {
  gov: [
    { id: 'bonafide-certificate', name: 'Bonafide certificate' },
    { id: 'tender-notice', name: 'Tender notice' },
    { id: 'gov-circular', name: 'Office circular' },
  ],
  advocate: [
    { id: 'affidavit', name: 'Affidavit' },
    { id: 'legal-notice', name: 'Legal notice' },
    { id: 'vakalatnama-cover', name: 'Vakalatnama' },
  ],
  police: [
    { id: 'police-public-notice', name: 'Public notice' },
    { id: 'lost-article-report', name: 'Lost article report' },
  ],
  student: [
    { id: 'project-report', name: 'Project report' },
    { id: 'resume-pro', name: 'Resume' },
  ],
  shop: [
    { id: 'festive-offer', name: 'Festive offer' },
    { id: 'price-list', name: 'Price list' },
  ],
};

export const pageSrc = (id: string) => `/pages/${id}.webp`;
