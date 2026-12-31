import {
  ArrowUpRight,
  Baby,
  Bluetooth,
  Cloud,
  FileDown,
  HardDrive,
  History,
  IdCard,
  Laptop,
  Maximize2,
  Moon,
  Smartphone,
  Sun,
  type LucideIcon,
} from '~/components/icons/glyph';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router';

import { AGREEMENT_DOCS } from '@/lib/printables/agreements';
import { Counter, EASE, Reveal, SectionHead, Stagger, StaggerItem } from '~/components/motion';
import { CtaBand, DrawnMark, PageHero } from '~/pages/site/parts/PageBits';
import type { Tool } from '~/tools';
import { SITE_TOOL_COUNT, SITE_TOOL_SECTIONS } from './tools';

import './site-pages.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/** Real counts only: distinct Studio tools (by route) and agreement formats. */
const ALL_TOOLS: Tool[] = SITE_TOOL_SECTIONS.flatMap((section) => section.tools);

/* ---------- Orbit: Studio tools circling a sheet of A4 ---------- */

function ToolOrbit() {
  const outer = ALL_TOOLS.filter((_, i) => i % 2 === 0).slice(0, 10);
  const inner = ALL_TOOLS.filter((_, i) => i % 2 === 1).slice(0, 6);
  const tone = (tool: Tool) => SITE_TOOL_SECTIONS.find((section) => section.tools.includes(tool))?.tone ?? 'mint';
  return (
    <div className="fx-orbit" aria-hidden>
      <div className="fx-ring fx-ring-outer">
        {outer.map((tool, i) => {
          const Icon = tool.icon;
          return (
            <span key={tool.key} className="fx-sat" style={{ ['--a' as string]: `${(360 / outer.length) * i}deg` }}>
              <StoryBox className="fx-sat-inner">
                <Icon size={20} />
              </StoryBox>
            </span>
          );
        })}
      </div>
      <div className="fx-ring fx-ring-inner">
        {inner.map((tool, i) => {
          const Icon = tool.icon;
          return (
            <span key={tool.key} className="fx-sat" style={{ ['--a' as string]: `${(360 / inner.length) * i + 30}deg` }}>
              <StoryBox className="fx-sat-inner">
                <Icon size={17} />
              </StoryBox>
            </span>
          );
        })}
      </div>
      <div className="fx-core">
        <span className="fx-core-title" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className="fx-core-line" style={{ ['--i' as string]: i }} />
        ))}
        <span className="fx-core-tag">A4</span>
      </div>
    </div>
  );
}

/* ---------- Bento visuals ---------- */

function LivePreviewArt() {
  return (
    <div className="fx-live" aria-hidden>
      <div className="fx-live-form">
        {['Customer', 'Item', 'Amount'].map((label, i) => (
          <div key={label} className="fx-field" style={{ ['--i' as string]: i }}>
            <small>{label}</small>
            <span className="fx-field-box">
              <span className="fx-typed" />
            </span>
          </div>
        ))}
      </div>
      <div className="fx-live-sheet">
        <span className="fx-sheet-head" />
        {[0, 1, 2].map((i) => (
          <span key={i} className="fx-sheet-row" style={{ ['--i' as string]: i }} />
        ))}
        <span className="fx-sheet-total" />
      </div>
    </div>
  );
}

function PosterArt() {
  const reduce = useReducedMotion();
  return (
    <div className="fx-poster" aria-hidden>
      {Array.from({ length: 9 }, (_, i) => (
        <motion.span
          key={i}
          className="fx-poster-tile"
          initial={reduce ? false : { opacity: 0, scale: 0.6, rotate: i % 2 ? 8 : -8 }}
          whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ delay: 0.08 * i, type: 'spring', stiffness: 260, damping: 20 }}
        />
      ))}
    </div>
  );
}

function ThemeArt() {
  return (
    <div className="fx-theme" aria-hidden>
      <span className="fx-theme-knob">
        <Sun size={16} className="fx-theme-sun" />
        <Moon size={16} className="fx-theme-moon" />
      </span>
    </div>
  );
}

type BentoItem = { title: string; body: string; icon?: LucideIcon; span: string; tone: string; art?: 'live' | 'poster' | 'theme' | 'devices' | 'templates' };

