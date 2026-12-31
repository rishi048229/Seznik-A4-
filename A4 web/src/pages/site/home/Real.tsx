/**
 * Sections with the real thing in them: pictures of the phone app's own screens (public/screens), the real printers,
 * and how the app treats people's papers. Each one plays by itself (steps.ts).
 */
import { Check, Cloud, Lock, Printer, ShieldCheck, Smartphone, WifiOff, type LucideIcon } from '~/components/icons/glyph';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

import { Reveal } from '~/components/motion';

import { RealPhone, type AppShot } from './Devices';
import type { DocKind } from './docs';
import { useOnScreen } from './engine';
import { Head } from './kit';
import { PrinterFeed } from './screens';
import { useAutoSteps } from './steps';
import './real.css';

function StepList({ steps, step, pick, playing, seconds }: { steps: { title: string; text: string; icon?: LucideIcon }[]; step: number; pick: (i: number) => void; playing: boolean; seconds: number }) {
  return (
    <ol className="st">
      {steps.map((s, i) => (
        <li key={s.title}>
          <button type="button" className={`st-item ${i === step ? 'on' : ''}`} aria-current={i === step ? 'step' : undefined} onClick={() => pick(i)}>
            <span className="st-no">{s.icon ? <s.icon size={18} aria-hidden /> : i + 1}</span>
            <span className="st-text">
              <b>{s.title}</b>
              <span className="st-more">
                <span>{s.text}</span>
              </span>
            </span>
            {i === step && playing ? <span key={step} className="st-time" style={{ animationDuration: `${seconds}s` }} aria-hidden /> : null}
          </button>
        </li>
      ))}
    </ol>
  );
}

/* ================================================================ 1. The real app */

const TOUR: { id: AppShot; alt: string; title: string; text: string; doc: DocKind }[] = [
  { id: 'home', alt: 'Home screen of the app with the printer connected', title: 'Open the app, the printer is ready', text: 'It finds your A4 Lite or A4 HD by itself and shows the battery.', doc: 'notice' },
  { id: 'pdf', alt: 'PDF and Convert screen with editing tools', title: 'Fix a PDF or turn Word into one', text: 'Change words, sign, merge, number the pages. All on the phone.', doc: 'affidavit' },
  { id: 'agreements', alt: 'Agreements and letters screen', title: 'Pick a ready-made paper', text: 'Rent agreement, affidavit, NOC, leave letter. Fill the blanks.', doc: 'resume' },
  { id: 'kids', alt: 'Kids corner screen', title: 'Or a worksheet for the kids', text: 'Tracing, mazes and colouring pages with their name on top.', doc: 'worksheet' },
  { id: 'preview', alt: 'Print preview screen', title: 'Check it, then print', text: 'The preview is the page. One tap and it comes out, without ink.', doc: 'worksheet' },
];
const TOUR_SECONDS = 4.6;

export function RealApp() {
  const { ref, step, pick, playing } = useAutoSteps(TOUR.length, TOUR_SECONDS);
  const now = TOUR[step];
  return (
    <section className="band hm-sec ra" id="the-app">
      <div className="container">
        <Head
          align="center"
          eyebrow="The real app"
          title={
            <>
              From phone to paper <em>in one minute.</em>
            </>
          }
          lead="These are the app’s own screens. Watch, or tap a step to stop on it."
        />
        <div ref={ref} className="ra-stage">
          <StepList steps={TOUR} step={step} pick={pick} playing={playing} seconds={TOUR_SECONDS} />
          <RealPhone screens={TOUR.map((x) => x.id)} alts={TOUR.map((x) => x.alt)} current={step} />
          <div className="ra-print" aria-hidden>
            <span className="ra-link">
              <i />
            </span>
            <div key={now.id} className="ra-feed">
              <PrinterFeed model={step % 2 ? 'a4-hd' : 'a4-lite'} p={1} kind={now.doc} />
            </div>
            <span className="ra-tag">
              <Printer size={14} /> {step % 2 ? 'Seznik A4 HD' : 'Seznik A4 Lite'} · no ink
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ 2. Safe with Seznik */

export const SAFE: { title: string; text: string; icon: LucideIcon }[] = [
  { icon: Smartphone, title: 'It stays on your device', text: 'On Starter, what you make is saved on your own phone or computer. We never see it.' },
  { icon: WifiOff, title: 'It works without internet', text: 'Sign in once. After that make, convert and print with no network at all, on Starter and on Professional.' },
  { icon: Cloud, title: 'Cloud is your choice', text: 'Your work goes to the cloud only with Professional, to show it on your other devices. Turn sync off and nothing is uploaded.' },
  { icon: ShieldCheck, title: 'You hold the keys', text: 'App lock, a list of every signed-in device, download everything, delete everything. No ads, no selling data.' },
];
const SAFE_SECONDS = 5;

export const SAFE_SHOTS: AppShot[] = ['home', 'preview', 'files', 'lock'];
const SAFE_BADGES: { icon: LucideIcon; text: string }[] = [
  { icon: Check, text: 'Saved on this phone' },
  { icon: WifiOff, text: 'No internet. Still prints.' },
  { icon: Cloud, text: 'Your own cloud, with Professional' },
  { icon: Lock, text: 'App lock is on' },
];

function SafeScene({ step }: { step: number }) {
  const badge = SAFE_BADGES[step];
  return (
    <div className={`sf-scene is-${step}`} aria-hidden>
      <span className="sf-ring a" />
      <span className="sf-ring b" />
      <div className="sf-phone">
        <RealPhone screens={SAFE_SHOTS} current={step} />
      </div>
      <span key={step} className="sf-badge">
        <badge.icon size={18} /> {badge.text}
      </span>
    </div>
  );
}

const INDIA = [
  { big: 'Pune', small: 'Where the app is made and where support answers from' },
  { big: 'हिंदी + English', small: 'Templates and text reading in both' },
  { big: '₹ GST · UPI', small: 'Bills and QR codes the way shops here use them' },
  { big: 'Real people', small: 'Call or WhatsApp our support team on an Indian number' },
];

export function SafeSection() {
  const { ref, step, pick, playing } = useAutoSteps(SAFE.length, SAFE_SECONDS);
  return (
    <section className="band band-alt hm-sec sf" id="safe">
      <div className="container">
        <div ref={ref} className="sf-grid">
          <SafeScene step={step} />
          <div>
            <Head
              eyebrow="Safe with Seznik"
              title={
                <>
                  Your papers are yours. <em>We keep it that way.</em>
                </>
              }
            />
            <StepList steps={SAFE} step={step} pick={pick} playing={playing} seconds={SAFE_SECONDS} />
            <Link to="/privacy" className="hm-more">
              Read the privacy policy <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
        <IndiaStrip />
      </div>
    </section>
  );
}

export function IndiaStrip() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useOnScreen(ref, '-60px');
  // Drawn once: the line stays after it has been seen.
  useEffect(() => {
    if (seen) ref.current?.classList.add('on');
  }, [seen]);
  return (
    <Reveal y={24}>
      <div ref={ref} className="in">
        <div className="in-head">
          <span className="in-line" aria-hidden />
          <h3>
            Made in India, <em>for the way India works.</em>
          </h3>
          <p>An app built in Pune by Seznik Innovations, for court corridors, school desks, shop counters and homes.</p>
        </div>
        <ul>
          {INDIA.map((x) => (
            <li key={x.big}>
              <b>{x.big}</b>
              <span>{x.small}</span>
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}
