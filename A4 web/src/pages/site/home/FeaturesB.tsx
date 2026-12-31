/**
 * Feature sections, part 2: Templates (real previews), Study & Kids (real generated sheets), Legal and
 * government documents (sticky, scroll-driven) and Tattoo stencils.
 */
import { Morph, Check, Contrast, FlipHorizontal2, PenLine, Printer, Ruler, Star } from '~/components/icons/glyph';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { AUDIENCES, TEMPLATES, templatePreviewDoc, type Audience, type CanvasTemplate } from '@/lib/canvas/templates';
import { AGREEMENT_DOCS } from '@/lib/printables/agreements';
import { sheetPreview, type Values } from '@/lib/printables/sheet';
import { KIDS_SECTIONS, KIDS_TOOLS, STUDY_SECTIONS, STUDY_TOOLS, defaultValues, type ToolDef } from '@/lib/tools/registry';
import { EASE, Reveal } from '~/components/motion';
import { PageView } from '~/pages/canvas/PageView';

import { Fit } from './docs';
import { lerp, ph, seg, typed, useOnScreen, useSceneClock } from './engine';
import { Checks, FadeNote, Head, MoreLink } from './kit';
import { useScene } from './scene';

/* ================================================================ Templates */

export const PREMIUM = TEMPLATES.filter((tpl) => tpl.premium).length;
export const TABS = AUDIENCES.filter((a) => TEMPLATES.some((tpl) => tpl.audience.includes(a.key)));

/** The home page is about A4 printing: label and tag templates stay in the gallery, not here. */
export const A4_ONLY = TEMPLATES.filter((tpl) => !/\b(labels?|tags?|stickers?|shipping)\b/i.test(`${tpl.id} ${tpl.label} ${tpl.category}`));

function pickFor(audience: Audience) {
  const list = A4_ONLY.filter((tpl) => tpl.audience.includes(audience));
  // Mix premium and free so both badges show.
  const premium = list.filter((tpl) => tpl.premium);
  const free = list.filter((tpl) => !tpl.premium);
  const out: CanvasTemplate[] = [];
  for (let i = 0; out.length < 8 && (i < premium.length || i < free.length); i++) {
    if (premium[i]) out.push(premium[i]);
    if (free[i] && out.length < 8) out.push(free[i]);
  }
  return out;
}

function TemplateThumb({ tpl }: { tpl: CanvasTemplate }) {
  const doc = templatePreviewDoc(tpl);
  const W = 200;
  const H = 283;
  const width = Math.round(Math.min(W, (H * doc.w) / doc.h));
  return (
    <Fit w={W} h={H} className="tp-thumb">
      <div className="tp-thumb-in">
        <PageView doc={doc} width={width} lazy />
      </div>
    </Fit>
  );
}

export function TemplatesFeature() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref);
  const [tab, setTab] = useState<Audience>(TABS[0]?.key ?? 'government');
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto || !on || reduce) return;
    const id = window.setTimeout(() => {
      const i = TABS.findIndex((a) => a.key === tab);
      setTab(TABS[(i + 1) % TABS.length].key);
    }, 5000);
    return () => window.clearTimeout(id);
  }, [auto, on, reduce, tab]);
  const list = pickFor(tab);
  // The pages lie in one pile and are dealt out over the table.
  useScene(ref, ({ gsap }, el, wide) => {
    if (!wide) return;
    const grid = el.querySelector<HTMLElement>('.tp-grid');
    const pages = gsap.utils.toArray<HTMLElement>('.tp-link', el);
    if (!grid) return;
    const middle = grid.getBoundingClientRect();
    // The hover transition would fight the scroll.
    gsap.set(pages, { transition: 'none' });
    gsap.from(pages, {
      x: (_, page: HTMLElement) => middle.left + middle.width / 2 - (page.getBoundingClientRect().left + page.offsetWidth / 2),
      y: (_, page: HTMLElement) => middle.top + 160 - page.getBoundingClientRect().top,
      rotation: (i) => (i - 3.5) * 6,
      ease: 'power2.inOut',
      stagger: 0.04,
      scrollTrigger: { trigger: grid, start: 'top 92%', end: 'top 38%', scrub: 0.6 },
    });
  });
  return (
    <section className="band hm-sec hm-templates" id="templates">
      <div className="container">
        <Head
          align="center"
          eyebrow={`${TEMPLATES.length} templates · ${PREMIUM} premium`}
          title={
            <>
              Ready-made pages for <em>every desk.</em>
            </>
          }
          lead="Government notices, legal covers, certificates, worksheets and posters, already filled with sample text. Change the words and print. Premium templates come with Professional."
        />
        <div ref={ref}>
          <div className="tp-tabs" role="tablist" aria-label="Templates for">
            {TABS.map((a) => (
              <button
                key={a.key}
                type="button"
                role="tab"
                aria-selected={a.key === tab}
                className={a.key === tab ? 'on' : ''}
                onClick={() => {
                  setAuto(false);
                  setTab(a.key);
                }}>
                {a.key === tab ? <motion.span layoutId="tp-tab-bg" className="tp-tab-bg" transition={{ duration: 0.4, ease: EASE }} /> : null}
                <span>{a.label}</span>
                {a.key === tab && auto && on && !reduce ? <span key={tab} className="tp-timer" aria-hidden /> : null}
              </button>
            ))}
          </div>
          <div className="tp-grid">
            <AnimatePresence mode="popLayout" initial={false}>
              {list.map((tpl, i) => (
                <motion.div
                  key={`${tab}-${tpl.id}`}
                  className="tp-card"
                  initial={reduce ? false : { opacity: 0, y: 24, rotate: i % 2 ? 1.5 : -1.5 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12, transition: { duration: 0.2 } }}
                  transition={{ duration: 0.5, delay: i * 0.05, ease: EASE }}>
                  <Link to={`/templates/${tpl.id}`} className="tp-link" aria-label={`Open the ${tpl.label} template`}>
                    <TemplateThumb tpl={tpl} />
                    {tpl.premium ? (
                      <span className="tp-plus">
                        <Star size={10} fill="currentColor" /> PLUS
                      </span>
                    ) : (
                      <span className="tp-free">Free</span>
                    )}
                  </Link>
                  <b>{tpl.label}</b>
                  <small>{tpl.category}</small>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
        <Reveal className="hm-center" y={12}>
          <MoreLink to="/templates">Browse all {TEMPLATES.length} templates</MoreLink>
        </Reveal>
      </div>
    </section>
  );
}
