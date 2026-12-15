import {
  ArrowRight,
  Baby,
  Brush,
  Briefcase,
  Check,
  FileLock,
  GraduationCap,
  HardHat,
  Heart,
  House,
  IdCard,
  Megaphone,
  MessageCircle,
  Pencil,
  Plane,
  Receipt,
  ScanLine,
  Signature,
  Smartphone,
  Store,
  MailOpen,
  type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { EASE, Marquee, Reveal, SectionHead } from '~/components/motion';
import { CtaBand, PageHero } from '~/pages/site/parts/PageBits';
import type { Tone } from '~/tools';

import './site-pages.css';

/**
 * Copied (not imported) from the phone app's src/constants/use-cases.ts, which pulls in react-native
 * theme helpers. Actions point at web routes; phone-only actions are labelled "in the phone app".
 */

type Audience = 'shops' | 'study' | 'office' | 'home' | 'creative' | 'travel';

const AUDIENCES: { key: 'all' | Audience; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'shops', label: 'Shops & business' },
  { key: 'study', label: 'Students & teachers' },
  { key: 'office', label: 'Offices & landlords' },
  { key: 'home', label: 'Home & kids' },
  { key: 'creative', label: 'Creative' },
  { key: 'travel', label: 'On the go' },
];

type Action = { label: string; to: string; phoneOnly?: boolean };

type UseCase = {
  id: string;
  title: string;
  who: string;
  pitch: string;
  bullets: [string, string, string];
  icon: LucideIcon;
  tone: Tone;
  audiences: Audience[];
  actions: Action[];
};

