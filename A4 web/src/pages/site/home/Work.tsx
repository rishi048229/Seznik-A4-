/** Wide panels for each kind of work, every one with the real screen or the real printer in it. */
import { useRef } from 'react';
import { Link } from 'react-router';

import { AGREEMENT_DOCS } from '@/lib/printables/agreements';
import { KIDS_TOOLS, STUDY_TOOLS } from '@/lib/tools/registry';
import { Stagger, StaggerItem } from '~/components/motion';

import { Head } from './kit';
import { playInView, playOnce, useScene } from './scene';
import { PrinterFeed } from './screens';
import { LiveAffidavit, LiveTracing } from './WorkLive';
import './chapters.css';

const count = (tools: { href?: unknown }[]) => tools.filter((tool) => !tool.href).length;

export function WorkPanels() {
  const ref = useRef<HTMLElement>(null);
  // Each tile rises once and what is inside it follows. It plays to the end by itself, so it never stops half-way.
  useScene(ref, ({ gsap }, el) => {
    const stops = gsap.utils.toArray<HTMLElement>('.wk-tile', el).map((tile, i) => {
      const line = gsap
        .timeline({ paused: true, defaults: { ease: 'power3.out' }, delay: (i % 3) * 0.08 })
        .from(tile, { y: 70, duration: 0.9, clearProps: 'transform' }, 0)
        .from(tile.querySelectorAll('.wk-art > *'), { y: 80, duration: 1.1, clearProps: 'transform' }, 0.12);
      return playOnce(tile.parentElement ?? tile, line);
    });
    // The three printers take turns: one prints, then the next. At the end the pages drop out and new ones start.
    const papers = gsap.utils.toArray<HTMLElement>('.s-pf-paper', el);
    const lights = gsap.utils.toArray<HTMLElement>('.s-pf-led', el);
    const run = gsap.timeline({ paused: true, repeat: -1, delay: 1.2 });
    run.set(lights, { autoAlpha: 0 }, 0);
    papers.forEach((paper, i) => {
      const at = i * 1.9;
      run
        .set(lights[i], { autoAlpha: 1 }, at)
        .fromTo(paper, { clipPath: 'inset(0% 0% 100% 0%)', yPercent: -8, y: 0, opacity: 1 }, { clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, duration: 2.6, ease: 'none', immediateRender: false }, at)
        .set(lights[i], { autoAlpha: 0 }, at + 2.6);
    });
    run.to(papers, { yPercent: 40, opacity: 0, duration: 0.6, ease: 'power2.in', stagger: 0.12 }, '+=2.4');
    stops.push(playInView(papers[0].closest('.wk-tile') ?? el, run));
    return () => stops.forEach((stop) => stop());
  });
  return (
    <section ref={ref} className="band band-alt hm-sec" id="work">
      <div className="container">
        <Head
          align="center"
          eyebrow="For your work"
          title={
            <>
              Your kind of paper, <em>already laid out.</em>
            </>
          }
          lead="Pick your desk. Fill in the names. Print."
        />
        <Stagger className="wk-grid" gap={0.07}>
          <StaggerItem className="wk-cell is-wide">
            <Link to="/agreements" className="wk-tile is-legal">
              <span className="wk-copy">
                <b>Agreements & letters</b>
                <span>{AGREEMENT_DOCS.length} formats: affidavits, NOCs, rent agreements and applications, for advocates, offices and police stations.</span>
              </span>
              <span className="wk-art is-laptop">
                <LiveAffidavit />
              </span>
            </Link>
          </StaggerItem>
          <StaggerItem className="wk-cell">
            <Link to="/kids" className="wk-tile is-kids">
              <span className="wk-copy">
                <b>Kids corner</b>
                <span>{count(KIDS_TOOLS)} sheets: tracing, mazes and colouring, with their name on top.</span>
              </span>
              <span className="wk-art is-phone">
                <LiveTracing />
              </span>
            </Link>
          </StaggerItem>
          <StaggerItem className="wk-cell is-third">
            <Link to="/study" className="wk-tile is-study">
              <span className="wk-copy">
                <b>Study</b>
                <span>{count(STUDY_TOOLS)} sheets: maths practice, timetables, OMR and exam papers.</span>
              </span>
              <span className="wk-art">
                <PrinterFeed model="a4-hd" p={1} kind="notes" busy />
              </span>
            </Link>
          </StaggerItem>
          <StaggerItem className="wk-cell is-third">
            <Link to="/shop-kit" className="wk-tile is-shop">
              <span className="wk-copy">
                <b>Shop kit</b>
                <span>GST bills, price tags, offer posters and a UPI QR for the counter.</span>
              </span>
              <span className="wk-art">
                <PrinterFeed model="a4-lite" p={1} kind="bill" busy />
              </span>
            </Link>
          </StaggerItem>
          <StaggerItem className="wk-cell is-third">
            <Link to="/tattoos" className="wk-tile is-tattoo">
              <span className="wk-copy">
                <b>Tattoo stencils</b>
                <span>From a photo or a ready design. Mirrored and true to size.</span>
              </span>
              <span className="wk-art">
                <PrinterFeed model="a4-lite" p={1} kind="stencil" busy />
              </span>
            </Link>
          </StaggerItem>
        </Stagger>
      </div>
    </section>
  );
}
