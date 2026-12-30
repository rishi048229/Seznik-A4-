/** Wide panels for each kind of work, every one with the real screen or the real printer in it. */
import { useRef } from 'react';
import { Link } from 'react-router';

import { AGREEMENT_DOCS } from '@/lib/printables/agreements';
import { KIDS_TOOLS, STUDY_TOOLS } from '@/lib/tools/registry';
import { Stagger, StaggerItem } from '~/components/motion';

import { RealLaptop, RealPhone } from './Devices';
import { Head } from './kit';
import { useScene } from './scene';
import { PrinterFeed } from './screens';
import './chapters.css';

const count = (tools: { href?: unknown }[]) => tools.filter((tool) => !tool.href).length;

export function WorkPanels() {
  const ref = useRef<HTMLElement>(null);
  // The tiles come up as an overlapping pile and spread out; what is inside them moves at its own pace.
  useScene(ref, ({ gsap }, el, wide) => {
    gsap.utils.toArray<HTMLElement>('.wk-tile', el).forEach((tile, i) => {
      const line = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: tile.parentElement, start: 'top bottom', end: 'top 35%', scrub: 0.5 } });
      if (wide) line.from(tile, { y: 150, rotation: i % 2 ? 5 : -4, scale: 0.88, duration: 0.7 }, 0);
      line.fromTo(tile.querySelectorAll('.wk-art > *'), { y: 46 }, { y: -6, duration: 1 }, 0);
    });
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
                <RealLaptop screens={['agree']} alts={['Agreements and letters in the Studio']} />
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
                <RealPhone screens={['kids']} alts={['Kids corner in the app']} />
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
                <PrinterFeed model="a4-hd" p={1} kind="notes" />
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
                <PrinterFeed model="a4-lite" p={1} kind="bill" />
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
                <PrinterFeed model="a4-lite" p={1} kind="stencil" />
              </span>
            </Link>
          </StaggerItem>
        </Stagger>
      </div>
    </section>
  );
}