const USE_CASES: UseCase[] = [
  {
    id: 'shop',
    title: 'GST bills at the counter',
    who: 'Shop owners',
    pitch: 'Proper GST invoices with a UPI QR, printed in seconds.',
    bullets: ['CGST/SGST or IGST worked out for you', 'Customer scans the bill to pay by UPI', 'Your shop details are saved for the next bill'],
    icon: Receipt,
    tone: 'peach',
    audiences: ['shops'],
    actions: [{ label: 'Make a bill', to: '/bills' }],
  },
  {
    id: 'shop-kit',
    title: 'Shop kit',
    who: 'Kirana, medical and retail shops',
    pitch: 'Price tags, shop signs and a UPI pay standee for your counter.',
    bullets: ['Price tags with MRP and % off', 'Hindi and English shop signs', 'Scan-to-pay UPI QR standee'],
    icon: Store,
    tone: 'mint',
    audiences: ['shops'],
    actions: [{ label: 'Open shop kit', to: '/shop-kit' }],
  },
  {
    id: 'students',
    title: 'Notes and assignments',
    who: 'Students',
    pitch: 'Print the PDF your friend sent on WhatsApp, right before class.',
    bullets: ['Notes, assignments and study PDFs', 'Graph and ruled paper on demand', 'Print in the library, hostel or bus'],
    icon: GraduationCap,
    tone: 'sky',
    audiences: ['study'],
    actions: [
      { label: 'Print a PDF', to: '/print' },
      { label: 'Ruled & graph paper', to: '/paper' },
      { label: 'Study sheets', to: '/study' },
    ],
  },
  {
    id: 'teachers',
    title: 'Worksheets for little ones',
    who: 'Teachers and parents',
    pitch: 'Fresh practice sheets in seconds, as many copies as the class needs.',
    bullets: ['Letter and number tracing sheets', 'Maths practice for any level', 'Homework sheets for tomorrow'],
    icon: Pencil,
    tone: 'sun',
    audiences: ['study', 'home'],
    actions: [
      { label: 'Tracing sheets', to: '/kids/abc-tracing' },
      { label: 'Maths practice', to: '/study/maths' },
    ],
  },
  {
    id: 'whatsapp',
    title: 'Print from WhatsApp',
    who: 'Everyone',
    pitch: 'Got a PDF or photo on WhatsApp? Open it here, or share it straight to the phone app.',
    bullets: ['Photos and PDFs', 'Many photos at once, 1, 2 or 4 a page', 'No laptop, no cyber café'],
    icon: MessageCircle,
    tone: 'mint',
    audiences: ['home', 'study', 'shops'],
    actions: [
      { label: 'Print a file', to: '/print' },
      { label: 'Share to the app', to: '/download', phoneOnly: true },
    ],
  },
  {
    id: 'biodata-resume',
    title: 'Biodata & resume',
    who: 'Job seekers and families',
    pitch: 'A neat marriage biodata or a one-page resume, printed in a minute.',
    bullets: ['Biodata in English, Hindi or both, with photo', 'Resume layouts that fit on one page', 'Your details are saved for next time'],
    icon: Heart,
    tone: 'lilac',
    audiences: ['home', 'office'],
    actions: [
      { label: 'Marriage biodata', to: '/biodata' },
      { label: 'Resume', to: '/resume' },
    ],
  },
  {
    id: 'office',
    title: 'Office forms',
    who: 'Landlords, small offices, schools',
    pitch: 'Rent receipts, salary slips, certificates and visiting cards without Word.',
    bullets: ['Rent receipts for many months at once', 'Salary slip with net pay in words', '10 visiting cards on one A4 sheet'],
    icon: Briefcase,
    tone: 'peach',
    audiences: ['office', 'shops'],
    actions: [
      { label: 'Rent receipt', to: '/office/rent-receipt' },
      { label: 'Visiting cards', to: '/office/visiting-card' },
    ],
  },
  {
    id: 'agreements',
    title: 'Agreements & letters',
    who: 'Tenants, landlords, families',
    pitch: 'Rent agreements, affidavits, NOCs and letters in proper format, ready to sign.',
    bullets: ['Rent agreement with stamp-paper space', 'Affidavits, NOCs and money receipts', 'Leave, resignation and authority letters'],
    icon: FileLock,
    tone: 'sun',
    audiences: ['office', 'home'],
    actions: [
      { label: 'Rent agreement', to: '/agreements/rent-agreement' },
      { label: 'All formats', to: '/agreements' },
    ],
  },
  {
    id: 'cards',
    title: 'Cards & invitations',
    who: 'Birthdays, pujas, weddings',
    pitch: 'Invitations, greeting cards and thank-you notes, folded or flat.',
    bullets: ['Birthday, puja, wedding and party invites', 'Fold-in-half greeting cards', 'Your words, date and venue filled in'],
    icon: MailOpen,
    tone: 'lilac',
    audiences: ['home', 'creative'],
    actions: [{ label: 'Make a card', to: '/cards' }],
  },
  {
    id: 'kids',
    title: 'Kids corner',
    who: 'Parents and teachers',
    pitch: 'Colouring pages, name stickers and learning charts for the fridge or the classroom.',
    bullets: ['Colouring pages for a rainy afternoon', 'Name stickers for books and bottles', 'Alphabet, numbers and times-table charts'],
    icon: Baby,
    tone: 'sky',
    audiences: ['home', 'study'],
    actions: [
      { label: 'Open kids corner', to: '/kids' },
      { label: 'Colouring', to: '/kids/colouring' },
    ],
  },
  {
    id: 'id-photos',
    title: 'ID and photo copies',
    who: 'Everyone, for every form',
    pitch: 'No more running to the xerox shop for one more copy.',
    bullets: ['ID card front and back on one page', 'Passport-size photos on a sheet', 'Copies for bank, school and office forms'],
    icon: IdCard,
    tone: 'mint',
    audiences: ['home', 'office'],
    actions: [{ label: 'Copy an ID', to: '/id-photos' }],
  },
  {
    id: 'home',
    title: 'Home and family',
    who: 'Home and family',
    pitch: 'Little things for the house: memories and big posters.',
    bullets: ['Photo collages for the fridge', "Big posters for the kids' room", 'Notes and lists for the kitchen'],
    icon: House,
    tone: 'peach',
    audiences: ['home', 'creative'],
    actions: [
      { label: 'Make a collage', to: '/collage' },
      { label: 'Big poster', to: '/poster' },
    ],
  },
  {
    id: 'marketing',
    title: 'Flyers and QR codes',
    who: 'Events and small business',
    pitch: 'Get the word out today with offer posters and QR codes.',
    bullets: ['Offer posters for a sale', 'Big posters across many sheets', 'QR codes for UPI, Wi-Fi or your shop'],
    icon: Megaphone,
    tone: 'sun',
    audiences: ['shops', 'creative'],
    actions: [
      { label: 'Notes & QR', to: '/notes' },
      { label: 'Big poster', to: '/poster' },
    ],
  },
  {
    id: 'travel',
    title: 'On the road',
    who: 'Travellers and delivery',
    pitch: 'The printer runs on battery, so it prints in the car, van or station.',
    bullets: ['Tickets and boarding passes saved as PDF', 'Address labels for parcels', 'Print a website from the phone app'],
    icon: Plane,
    tone: 'sky',
    audiences: ['travel', 'shops'],
    actions: [
      { label: 'Address labels', to: '/labels' },
      { label: 'Print a PDF', to: '/print' },
    ],
  },
  {
    id: 'office-on-the-go',
    title: 'Office on the go',
    who: 'Field sales and consultants',
    pitch: 'Scan, sign and print papers at the client, wherever that is.',
    bullets: ['Scan papers with your camera', 'Pull out the text and edit it', 'Print a fresh copy to sign on the spot'],
    icon: ScanLine,
    tone: 'mint',
    audiences: ['travel', 'office'],
    actions: [{ label: 'Scan a page', to: '/download', phoneOnly: true }],
  },
  {
    id: 'construction',
    title: 'Site plans to scale',
    who: 'Site engineers and contractors',
    pitch: 'Big drawings on the site, printed across A4 sheets.',
    bullets: ['Floor plans and drawings', 'Large plans split across sheets', 'A fresh copy when the old one tears'],
    icon: HardHat,
    tone: 'sun',
    audiences: ['travel', 'office'],
    actions: [
      { label: 'Big poster', to: '/poster' },
      { label: 'Plans to scale', to: '/download', phoneOnly: true },
    ],
  },
  {
    id: 'tattoo',
    title: 'Tattoo stencils',
    who: 'Tattoo artists',
    pitch: 'Clean thermal stencils at your station, no stencil machine needed.',
    bullets: ['Print flash designs as ready stencils', "Turn a client's photo into line art", 'Mirrored and true to size in cm'],
    icon: Brush,
    tone: 'lilac',
    audiences: ['creative'],
    actions: [{ label: 'Tattoo studio', to: '/download', phoneOnly: true }],
  },
];

