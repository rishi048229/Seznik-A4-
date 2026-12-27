/**
 * Home page (/). The hero loads with the page; every section below it is split into lazy chunks so the
 * first paint stays fast. Sections and their scenes live in ./home.
 */
import { Suspense } from 'react';

import { page } from '~/lazy';

import { Hero } from './home/Hero';
import './home/home.css';
import './home/screens.css';

const NoInk = page(() => import('./home/Pillars'), 'NoInk');
const Mcp = page(() => import('./home/Pillars'), 'Mcp');
const Anywhere = page(() => import('./home/Pillars'), 'Anywhere');
const CloudSync = page(() => import('./home/Pillars'), 'CloudSync');

const CanvasFeature = page(() => import('./home/FeaturesA'), 'CanvasFeature');
const PdfFeature = page(() => import('./home/FeaturesA'), 'PdfFeature');
const ConvertersFeature = page(() => import('./home/FeaturesA'), 'ConvertersFeature');
const OcrFeature = page(() => import('./home/FeaturesA'), 'OcrFeature');

const TemplatesFeature = page(() => import('./home/FeaturesB'), 'TemplatesFeature');
const StudyKidsFeature = page(() => import('./home/FeaturesB'), 'StudyKidsFeature');
const LegalFeature = page(() => import('./home/FeaturesB'), 'LegalFeature');
const TattooFeature = page(() => import('./home/FeaturesB'), 'TattooFeature');

const PrintersSection = page(() => import('./home/Closing'), 'PrintersSection');
const PlansSection = page(() => import('./home/Closing'), 'PlansSection');
const FaqSection = page(() => import('./home/Closing'), 'FaqSection');
const FinalCta = page(() => import('./home/Closing'), 'FinalCta');

const Wait = ({ h }: { h: string }) => <div className="hm-wait" style={{ minHeight: h }} aria-hidden />;

export function Landing() {
  return (
    <div className="hm">
      <Hero />
      <Suspense fallback={<Wait h="300vh" />}>
        <NoInk />
        <Mcp />
        <Anywhere />
        <CloudSync />
      </Suspense>
      <Suspense fallback={<Wait h="400vh" />}>
        <CanvasFeature />
        <PdfFeature />
        <ConvertersFeature />
        <OcrFeature />
      </Suspense>
      <Suspense fallback={<Wait h="500vh" />}>
        <TemplatesFeature />
        <StudyKidsFeature />
        <LegalFeature />
        <TattooFeature />
      </Suspense>
      <Suspense fallback={<Wait h="200vh" />}>
        <PrintersSection />
        <PlansSection />
        <FaqSection />
        <FinalCta />
      </Suspense>
    </div>
  );
}
