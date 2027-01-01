import { ArrowRight, ArrowUpRight, CornerDownLeft } from '~/components/icons/glyph';
import { motion, useReducedMotion } from 'motion/react';
import { useId, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { suggestProducts } from '@/constants/store';
import { isDue, reminderLine } from '@/lib/paper-reminder-core';
import { LiveAssistant, LivePrinter, LiveSearch, liveIconFor } from '~/components/icons/live';
import { EASE } from '~/components/motion';
import { printerIconState } from '~/components/studio/PrinterChip';
import { Rise, SectionCard, SectionTitle } from '~/components/studio/SectionCard';
import { FreePlanNote } from '~/components/studio/FreePlanNote';
import { FEATURES } from '~/lib/features';
import { timeAgo, useJobs } from '~/lib/jobs';
import { printHtml } from '~/lib/print';
import { PrinterBattery } from '~/components/PrinterBattery';
import { printTestPage, usePrinter, usePrinterSettings } from '~/lib/printer';
import { featuredTattoos, tattooSrc } from '~/lib/tattoos';
import { PRINTER_PHOTO_INFO } from '~/components/PrinterPhoto';
import { ProductCard } from '~/pages/store/StoreUi';
import { usePaperReminder } from '~/lib/paper-reminder';
import '~/pages/store/store.css';
import { searchCatalog, studioCatalog, type CatalogTool } from '~/studio/catalog';
import { HOME_SECTIONS, USE_CASES } from '~/studio/data';
import './studio/studio-home.css';
import { ConvertStrip, DailyCard, DesignsRow, FoldersRow, TemplatesRow, WeekPanel } from './studio/HomeBoard';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/**
 * Studio home ("Dock & Canvas"): a calm greeting with one box to find any tool, the four things people start
 * from most (PDFs, the canvas, converters when present, scans), today's printer and recent prints,
 * then every section of the phone app's Home tab, the tattoo studio, the shop and the use cases.
 */
export function Studio() {
  return (
    <div className="studio-home sh">
      <Hero />
      <QuickStart />
      <div className="sh-today">
        <PrinterPanel />
        <RecentPanel />
        {FEATURES.assistant ? <AssistantPanel /> : <WeekPanel />}
      </div>
      <DesignsRow />
      <div className="hb-pair">
        <ConvertStrip />
        <DailyCard />
      </div>
      <FoldersRow />

      <SectionTitle title="Everything you can print" action="Open Create" to="/create" />
      <div className="home-pair sh-sections">
        {HOME_SECTIONS.map((section, index) => (
          <SectionCard key={section.title} section={section} delay={(index % 2) * 0.05} />
        ))}
      </div>

      <TemplatesRow />
      <TattooRow />
      <StoreShelf />
      <UseCaseStrip />
    </div>
  );
}

function greeting() {
  const now = new Date();
  const hour = now.getHours();
  const part = hour < 5 ? 'evening' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const date = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  return { part, date };
}

const SUGGEST = [
  { to: '/print', label: 'Print a PDF' },
  { to: '/canvas', label: 'Design a notice' },
  { to: '/scan', label: 'Scan & sign' },
  { to: '/id-photos', label: 'Aadhaar copy' },
  FEATURES.assistant ? { to: '/assistant', label: 'Ask the Assistant' } : { to: '/templates', label: 'Browse templates' },
];

function Hero() {
  const { part, date } = useMemo(greeting, []);
  const reduce = useReducedMotion();
  const lift = (delay: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, ease: EASE, delay } });
  return (
    <section className="sh-hero" aria-label="Find a tool">
      <motion.span className="sh-eyebrow" {...lift(0)}>
        {date}
      </motion.span>
      <motion.h1 {...lift(0.03)}>
        Good {part}.
        <br />
        <span>What are we printing?</span>
      </motion.h1>
      <motion.div className="sh-find-slot" {...lift(0.08)}>
        <ToolFinder />
      </motion.div>
      <motion.div className="sh-sugg" {...lift(0.14)}>
        {SUGGEST.map((item) => {
          const Icon = liveIconFor({ to: item.to });
          return (
            <Link key={item.to} to={item.to} className="sh-chip">
              <Icon size={17} />
              {item.label}
            </Link>
          );
        })}
      </motion.div>
    </section>
  );
}

