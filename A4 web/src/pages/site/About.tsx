import { ArrowRight, Languages, Lock, MessageCircle, Smile, Sparkles, type LucideIcon, NoInk } from '~/components/icons/glyph';
import { Link } from 'react-router';

import { Marquee, Reveal, SectionHead, Stagger, StaggerItem, TiltCard } from '~/components/motion';
import type { StoreArtKind } from '@/constants/store';
import { CtaBand, PageHero } from '~/pages/site/parts/PageBits';
import { StoreArt } from '~/pages/store/StoreArt';
import { SITE_TOOL_SECTIONS } from './tools';

import './site-pages.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/** A heat line sweeps down the sheet and the writing appears behind it. That is thermal printing. */
function HeatArt() {
  const rows = [0.62, 0.95, 0.82, 0.9, 0.7, 0.88, 0.5, 0.92, 0.76];
  return (
    <div className="ab-heat" role="img" aria-label="A heat line moving down a sheet of paper, leaving printed lines behind it">
      <div className="ab-heat-sheet">
        <span className="ab-heat-title" />
        {rows.map((w, i) => (
          <span key={i} className="ab-heat-row" style={{ width: `${w * 100}%`, ['--i' as string]: i }} />
        ))}
        <span className="ab-heat-stamp">No ink</span>
        <span className="ab-heat-head" aria-hidden />
      </div>
    </div>
  );
}

const MAKES: { art: StoreArtKind; title: string; body: string; to: string; cta: string }[] = [
  {
    art: 'printer-a4',
    title: 'Pocket thermal printers',
    body: 'Small printers for A4 pages: letters, notices, worksheets and bills. They print with heat, so there is no ink, toner or ribbon.',
    to: '/printers',
    cta: 'See the printers',
  },
  {
    art: 'sheets-box',
    title: 'Paper and refills',
    body: 'A4 sheets and rolls, mini rolls and labels. The only thing you ever refill.',
    to: '/store',
    cta: 'Visit the shop',
  },
  {
    art: 'sheets',
    title: 'The app and the Studio',
    body: 'Ready formats for bills, agreements, resumes, school sheets and more, on your phone or in your browser.',
    to: '/studio',
    cta: 'Open the Studio',
  },
];

const VALUES: { icon: LucideIcon; title: string; body: string; tone: string }[] = [
  { icon: Smile, title: 'Simple first', body: 'Short forms, plain words, big buttons. If it needs a manual, we have not finished it.', tone: 'mint' },
  { icon: NoInk, title: 'No ink, ever', body: 'No cartridges to buy, dry out or throw away. Heat and paper, that is all.', tone: 'peach' },
  { icon: Languages, title: 'Made for India', body: 'GST bills, UPI QR codes, rupees, and formats in Hindi as well as English.', tone: 'sun' },
  { icon: Lock, title: 'Your papers stay yours', body: 'The Studio makes documents in your browser. Your details are saved on your device.', tone: 'sky' },
  { icon: MessageCircle, title: 'Easy to order', body: 'Printers and paper come through Amazon, with its delivery and returns.', tone: 'lilac' },
  { icon: Sparkles, title: 'Useful, not fancy', body: 'We add tools for real jobs: a bill at the counter, a form for the bank, a sheet for school.', tone: 'mint' },
];

const TOOL_LABELS = SITE_TOOL_SECTIONS.flatMap((section) => section.tools.filter((tool) => tool.key !== 'all-agreements').map((tool) => tool.label));

export function About() {
  return (
    <>
      <PageHero
        eyebrow="About Seznik"
        title="Printing without ink, simple for everyone"
        accent={['without', 'ink,']}
        lead="Seznik makes small thermal printers, the paper they use, and the app that fills the page. Our aim is simple: anyone should be able to print what they need, wherever they are."
      />

      <div className="ab-marquee" aria-hidden>
        <Marquee speed={60}>
          {TOOL_LABELS.map((label) => (
            <span key={label} className="ab-marquee-word">
              {label}
            </span>
          ))}
        </Marquee>
      </div>

      <section className="band">
        <div className="container site-two">
          <div className="ab-mission">
            <SectionHead align="left" eyebrow="Our mission" title="Make printing as easy as sending a message" accent={['easy']} />
            <Reveal delay={0.1}>
              <p className="lead">
                Printing at home or in a small shop is often hard. Ink dries up, cartridges cost a lot, and the printer is too big to carry. Getting a page right needs a
                laptop and Word.
              </p>
            </Reveal>
            <Reveal delay={0.2}>
              <p className="lead">
                We think it should be simpler. A printer that fits in your palm and never needs ink. Forms that already know what a GST bill or a rent agreement looks
                like. You type, you see the page, you print.
              </p>
            </Reveal>
          </div>
          <Reveal scale={0.94} y={0}>
            <HeatArt />
          </Reveal>
        </div>
      </section>

      <section className="band band-alt">
        <div className="container">
          <SectionHead eyebrow="What we make" title="Printer, paper and the page" accent={['page']} lead="Three parts that work together." />
          <Stagger className="grid-3" gap={0.12}>
            {MAKES.map((item, i) => (
              <StaggerItem key={item.title} className="ab-make-wrap">
                <TiltCard className="panel ab-make">
                  <div className="ab-make-art" style={{ animationDelay: `${i * -1.6}s` }}>
                    <StoreArt kind={item.art} size={150} />
                  </div>
                  <h3 className="h-card">{item.title}</h3>
                  <p className="muted">{item.body}</p>
                  <Link to={item.to} className="site-link ab-make-go">
                    {item.cta} <ArrowRight size={16} aria-hidden />
                  </Link>
                </TiltCard>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="band">
        <div className="container">
          <SectionHead eyebrow="What we care about" title="How we build" accent={['build']} />
          <Stagger className="grid-3" gap={0.08}>
            {VALUES.map((value) => {
              const Icon = value.icon;
              return (
                <StaggerItem key={value.title} className="ab-value-wrap">
                  <div className="panel panel-hover ab-value">
                    <StoryBox start className={`icon-badge tone-${value.tone}`}>
                      <Icon size={24} />
                    </StoryBox>
                    <h3 className="h-card">{value.title}</h3>
                    <p className="muted">{value.body}</p>
                  </div>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      <CtaBand
        title="Print your first page today"
        lead="Open the Studio in your browser, or pick up a printer from the shop."
        primary={{ to: '/studio', label: 'Open the Studio' }}
        secondary={{ to: '/printers', label: 'See the printers' }}
      />
    </>
  );
}