const BENTO: BentoItem[] = [
  {
    title: 'See the A4 page as you type',
    body: 'Every tool shows a live A4 preview next to the form. What you see is what prints, so there are no surprises.',
    span: 'span-7 row-2',
    tone: 'mint',
    art: 'live',
  },
  {
    title: 'Save as PDF',
    body: 'Pick “Save as PDF” in the print dialog to keep a copy or send it on WhatsApp or email.',
    icon: FileDown,
    span: 'span-5',
    tone: 'peach',
  },
  {
    title: 'Ready formats',
    body: 'Fill in the blanks for GST bills, rent agreements, resumes and marriage biodata.',
    span: 'span-5',
    tone: 'sun',
    art: 'templates',
  },
  {
    title: 'Big posters',
    body: 'Print one picture across 4, 9 or 16 A4 sheets and glue them into a poster.',
    icon: Maximize2,
    span: 'span-4',
    tone: 'sky',
    art: 'poster',
  },
  {
    title: 'ID & passport photos',
    body: 'Passport-size photos on one sheet, or both sides of an ID card on one page.',
    icon: IdCard,
    span: 'span-4',
    tone: 'lilac',
  },
  {
    title: 'Kids worksheets',
    body: 'Letter tracing, maths practice, charts and colouring pages.',
    icon: Baby,
    span: 'span-4',
    tone: 'sky',
  },
  {
    title: 'Recent jobs',
    body: 'Your last prints stay in this browser, so printing again is one tap.',
    icon: History,
    span: 'span-4',
    tone: 'mint',
  },
  {
    title: 'Light and dark',
    body: 'Easy on the eyes at night. It follows your device, or pick one yourself.',
    span: 'span-4',
    tone: 'lilac',
    art: 'theme',
  },
  {
    title: 'Phone or computer',
    body: 'The Workspace works in the browser on your phone, tablet or computer. Nothing to install.',
    span: 'span-4',
    tone: 'peach',
    art: 'devices',
  },
];

function BentoCard({ item }: { item: BentoItem }) {
  const Icon = item.icon;
  return (
    <StaggerItem className={item.span}>
      <div className={`panel panel-hover fx-bento-card ${item.art === 'live' ? 'is-big' : ''}`}>
        {item.art === 'live' ? <LivePreviewArt /> : null}
        {item.art === 'poster' ? <PosterArt /> : null}
        {item.art === 'theme' ? <ThemeArt /> : null}
        {item.art === 'templates' ? (
          <div className="fx-chips" aria-hidden>
            {['GST bill', 'Rent agreement', 'Resume', 'Biodata'].map((label, i) => (
              <span key={label} className="chip chip-green" style={{ ['--i' as string]: i }}>
                {label}
              </span>
            ))}
          </div>
        ) : null}
        {item.art === 'devices' ? (
          <div className="fx-devices" aria-hidden>
            <StoryBox className="icon-badge tone-peach">
              <Smartphone size={22} />
            </StoryBox>
            <span className="fx-devices-link" />
            <StoryBox className="icon-badge tone-peach">
              <Laptop size={22} />
            </StoryBox>
          </div>
        ) : null}
        {Icon && !item.art ? (
          <StoryBox start className={`icon-badge tone-${item.tone}`}>
            <Icon size={24} />
          </StoryBox>
        ) : null}
        <div className="fx-bento-text">
          <h3 className="h-card">{item.title}</h3>
          <p className="muted">{item.body}</p>
        </div>
      </div>
    </StaggerItem>
  );
}

/* ---------- Web vs phone ---------- */

type CompareRow = { label: string; note?: string; web: boolean; app: boolean };

const COMPARE: CompareRow[] = [
  { label: 'All the Workspace tools', note: 'Bills, agreements, resume, posters, kids sheets and more', web: true, app: true },
  { label: 'Live A4 preview', web: true, app: true },
  { label: 'Connect to the printer directly', note: 'On the web: Chrome or Edge', web: true, app: true },
  { label: 'Nothing to install', web: true, app: false },
  { label: 'Scan papers with the camera', web: false, app: true },
  { label: 'Sign with your finger', note: 'On agreements, bills and receipts', web: false, app: true },
  { label: 'Photo to colouring outline', web: false, app: true },
  { label: 'Tattoo stencils', web: false, app: true },
];