/* ---------- Hero graphic: one sheet, many jobs ---------- */

const SHEETS = [
  { label: 'GST bill', kind: 'bill' },
  { label: 'Worksheet', kind: 'sheet' },
  { label: 'Labels', kind: 'labels' },
  { label: 'Poster', kind: 'poster' },
] as const;

function SheetFace({ kind }: { kind: (typeof SHEETS)[number]['kind'] }) {
  if (kind === 'bill') {
    return (
      <>
        <span className="uc-s-title" />
        <span className="uc-s-line w60" />
        <span className="uc-s-table">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} />
          ))}
        </span>
        <span className="uc-s-qr" />
      </>
    );
  }
  if (kind === 'sheet') {
    return (
      <>
        <span className="uc-s-title" />
        <span className="uc-s-trace">
          {['A', 'B', 'C', 'a', 'b', 'c'].map((ch, i) => (
            <b key={i}>{ch}</b>
          ))}
        </span>
        <span className="uc-s-line" />
        <span className="uc-s-line w80" />
      </>
    );
  }
  if (kind === 'labels') {
    return (
      <span className="uc-s-labels">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} />
        ))}
      </span>
    );
  }
  return (
    <span className="uc-s-poster">
      {Array.from({ length: 4 }, (_, i) => (
        <span key={i} />
      ))}
    </span>
  );
}

