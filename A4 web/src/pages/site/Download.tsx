import {
  ArrowRight,
  Bluetooth,
  Brush,
  Download as DownloadIcon,
  Globe,
  HardHat,
  MessageCircle,
  Palette,
  ScanLine,
  ScanText,
  Share2,
  Signature,
  Smartphone,
  type LucideIcon,
} from '~/components/icons/glyph';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router';

import { EASE, Magnetic, Parallax, Reveal, SectionHead, Stagger, StaggerItem, TiltCard } from '~/components/motion';
import { whatsappUrl } from '~/site';
import { ANDROID_APP_URL } from '~/site';
import { CtaBand, PageHero } from '~/pages/site/parts/PageBits';
import { SITE_TOOL_SECTIONS } from './tools';

import './site-pages.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

const APP_TEXT = 'Hi Seznik, please tell me when the Seznik A4 Android app is on Google Play.';

/** Tiles on the drawn phone: the first tools of each home section, as in the app. */
const PHONE_TILES = SITE_TOOL_SECTIONS.flatMap((section) => section.tools.slice(0, 2).map((tool) => ({ tool, tone: section.tone }))).slice(0, 9);

const APP_EXTRAS: { icon: LucideIcon; title: string; body: string; tone: string }[] = [
  { icon: ScanLine, title: 'Camera scan', body: 'Scan papers with your camera and print a clean copy.', tone: 'mint' },
  { icon: ScanText, title: 'Text from a photo', body: 'Pull the words out of a photo, fix them, then print.', tone: 'sky' },
  { icon: Signature, title: 'Drawn signatures', body: 'Sign agreements, bills and receipts with your finger.', tone: 'peach' },
  { icon: Palette, title: 'Photo to colouring page', body: 'Turn any photo into an outline for kids to colour.', tone: 'sun' },
  { icon: Brush, title: 'Tattoo stencils', body: 'Flash designs and photo-to-stencil, mirrored and true to size.', tone: 'lilac' },
  { icon: Share2, title: 'Share from WhatsApp', body: 'Share a PDF or photo to Seznik A4 and it is ready to print.', tone: 'mint' },
  { icon: Globe, title: 'Print a website', body: 'Open any web page inside the app and print it.', tone: 'sky' },
  { icon: HardHat, title: 'Plans to scale', body: 'Site drawings printed to scale across A4 sheets.', tone: 'peach' },
];

function PhoneMockup() {
  const reduce = useReducedMotion();
  return (
    <div className="dl-stage" aria-hidden>
      <span className="dl-glow" />
      <div className="dl-phone">
        <div className="dl-screen">
          <div className="dl-status">
            <span>9:41</span>
            <span className="dl-notch" />
            <span className="dl-status-icons">
              <Bluetooth size={11} /> <span className="dl-batt" />
            </span>
          </div>
          <div className="dl-app-head">
            <span className="dl-app-logo">S</span>
            <b>Seznik A4</b>
            <span className="dl-app-dot" />
          </div>
          <motion.div
            className="dl-app-hero"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6, ease: EASE }}>
            <span className="dl-hero-line w70" />
            <span className="dl-hero-line w45" />
            <span className="dl-hero-btn">Print</span>
          </motion.div>
          <div className="dl-tiles">
            {PHONE_TILES.map(({ tool, tone }, i) => {
              const Icon = tool.icon;
              return (
                <motion.span
                  key={tool.key}
                  className="dl-tile"
                  style={{ ['--i' as string]: i }}
                  initial={reduce ? false : { opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.7 + i * 0.06, type: 'spring', stiffness: 380, damping: 20 }}>
                  <StoryBox start className={`dl-tile-icon tone-${tone}`}>
                    <Icon size={15} />
                  </StoryBox>
                  <small>{tool.label}</small>
                </motion.span>
              );
            })}
          </div>
          <div className="dl-tabbar">
            <span className="is-on" />
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>
      <span className="dl-float dl-float-a">
        <Bluetooth size={15} /> Printer connected
      </span>
      <span className="dl-float dl-float-b">No ink, ever</span>
      <span className="dl-float dl-float-c">
        <Smartphone size={15} /> Android
      </span>
    </div>
  );
}

