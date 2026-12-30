/**
 * Home page (/). The hero loads with the page; every section below it is split into lazy chunks so the
 * first paint stays fast. Sections and their scenes live in ./home.
 */
import { Suspense } from 'react';

import { page } from '~/lazy';

import { ChapterBar } from './home/ChapterBar';
import { Hero } from './home/Hero';
import './home/home.css';
import './home/screens.css';
import './home/chapters.css';
import './home/motion.css';

const RealApp = page(() => import('./home/Real'), 'RealApp');
const Workbench = page(() => import('./home/FeaturesA'), 'Workbench');
const PaperTree = page(() => import('./home/PaperTree'), 'PaperTree');
const BigWords = page(() => import('./home/Branches'), 'BigWords');
const WorkPanels = page(() => import('./home/Work'), 'WorkPanels');
const NoInk = page(() => import('./home/Pillars'), 'NoInk');
const Anywhere = page(() => import('./home/Pillars'), 'Anywhere');

const ConvertSection = page(() => import('./home/Showcase'), 'ConvertSection');
const TemplateWall = page(() => import('./home/Showcase'), 'TemplateWall');
const SafePhone = page(() => import('./home/Showcase'), 'SafePhone');
const PrinterRows = page(() => import('./home/Showcase'), 'PrinterRows');
const PlansSection = page(() => import('./home/Closing'), 'PlansSection');
const FaqSection = page(() => import('./home/Closing'), 'FaqSection');
const FinalCta = page(() => import('./home/Closing'), 'FinalCta');

const Wait = ({ h }: { h: string }) => <div className="hm-wait" style={{ minHeight: h }} aria-hidden />;

export function Landing() {
  return (
    <div className="hm">
      <Hero />
      <ChapterBar />
      <Suspense fallback={<Wait h="240vh" />}>
        <RealApp />
        <Workbench />
        <ConvertSection />
        <PaperTree />
        <WorkPanels />
      </Suspense>
      <Suspense fallback={<Wait h="300vh" />}>
        <TemplateWall />
        <BigWords />
        <Anywhere />
        <SafePhone />
      </Suspense>
      <Suspense fallback={<Wait h="300vh" />}>
        <NoInk />
        <PrinterRows />
        <PlansSection />
        <FaqSection />
        <FinalCta />
      </Suspense>
    </div>
  );
}