function MorphSheet() {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % SHEETS.length), 2600);
    return () => window.clearInterval(timer);
  }, [reduce]);
  const sheet = SHEETS[index];
  return (
    <div className="uc-morph" aria-hidden>
      <div className="uc-morph-sheet">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={sheet.kind}
            className="uc-morph-face"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            transition={{ duration: 0.45, ease: EASE }}>
            <SheetFace kind={sheet.kind} />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="uc-morph-tabs">
        {SHEETS.map((item, i) => (
          <span key={item.kind} className={i === index ? 'is-on' : ''}>
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Cards ---------- */

function UseCaseCard({ item }: { item: UseCase }) {
  const Icon = item.icon;
  return (
    <motion.article
      layout
      className="uc-card-wrap"
      initial={{ opacity: 0, scale: 0.94, y: 18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.2 } }}
      transition={{ duration: 0.45, ease: EASE }}>
      <div className="panel panel-hover uc-card">
        <div className="uc-card-top">
          <span className={`icon-badge tone-${item.tone}`}>
            <Icon size={24} />
          </span>
          <span className="uc-who">{item.who}</span>
        </div>
        <h3 className="h-card">{item.title}</h3>
        <p className="muted">{item.pitch}</p>
        <ul className="site-list">
          {item.bullets.map((bullet) => (
            <li key={bullet}>
              <Check size={16} aria-hidden />
              {bullet}
            </li>
          ))}
        </ul>
        <div className="uc-actions">
          {item.actions.map((action) =>
            action.phoneOnly ? (
              <Link key={action.label} to={action.to} className="uc-phone-only">
                <Smartphone size={14} aria-hidden />
                <span>
                  {action.label} <small>in the phone app</small>
                </span>
              </Link>
            ) : (
              <Link key={action.label} to={action.to} className="btn btn-ghost btn-sm uc-try">
                {action.label} <ArrowRight size={15} className="arrow" aria-hidden />
              </Link>
            )
          )}
        </div>
      </div>
    </motion.article>
  );
}

export function UseCases() {
  const reduce = useReducedMotion();
  const [audience, setAudience] = useState<'all' | Audience>('all');
  const visible = USE_CASES.filter((item) => audience === 'all' || item.audiences.includes(audience));

  return (
    <>
      <PageHero
        eyebrow="Use cases"
        title="One small printer, so many jobs"
        accent={['many', 'jobs']}
        lead="From the shop counter to the classroom to the tattoo chair. See how people use Seznik A4, then try it in the Studio.">
        <Reveal delay={0.35} y={20}>
          <MorphSheet />
        </Reveal>
      </PageHero>

      <div className="uc-marquee" aria-hidden>
        <Marquee speed={46}>
          {USE_CASES.map((item) => {
            const Icon = item.icon;
            return (
              <span key={item.id} className="chip uc-marquee-chip">
                <Icon size={15} /> {item.who}
              </span>
            );
          })}
        </Marquee>
      </div>

      <section className="band">
        <div className="container">
          <SectionHead eyebrow="Who it’s for" title="Find your use" accent={['your']} lead="Pick who you are. Every card links straight to the tool." />

          <div className="uc-filter-bar">
            <LayoutGroup id="uc-filter">
              <div className="uc-filters" role="group" aria-label="Filter by audience">
                {AUDIENCES.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className="uc-filter"
                    aria-pressed={audience === item.key}
                    onClick={() => setAudience(item.key)}>
                    {audience === item.key ? (
                      <motion.span
                        layoutId="uc-pill"
                        className="uc-pill"
                        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 32 }}
                      />
                    ) : null}
                    <span className="uc-filter-text">{item.label}</span>
                  </button>
                ))}
              </div>
            </LayoutGroup>
          </div>

          <p className="caption uc-count" aria-live="polite">
            {visible.length} {visible.length === 1 ? 'use' : 'uses'}
          </p>

          <motion.div layout={!reduce} className="uc-grid">
            <AnimatePresence mode="popLayout" initial={false}>
              {visible.map((item) => (
                <UseCaseCard key={item.id} item={item} />
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>

      <section className="band band-alt">
        <div className="container site-two">
          <SectionHead
            align="left"
            eyebrow="Phone app"
            title="Some jobs need the phone"
            accent={['phone']}
            lead="Tattoo stencils, camera scans, drawn signatures and plans to scale live in the A4 Print app. Everything else works right here."
          />
          <Reveal className="uc-phone-panel">
            <div className="panel uc-phone-card">
              {[
                { icon: Brush, label: 'Tattoo stencils' },
                { icon: ScanLine, label: 'Camera scan' },
                { icon: Signature, label: 'Drawn signatures' },
                { icon: HardHat, label: 'Plans to scale' },
              ].map(({ icon: Icon, label }, i) => (
                <motion.span
                  key={label}
                  className="uc-phone-chip"
                  initial={reduce ? false : { opacity: 0, x: 24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 + i * 0.1, duration: 0.5, ease: EASE }}>
                  <span className="icon-badge tone-lilac">
                    <Icon size={20} />
                  </span>
                  {label}
                </motion.span>
              ))}
              <Link to="/download" className="btn btn-primary">
                Get the phone app <ArrowRight size={16} className="arrow" aria-hidden />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <CtaBand
        title="Try your use case now"
        lead="Open the Studio, fill in a form and print. Nothing to install."
        primary={{ to: '/studio', label: 'Open the Studio' }}
        secondary={{ to: '/printers', label: 'See the printers' }}
      />
    </>
  );
}