function GetButtons() {
  if (ANDROID_APP_URL) {
    return (
      <div className="site-actions">
        <Magnetic>
          <a href={ANDROID_APP_URL} className="btn btn-primary btn-lg" target="_blank" rel="noopener noreferrer">
            <DownloadIcon size={18} aria-hidden /> Get it on Google Play
          </a>
        </Magnetic>
        <Link to="/workspace" className="btn btn-ghost btn-lg">
          Use the web Workspace
        </Link>
      </div>
    );
  }
  return (
    <div className="dl-soon">
      <span className="chip chip-peach dl-soon-chip">
        <span className="dl-soon-dot" aria-hidden /> Coming soon to Google Play
      </span>
      <div className="site-actions">
        <Link to="/workspace" className="btn btn-primary btn-lg">
          Use the web Workspace now <ArrowRight size={18} className="arrow" aria-hidden />
        </Link>
        <Magnetic>
          <a href={whatsappUrl(APP_TEXT)} className="btn btn-ghost btn-lg" target="_blank" rel="noopener noreferrer">
            <MessageCircle size={18} aria-hidden /> Notify me on WhatsApp
          </a>
        </Magnetic>
      </div>
      <p className="muted dl-soon-note">The web Workspace works in your browser today. Send us a message and we’ll tell you when the app is live.</p>
    </div>
  );
}

export function Download() {
  return (
    <>
      <PageHero
        eyebrow="Android app"
        title="Seznik A4, in your pocket"
        accent={['pocket']}
        lead="The phone app connects to your Seznik printer over Bluetooth and adds the camera, your finger and WhatsApp to the Workspace.">
        <Reveal delay={0.4} y={14}>
          <GetButtons />
        </Reveal>
        <Parallax speed={0.12} className="dl-parallax">
          <Reveal delay={0.5} y={40} scale={0.96}>
            <PhoneMockup />
          </Reveal>
        </Parallax>
      </PageHero>

      <section className="band band-alt">
        <div className="container">
          <SectionHead
            eyebrow="Only in the app"
            title="What the app adds"
            accent={['adds']}
            lead="Everything in the web Workspace, plus the things that need a phone."
          />
          <Stagger className="grid-4" gap={0.06}>
            {APP_EXTRAS.map((item) => {
              const Icon = item.icon;
              return (
                <StaggerItem key={item.title} className="dl-extra-wrap">
                  <TiltCard className="panel dl-extra">
                    <StoryBox start className={`icon-badge tone-${item.tone}`}>
                      <Icon size={24} />
                    </StoryBox>
                    <h3 className="h-card">{item.title}</h3>
                    <p className="muted">{item.body}</p>
                  </TiltCard>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      <section className="band">
        <div className="container site-two">
          <SectionHead
            align="left"
            eyebrow="No waiting"
            title="Or use the web Workspace now"
            accent={['now']}
            lead="Bills, agreements, resumes, posters and kids sheets work right here in your browser, on your phone or computer."
          />
          <Reveal className="dl-studio">
            <Stagger className="dl-studio-grid" gap={0.05}>
              {SITE_TOOL_SECTIONS.map((section) => {
                const tool = section.tools[0];
                const Icon = tool.icon;
                return (
                  <StaggerItem key={section.title}>
                    <Link to={tool.path} className="dl-studio-tile panel-hover">
                      <StoryBox className={`fx-tool-icon tone-${section.tone}`}>
                        <Icon size={20} />
                      </StoryBox>
                      <span>
                        <b>{section.title}</b>
                        <small>{section.caption}</small>
                      </span>
                    </Link>
                  </StaggerItem>
                );
              })}
            </Stagger>
            <Link to="/workspace" className="btn btn-primary btn-lg dl-studio-btn">
              Open Workspace <ArrowRight size={18} className="arrow" aria-hidden />
            </Link>
          </Reveal>
        </div>
      </section>

      <CtaBand
        title="Need a printer to go with it?"
        lead="Small thermal printers for full A4 pages. No ink, ever."
        primary={{ to: '/printers', label: 'See the printers' }}
        secondary={{ to: '/support', label: 'Get help' }}
      />
    </>
  );
}