function Compare() {
  const reduce = useReducedMotion();
  return (
    <Reveal>
      <div className="panel fx-compare">
        <table>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Feature</span>
              </th>
              <th scope="col">
                <span className="fx-col-head">
                  <Laptop size={18} aria-hidden /> Web Workspace
                </span>
              </th>
              <th scope="col">
                <span className="fx-col-head">
                  <Smartphone size={18} aria-hidden /> Phone app
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {COMPARE.map((row, i) => (
              <motion.tr
                key={row.label}
                initial={reduce ? false : { opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 0.5, delay: i * 0.05, ease: EASE }}>
                <th scope="row">
                  <b>{row.label}</b>
                  {row.note ? <small>{row.note}</small> : null}
                </th>
                <td>
                  <DrawnMark ok={row.web} label={row.web ? 'Yes' : 'No'} />
                </td>
                <td>
                  <DrawnMark ok={row.app} label={row.app ? 'Yes' : 'No'} />
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </Reveal>
  );
}

export function Features() {
  return (
    <>
      <PageHero
        eyebrow="Features"
        title="Everything you print, in one place"
        accent={['one', 'place']}
        lead="Bills, agreements, resumes, posters and school sheets. Fill a short form, watch the A4 page update, then print or save it as a PDF.">
        <Stagger className="fx-stats" gap={0.1}>
          <StaggerItem className="stat">
            <span className="stat-value gradient-text">
              <Counter to={SITE_TOOL_COUNT} />
            </span>
            <span className="stat-label">tools in the Workspace</span>
          </StaggerItem>
          <StaggerItem className="stat">
            <span className="stat-value gradient-text">
              <Counter to={AGREEMENT_DOCS.length} />
            </span>
            <span className="stat-label">agreement and letter formats</span>
          </StaggerItem>
          <StaggerItem className="stat">
            <span className="stat-value gradient-text">
              <Counter from={9} to={0} />
            </span>
            <span className="stat-label">ink cartridges to buy</span>
          </StaggerItem>
        </Stagger>
      </PageHero>

      <section className="band">
        <div className="container">
          <SectionHead
            eyebrow="Built in"
            title="Made for real paperwork"
            accent={['real']}
            lead="The things you print every week, done properly and fast."
          />
          <Stagger className="bento" gap={0.07}>
            {BENTO.map((item) => (
              <BentoCard key={item.title} item={item} />
            ))}
          </Stagger>
        </div>
      </section>

      <section className="band band-alt">
        <div className="container">
          <div className="fx-tools-intro">
            <SectionHead
              align="left"
              eyebrow="The Workspace"
              title="Every tool, grouped"
              accent={['grouped']}
              lead="The same groups as the phone app. Pick one and start typing. Your details are saved in this browser for next time."
            />
            <Reveal scale={0.9} y={0}>
              <ToolOrbit />
            </Reveal>
          </div>

          <div className="fx-groups">
            {SITE_TOOL_SECTIONS.map((section) => (
              <div key={section.title} className="fx-group">
                <Reveal y={16} className="fx-group-head">
                  <span className={`fx-group-dot tone-${section.tone}`} aria-hidden />
                  <h3 className="h-card">{section.title}</h3>
                  <span className="chip">{section.caption}</span>
                </Reveal>
                <Stagger className="fx-tool-grid" gap={0.04}>
                  {section.tools.map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <StaggerItem key={tool.key}>
                        <Link to={tool.path} className="fx-tool panel-hover">
                          <StoryBox className={`fx-tool-icon tone-${section.tone}`}>
                            <Icon size={20} />
                          </StoryBox>
                          <span className="fx-tool-label">{tool.label}</span>
                          {tool.tag ? <span className="tile-tag fx-tool-tag">{tool.tag}</span> : null}
                          <ArrowUpRight size={16} className="fx-tool-arrow" aria-hidden />
                        </Link>
                      </StaggerItem>
                    );
                  })}
                </Stagger>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="container fx-compare-wrap">
          <SectionHead
            eyebrow="Web or phone"
            title="Web Workspace vs phone app"
            accent={['phone', 'app']}
            lead="Use whichever is in your hand. The phone app adds a few things that need a camera or a finger."
          />
          <Compare />
          <Reveal delay={0.1}>
            <p className="caption fx-compare-note">
              <Bluetooth size={14} aria-hidden /> Direct printer connection on the web needs Chrome or Edge. Other browsers can still print through the print dialog.{' '}
              <Link to="/printer" className="site-link">
                Connect a printer
              </Link>
            </p>
          </Reveal>
        </div>
      </section>

      <section className="band band-alt">
        <div className="container">
          <SectionHead
            eyebrow="Your data, your choice"
            title="On this device, or on all of them"
            accent={['all']}
            lead="One free account opens the phone app and the Workspace. The plan decides where your saved work shows."
          />
          <div className="fx-data">
            <Reveal>
              <div className="panel fx-data-card">
                <StoryBox start className="fx-data-icon">
                  <HardDrive size={24} aria-hidden />
                </StoryBox>
                <h3>Free: each device keeps its own work</h3>
                <p>Bills, designs and settings are saved on the phone or in the browser you made them on. They are not sent to a server, and work from your phone does not show on the website.</p>
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <div className="panel fx-data-card">
                <StoryBox start className="fx-data-icon is-cloud">
                  <Cloud size={24} aria-hidden />
                </StoryBox>
                <h3>Professional: your devices in sync</h3>
                <p>Saved bills, Canvas designs, shop details and settings follow you between the phone app and this website. You can download or delete it all.</p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <CtaBand
        title="Open Workspace and print"
        lead="It runs in your browser with a free account. Nothing to install."
        primary={{ to: '/workspace', label: 'Open Workspace' }}
        secondary={{ to: '/download', label: 'Get the phone app' }}
      />
    </>
  );
}