/** One box for every tool: type, arrow to a match, Enter opens it. No match: a blank page (or the Assistant). */
function ToolFinder() {
  const navigate = useNavigate();
  const catalog = useMemo(() => studioCatalog(), []);
  const listId = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const hits = query.trim() ? searchCatalog(catalog, query).slice(0, 6) : [];
  const options: ({ kind: 'tool'; tool: CatalogTool } | { kind: 'ask' })[] = [
    ...hits.map((tool) => ({ kind: 'tool' as const, tool })),
    ...(FEATURES.assistant || !hits.length ? [{ kind: 'ask' as const }] : []),
  ];
  const showList = open && query.trim().length > 0;
  const pick = (index: number) => {
    const option = options[index];
    if (!option) return;
    navigate(option.kind === 'tool' ? option.tool.to : FEATURES.assistant ? '/assistant' : '/canvas');
  };
  return (
    <div className="sh-find-wrap">
      <form
        className="sh-find"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (query.trim()) pick(Math.min(sel, options.length - 1));
        }}>
        <LiveSearch size={22} />
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSel(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setSel((index) => Math.min(index + 1, options.length - 1));
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              setSel((index) => Math.max(index - 1, 0));
            } else if (event.key === 'Escape') {
              setQuery('');
            }
          }}
          placeholder="Find a tool: PDF, rent receipt, resume, maze…"
          aria-label="Find a tool"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList ? `${listId}-${sel}` : undefined}
          autoComplete="off"
          spellCheck={false}
        />
        <span className="sh-find-count">{catalog.length} tools</span>
        <button type="submit" className="sh-find-go" aria-label="Open the first match" disabled={!query.trim()}>
          <ArrowRight size={20} />
        </button>
      </form>
      {showList ? (
        <ul className="sh-find-list" id={listId} role="listbox" aria-label="Matching tools">
          {options.map((option, index) => {
            const Icon = option.kind === 'tool' ? liveIconFor(option.tool) : FEATURES.assistant ? LiveAssistant : liveIconFor({ to: '/canvas' });
            return (
              <li
                key={option.kind === 'tool' ? option.tool.to : 'ask'}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === sel}
                className={`sh-find-opt${index === sel ? ' is-sel' : ''}${option.kind === 'ask' ? ' is-ask' : ''}`}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setSel(index)}
                onClick={() => pick(index)}>
                <span className="sh-find-ico">
                  <Icon size={20} active={index === sel} />
                </span>
                <span className="grow">
                  <b>{option.kind === 'tool' ? option.tool.label : askTitle(query.trim(), hits.length > 0)}</b>
                  <small>{option.kind === 'tool' ? option.tool.hint ?? option.tool.section ?? '' : FEATURES.assistant ? 'It lays out the page for you on your own AI key' : 'Make it yourself on the canvas'}</small>
                </span>
                {index === sel ? <CornerDownLeft size={16} className="sh-find-enter" /> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function askTitle(query: string, hasHits: boolean) {
  if (!FEATURES.assistant) return `Nothing called “${query}”. Start from a blank page`;
  return hasHits ? `Ask the Assistant about “${query}”` : `Nothing called “${query}”. Ask the Assistant`;
}

/** The things most people start from. A converter or PDF editor added to the tool list takes the third card. */
function QuickStart() {
  const cards = useMemo(() => {
    const catalog = studioCatalog();
    const find = (test: (tool: CatalogTool) => boolean) => catalog.find(test);
    const pdf = find((tool) => tool.to === '/print');
    const canvas = find((tool) => tool.to === '/canvas');
    const extra = find((tool) => /convert|to-pdf|pdf[-/]?edit/i.test(tool.to)) ?? find((tool) => tool.to === '/scan');
    const id = find((tool) => tool.to === '/id-photos');
    const scan = find((tool) => tool.to === '/scan');
    const picked = [pdf, canvas, extra, extra === scan ? id : scan].filter((tool): tool is CatalogTool => Boolean(tool));
    return picked.map((tool) => ({ tool, ...(COPY[tool.to] ?? { title: tool.label, body: tool.hint ?? '' }) }));
  }, []);
  return (
    <div className="sh-start">
      {cards.map((card, index) => {
        const Icon = liveIconFor(card.tool);
        return (
          <Rise key={card.tool.to} delay={0.04 + index * 0.04}>
            <Link to={card.tool.to} className={`sh-start-card${index === 0 ? ' is-main' : ''}`}>
              <StoryBox className="sh-start-ico" onGreen={index === 0}>
                <Icon size={30} />
              </StoryBox>
              <span className="sh-start-text">
                <b>{card.title}</b>
                <small>{card.body}</small>
              </span>
              <ArrowRight size={18} className="sh-start-go" />
            </Link>
          </Rise>
        );
      })}
    </div>
  );
}

const COPY: Record<string, { title: string; body: string }> = {
  '/print': { title: 'Print a PDF or document', body: 'PDF, photos and text files' },
  '/canvas': { title: 'Design on the canvas', body: 'Notices, posters, your own layout' },
  '/pdf/edit': { title: 'Edit a PDF', body: 'Add text, sign, fill forms' },
  '/scan': { title: 'Scan & sign', body: 'Camera or photos, crop by hand' },
  '/id-photos': { title: 'ID & passport copies', body: 'Aadhaar, PAN, passport photos' },
};

function PrinterPanel() {
  const printer = usePrinter();
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const on = printer.status === 'connected' || printer.status === 'printing';
  const { last } = usePrinterSettings();
  const name = on ? printer.device?.modelLabel ?? printer.device?.name ?? 'Seznik printer' : last?.label ?? 'Your Seznik printer';
  const info = PRINTER_PHOTO_INFO[(on ? printer.device?.family : last?.family) === 'a4-hd' ? 'a4-hd' : 'a4-lite'];
  const photo = info.src;
  const status =
    printer.status === 'printing'
      ? 'Printing now'
      : on
        ? `Connected · ${printer.device?.name === 'USB serial port' ? 'USB cable' : 'Bluetooth'}`
        : printer.status === 'connecting'
          ? 'Connecting…'
          : printer.status === 'unsupported'
            ? 'Open in Chrome or Edge to print directly'
            : last ? 'Used last · not connected' : 'Not connected';
  const test = async () => {
    setBusy(true);
    setNote(null);
    try {
      await printTestPage();
      setNote('Test page sent.');
    } catch (error) {
      setNote(error instanceof Error ? error.message : 'Could not print the test page.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Rise className="sh-panel sh-printer" delay={0.06}>
      <div className="sh-printer-copy">
        <span className={`sh-status${on ? ' is-on' : ''}`}>
          <LivePrinter size={18} state={printerIconState(printer.status)} />
          {status}
        </span>
        <h3>{name}</h3>
        {on ? <PrinterBattery /> : null}
        <p className="sh-muted">{on ? 'Ready for the next page. No ink, ever.' : 'Connect once over Bluetooth or USB and print straight from this browser.'}</p>
        <div className="sh-actions">
          {on ? (
            <>
              <button type="button" className="sh-btn" onClick={test} disabled={busy || printer.status === 'printing'}>
                Test page
              </button>
              <Link to="/printer" className="sh-btn is-quiet">
                Settings
              </Link>
            </>
          ) : (
            <Link to="/printer" className="sh-btn is-green">
              Connect printer <ArrowRight size={16} />
            </Link>
          )}
        </div>
        {note ? (
          <p className="sh-note" role="status">
            {note}
          </p>
        ) : null}
      </div>
      <div className={`sh-printer-art${printer.status === 'printing' ? ' is-printing' : ''}`} aria-hidden>
        <img src={photo} alt="" className="sh-printer-img" width={220} height={Math.round(220 / info.aspect)} loading="lazy" />
        <span className="sh-slot" style={{ top: `${info.slot.y * 100}%`, left: `${info.slot.x0 * 100}%`, width: `${(info.slot.x1 - info.slot.x0) * 100}%` }}>
          <span className="sh-paper">
            <i />
            <i />
            <i />
            <i />
          </span>
        </span>
      </div>
    </Rise>
  );
}

function RecentPanel() {
  const jobs = useJobs();
  return (
    <Rise className="sh-panel sh-recent" delay={0.1}>
      <div className="sh-panel-h">
        <h2>Recent prints</h2>
        {jobs.length ? (
          <Link to="/jobs" className="sh-link">
            All jobs <ArrowRight size={14} />
          </Link>
        ) : null}
      </div>
      {jobs.length === 0 ? (
        <div className="sh-empty">
          <p className="sh-muted">Nothing printed yet. What you print stays in this browser, ready to print again.</p>
          <FreePlanNote />
          <Link to="/print" className="sh-link">
            Print a file <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="sh-jobs">
          {jobs.slice(0, 4).map((job) => {
            const Icon = liveIconFor({ label: `${job.kind} ${job.title}` });
            return (
              <button key={job.id} type="button" className="sh-job" onClick={() => printHtml(job.html, job.title)} title="Print again">
                <StoryBox className="sh-job-ico">
                  <Icon size={19} />
                </StoryBox>
                <span className="grow">
                  <b>{job.title}</b>
                  <small>
                    {job.kind} · {timeAgo(job.at)} · print again
                  </small>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Rise>
  );
}

function AssistantPanel() {
  return (
    <Rise className="sh-panel sh-assistant" delay={0.14}>
      <StoryBox onGreen className="sh-assistant-ico">
        <LiveAssistant size={30} />
      </StoryBox>
      <h3>Seznik Assistant</h3>
      <p>Say what you need in plain words: a bill, a notice, a letter. It lays out the A4 page and you print.</p>
      <Link to="/assistant" className="sh-btn is-light">
        Open Assistant <ArrowUpRight size={16} />
      </Link>
    </Rise>
  );
}

/** The shop on the Studio's first page: paper first, and the reminder when its day has come. */
function StoreShelf() {
  const reminder = usePaperReminder();
  const [now] = useState(() => Date.now());
  return (
    <Rise>
      <section className="shop-shelf" aria-label="Seznik Shop">
        <header>
          <div>
            <h2>Seznik Shop</h2>
            <p>{isDue(reminder, now) ? reminderLine(reminder, now) : 'Paper and printers, delivered by Amazon'}</p>
          </div>
          <Link to="/store" className="shop-hero-btn">
            Open shop <ArrowRight size={16} />
          </Link>
        </header>
        <div className="shop-grid">
          {suggestProducts({ paper: null, connected: true }).map(({ product, why }) => (
            <ProductCard key={product.id} product={product} why={why} />
          ))}
        </div>
      </section>
    </Rise>
  );
}

/** The peach "Tattoo studio" card with one flash design from each style. */
function TattooRow() {
  const designs = featuredTattoos();
  return (
    <Rise>
      <section className="tattoo-card" aria-label="Tattoo studio">
        <header className="tattoo-card-head">
          <div className="grow">
            <p className="label peach-label">Tattoo studio</p>
            <h2 className="subheading">Stencils at true size</h2>
            <p className="small muted">Pro flash library, photo to stencil, and temporary tattoos.</p>
          </div>
          <Link to="/tattoos" className="round-go" aria-label="Open the tattoo studio">
            <ArrowRight size={20} />
          </Link>
        </header>
        <div className="h-scroll tattoo-row">
          {designs.map((design) => (
            <Link key={design.id} to={`/tattoo/${design.id}`} className="tattoo-mini">
              <img src={tattooSrc(design)} alt="" width={64} height={64} loading="lazy" />
              <span className="caption">{design.name}</span>
            </Link>
          ))}
        </div>
      </section>
    </Rise>
  );
}

/** "What people print": horizontally scrolling use-case cards; each opens the use-case page at that card. */
function UseCaseStrip() {
  return (
    <div className="usecase-strip">
      <SectionTitle title="What people print" action="See all" to="/workspace/use-cases" />
      <div className="h-scroll usecase-row">
        {USE_CASES.map((item) => {
          const Icon = liveIconFor({ key: item.id, to: item.actions[0]?.to, label: item.title });
          return (
            <Link key={item.id} to={`/workspace/use-cases?focus=${item.id}`} className="usecase-mini" aria-label={`${item.title}. ${item.pitch}`}>
              <StoryBox start className={`usecase-icon tint-${item.tint}`}>
                <Icon size={23} />
              </StoryBox>
              <span className="caption usecase-who">{item.who}</span>
              <b className="small">{item.title}</b>
              <span className="caption">{item.pitch}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
