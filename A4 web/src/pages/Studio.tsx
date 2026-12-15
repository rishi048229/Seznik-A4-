import { ArrowRight, Briefcase, CircleDot, Clock, FileText, Image, Printer, ScrollText } from 'lucide-react';
import { Link } from 'react-router';

import { STORE_CATEGORIES, STORE_PRODUCTS } from '@/constants/store';
import { Rise, SectionCard, SectionTitle } from '~/components/studio/SectionCard';
import { StorageChoice } from '~/components/studio/StorageChoice';
import { timeAgo, useJobs } from '~/lib/jobs';
import { printHtml } from '~/lib/print';
import { featuredTattoos, tattooSrc } from '~/lib/tattoos';
import { CartLink, ProductCard } from '~/pages/store/StoreUi';
import { HOME_SECTIONS, USE_CASES } from '~/studio/data';

const CATEGORY_ICONS = { paper: FileText, rolls: CircleDot, printers: Printer, extras: Briefcase } as const;

/** Studio home: the phone app's Home tab, section for section and in the same order. */
export function Studio() {
  const jobs = useJobs();
  const [print, business, personal, agreements, kids, study, fun] = HOME_SECTIONS;
  return (
    <div className="studio-home">
      <Rise className="greeting">
        <p className="label">Here for you.</p>
        <h1 className="display">What are we printing today?</h1>
      </Rise>

      <StorageChoice />

      <Rise delay={0.04}>
        <section className="home-hero" aria-label="Print a file">
          <div className="home-hero-copy">
            <h2>Print anything on A4</h2>
            <p>No ink, ever. Pick a file and we handle the rest.</p>
          </div>
          <span className="home-hero-art" aria-hidden>
            <Printer size={38} strokeWidth={1.7} />
          </span>
          <div className="home-hero-actions">
            <Link to="/print" className="hero-btn">
              <FileText size={21} /> PDF & Docs
            </Link>
            <Link to="/print?photo=1" className="hero-btn">
              <Image size={21} /> Photo
            </Link>
          </div>
        </section>
      </Rise>

      <div className="home-pair">
        <SectionCard section={print} />
        <SectionCard section={business} delay={0.05} />
      </div>

      <StoreShelf />
      <TattooRow />

      <div className="home-pair">
        <SectionCard section={personal} />
        <SectionCard section={agreements} delay={0.05} />
      </div>
      <div className="home-pair">
        <SectionCard section={kids} />
        <SectionCard section={study} delay={0.05} />
      </div>
      <div className="home-pair">
        <SectionCard section={fun} />
      </div>

      <UseCaseStrip />

      <SectionTitle title="Recent" action={jobs.length ? 'Jobs' : undefined} to="/jobs" />
      {jobs.length === 0 ? (
        <div className="glass list-row studio-empty-row">
          <Clock size={24} />
          <span className="small muted">Nothing printed yet. Your documents stay in this browser.</span>
        </div>
      ) : (
        <div className="list">
          {jobs.slice(0, 5).map((job, index) => (
            <Rise key={job.id} delay={index * 0.03}>
              <button type="button" className="glass list-row job-row" onClick={() => printHtml(job.html, job.title)}>
                <span className="file-mark">
                  <ScrollText size={20} />
                </span>
                <span className="grow">
                  <b className="small">{job.title}</b>
                  <span className="caption">
                    {job.kind} · {timeAgo(job.at)}
                  </span>
                </span>
                <Printer size={19} className="muted" />
              </button>
            </Rise>
          ))}
        </div>
      )}
    </div>
  );
}

/** "Shop from us": category shortcuts and a row of bestsellers (the app's StoreShelf). */
function StoreShelf() {
  const featured = [...STORE_PRODUCTS].sort((a, b) => Number(b.badge === 'Bestseller') - Number(a.badge === 'Bestseller')).slice(0, 8);
  return (
    <Rise>
      <section className="section-card shelf tone-set-mint" aria-label="Shop from us">
        <header className="shelf-head">
          <div className="grow">
            <div className="section-card-head">
              <i className="section-dot" aria-hidden />
              <h2>Shop from us</h2>
            </div>
            <p className="caption">Paper, rolls & printers, delivered</p>
          </div>
          <CartLink />
        </header>
        <div className="shelf-cats">
          {STORE_CATEGORIES.filter((item) => item.key !== 'all').map((item) => {
            const Icon = CATEGORY_ICONS[item.key as keyof typeof CATEGORY_ICONS] ?? FileText;
            return (
              <Link key={item.key} to={`/store?cat=${item.key}`} className="round-tile" aria-label={`Shop ${item.label}`}>
                <span className="round-badge">
                  <Icon size={22} strokeWidth={1.9} />
                </span>
                <span className="round-label">{item.label}</span>
              </Link>
            );
          })}
        </div>
        <div className="h-scroll shelf-row">
          {featured.map((product) => (
            <div key={product.id} className="shelf-item">
              <ProductCard product={product} />
            </div>
          ))}
          <Link to="/store" className="shelf-more">
            <span className="shelf-more-disc">
              <ArrowRight size={22} />
            </span>
            <b className="small">See all</b>
            <span className="caption">{STORE_PRODUCTS.length} items</span>
          </Link>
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
      <SectionTitle title="What people print" action="See all" to="/studio/use-cases" />
      <div className="h-scroll usecase-row">
        {USE_CASES.map((item) => (
          <Link key={item.id} to={`/studio/use-cases?focus=${item.id}`} className="usecase-mini" aria-label={`${item.title}. ${item.pitch}`}>
            <span className={`usecase-icon tint-${item.tint}`}>
              <item.icon size={23} strokeWidth={1.9} />
            </span>
            <span className="caption usecase-who">{item.who}</span>
            <b className="small">{item.title}</b>
            <span className="caption">{item.pitch}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
