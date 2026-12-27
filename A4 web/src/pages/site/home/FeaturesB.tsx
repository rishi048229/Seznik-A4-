/**
 * Feature sections, part 2: Templates (real previews), Study & Kids (real generated sheets), Legal and
 * government documents (sticky, scroll-driven) and Tattoo stencils.
 */
import { Check, Contrast, FlipHorizontal2, PenLine, Printer, Ruler, Star } from 'lucide-react';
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

/* ================================================================ Templates */

const PREMIUM = TEMPLATES.filter((tpl) => tpl.premium).length;
const TABS = AUDIENCES.filter((a) => TEMPLATES.some((tpl) => tpl.audience.includes(a.key)));

/** The home page is about A4 printing: label and tag templates stay in the gallery, not here. */
const A4_ONLY = TEMPLATES.filter((tpl) => !/\b(labels?|tags?|stickers?|shipping)\b/i.test(`${tpl.id} ${tpl.label} ${tpl.category}`));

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
          lead="Government notices, legal covers, certificates, worksheets and posters, already filled with sample text. Change the words and print. Premium templates come with Plus."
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

/* ================================================================ Study & Kids */

const KIDS_COUNT = KIDS_TOOLS.filter((tool) => !tool.href).length;
const STUDY_COUNT = STUDY_TOOLS.filter((tool) => !tool.href).length;
const ALL_TOOLS = [...KIDS_TOOLS, ...STUDY_TOOLS];

type Slide = { id: string; field: string; show: (p: number) => string; values: (p: number) => Values };
const MAZE_SIZES = ['easy', 'medium', 'hard'];
const SLIDE_DEFS: Slide[] = [
  { id: 'name-tracing', field: 'Name', show: (p) => typed('Meera', ph(p, 0.08, 0.4)) || 'M', values: (p) => ({ text: typed('Meera', ph(p, 0.08, 0.4)) || 'M', rows: 6 }) },
  { id: 'tables', field: 'From table', show: (p) => String(2 + Math.floor(ph(p, 0.1, 0.55) * 4)), values: (p) => ({ from: 2 + Math.floor(ph(p, 0.1, 0.55) * 4), to: 5 + Math.floor(ph(p, 0.1, 0.55) * 4), style: 'list' }) },
  { id: 'timetable', field: 'Periods a day', show: (p) => String(6 + Math.floor(ph(p, 0.1, 0.5) * 3)), values: (p) => ({ periods: 6 + Math.floor(ph(p, 0.1, 0.5) * 3) }) },
  { id: 'maze', field: 'Size', show: (p) => MAZE_SIZES[Math.min(2, Math.floor(ph(p, 0.1, 0.55) * 3))], values: (p) => ({ size: MAZE_SIZES[Math.min(2, Math.floor(ph(p, 0.1, 0.55) * 3))], sheets: 1, key: false }) },
];
const SLIDES = SLIDE_DEFS.filter((s) => ALL_TOOLS.some((tool) => tool.id === s.id && tool.generate));

/** Real sheets from the shared generators, cached so each version is built once. */
const sheetCache = new Map<string, string>();
function sheetSvg(tool: ToolDef, extra: Values) {
  const values = { ...defaultValues(tool), ...extra };
  const key = `${tool.id}:${JSON.stringify(extra)}`;
  let svg = sheetCache.get(key);
  if (svg === undefined) {
    const pages = tool.generate?.(values) ?? [];
    svg = pages.length ? sheetPreview(pages[0]) : '';
    sheetCache.set(key, svg);
  }
  return svg;
}

function StudyScene() {
  const n = Math.max(1, SLIDES.length);
  const { ref, t } = useSceneClock(n * 4.5, 0.3);
  const k = t * n;
  const i = Math.min(n - 1, Math.floor(k));
  const p = k - i;
  const slide = SLIDES[i];
  const tool = slide ? ALL_TOOLS.find((x) => x.id === slide.id) : undefined;
  // Keep the observed stage mounted even when there is nothing to show, so the on-screen clock keeps working.
  if (!slide || !tool) return <div ref={ref} className="sk-stage" aria-hidden />;
  const svg = sheetSvg(tool, slide.values(p));
  const editing = p > 0.06 && p < 0.58;
  const press = p > 0.74 && p < 0.8;
  const printed = p > 0.8;
  return (
    <div ref={ref} className="sk-stage" aria-hidden>
      <div className="sk-form">
        <div className="sk-tabs">
          {SLIDES.map((s, j) => {
            const def = ALL_TOOLS.find((x) => x.id === s.id);
            return (
              <span key={s.id} className={j === i ? 'on' : ''}>
                {def?.title}
                {j === i ? <i style={{ width: `${p * 100}%` }} /> : null}
              </span>
            );
          })}
        </div>
        <span className={`sk-group ${tool.group}`}>{tool.group === 'kids' ? 'Kids corner' : 'Study'}</span>
        <b className="sk-title">{tool.title}</b>
        <small className="sk-hint">{tool.hint}</small>
        <label className="sk-field">
          <small>{slide.field}</small>
          <span className={editing ? 'is-focus' : ''}>
            {slide.show(p)}
            {editing ? <i className="s-caret" /> : null}
          </span>
        </label>
        <span className={`sk-print ${press ? 'is-down' : ''}`}>
          {printed ? <Check size={15} /> : <Printer size={15} />} {printed ? 'Printed' : 'Print'}
        </span>
      </div>
      <div className="sk-sheet-wrap">
        <div className="sk-sheet" dangerouslySetInnerHTML={{ __html: svg }} />
        <span className="sk-live">Live preview · A4</span>
      </div>
    </div>
  );
}

export function StudyKidsFeature() {
  return (
    <section className="band band-alt hm-sec hm-study" id="study-kids">
      <div className="container">
        <div className="hm-split is-top">
          <Head
            eyebrow="Study & Kids"
            title={
              <>
                A fresh worksheet, <em>every morning.</em>
              </>
            }
            lead={`${KIDS_COUNT} kids sheets and ${STUDY_COUNT} study sheets that make themselves: tracing, maths, times tables, mazes, timetables, exam papers and planners. Type a name or pick a number and the page changes as you type.`}
          />
          <Checks items={['New maths problems every time, with answer pages', 'Hindi and English letters', 'Timetables, date sheets and OMR sheets for teachers', 'No ink near little hands']} />
        </div>
        <Reveal y={30}>
          <StudyScene />
        </Reveal>
        <div className="sk-sections">
          {[...KIDS_SECTIONS.map((s) => ({ ...s, g: 'kids' })), ...STUDY_SECTIONS.map((s) => ({ ...s, g: 'study' }))].map((s, j) => (
            <Reveal key={`${s.g}-${s.id}`} className={`sk-chip ${s.g}`} y={10} delay={(j % 6) * 0.04}>
              <b>{s.title}</b>
              <small>{s.hint}</small>
            </Reveal>
          ))}
        </div>
        <Reveal className="hm-center hm-center-row" y={12}>
          <MoreLink to="/kids">Kids corner</MoreLink>
          <MoreLink to="/study">Study sheets</MoreLink>
        </Reveal>
      </div>
    </section>
  );
}

/* ================================================================ Legal & government (sticky, scroll-driven) */

const FORMATS = AGREEMENT_DOCS.map((d) => d.title);
const LEGAL_TEMPLATES = TEMPLATES.filter((tpl) => tpl.category === 'Legal' || tpl.category === 'Notices & orders').length;

const STEPS = [
  { title: 'Pick a format', body: `${AGREEMENT_DOCS.length} ready formats for affidavits, NOCs, agreements, receipts and letters, plus ${LEGAL_TEMPLATES} notice and legal templates.` },
  { title: 'Fill in the names', body: 'Type the deponent, the address and the dates once. The page is laid out for you, numbered and justified.' },
  { title: 'Sign and print the draft', body: 'Add your saved signature, leave space for stamp paper, and print the draft in the corridor or at the counter.' },
  { title: 'Keep the final on long-life paper', body: 'Thermal prints can fade, so they are not permanent. For a record you must keep, use Seznik long-life paper or a photocopy.' },
];

function LegalDoc({ step }: { step: number }) {
  const { ref, t } = useSceneClock(5, 0.9);
  const title = step === 0 ? ['AFFIDAVIT', 'RENT AGREEMENT', 'NO OBJECTION CERTIFICATE'][Math.floor(t * 3) % 3] : 'AFFIDAVIT';
  const name = step >= 1 ? (step === 1 ? typed('Rohit Verma', ph(t, 0.1, 0.5)) : 'Rohit Verma') : '';
  const place = step >= 1 ? (step === 1 ? typed('12 Civil Lines, Prayagraj', ph(t, 0.45, 0.85)) : '12 Civil Lines, Prayagraj') : '';
  const sign = step >= 2 ? (step === 2 ? ph(t, 0.1, 0.5) : 1) : 0;
  const printed = step === 2 && t > 0.6;
  const fade = step === 3 ? seg(t, 0.1, 0.6) : 0;
  return (
    <div ref={ref} className="lg-doc-wrap" aria-hidden>
      <div className={`lg-doc ${step === 3 ? 'is-split' : ''}`}>
        <Fit w={420} h={594}>
          <div className="lg-page">
            <div className="lg-title">{title}</div>
            <div className="lg-note">(On ₹10 stamp paper)</div>
            <p className="lg-lead">
              I, <b className={step === 1 ? 'is-typing' : ''}>{name || '________________'}</b>, aged 34 years, resident of <b className={step === 1 ? 'is-typing' : ''}>{place || '______________________'}</b>, do hereby solemnly affirm and declare as under:
            </p>
            {[1, 2, 3].map((n) => (
              <div className="lg-para" key={n}>
                <span>{n}.</span>
                <span className="lg-bars">
                  <i />
                  <i />
                  <i style={{ width: '62%' }} />
                </span>
              </div>
            ))}
            <div className="lg-sign">
              <svg width="110" height="34" viewBox="0 0 90 28">
                <path d="M4 20 C12 4, 20 26, 28 12 S40 4, 46 18 S60 24, 66 10 S80 8, 86 16" fill="none" stroke="#111" strokeWidth="1.6" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - sign} />
              </svg>
              DEPONENT
            </div>
            <div className="lg-verify">VERIFICATION</div>
            <span className="lg-bars">
              <i />
              <i style={{ width: '80%' }} />
            </span>
            {step === 3 ? <span className="lg-fade" style={{ opacity: fade * 0.82 }} /> : null}
          </div>
        </Fit>
        {printed ? (
          <span className="lg-stamp">
            <Printer size={14} /> Draft printed
          </span>
        ) : null}
        {step === 3 ? (
          <span className="lg-papers">
            <i>Everyday paper, after months in the sun</i>
            <i className="ok">Seznik long-life paper</i>
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function LegalFeature() {
  const [step, setStep] = useState(0);
  return (
    <section className="band hm-sec hm-legal" id="legal">
      <div className="container">
        <Head
          eyebrow="Legal & government documents"
          title={
            <>
              Affidavits, agreements and notices, <em>ready in minutes.</em>
            </>
          }
          lead="For advocates, offices and police stations: formats that are already laid out, so you only type the names and print."
        />
        <div className="lg">
          <div className="lg-sticky">
            <LegalDoc step={step} />
          </div>
          <div className="lg-steps">
            {STEPS.map((s, i) => (
              <motion.article key={s.title} className={`lg-step ${i === step ? 'on' : ''}`} onViewportEnter={() => setStep(i)} viewport={{ amount: 0.6, margin: '-20% 0px -30% 0px' }}>
                <span className="lg-step-n">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                {i === 0 ? (
                  <div className="lg-formats">
                    {FORMATS.map((f) => (
                      <span key={f}>{f}</span>
                    ))}
                  </div>
                ) : null}
                {i === 2 ? (
                  <span className="lg-sigchip">
                    <PenLine size={14} /> Your saved signature
                  </span>
                ) : null}
              </motion.article>
            ))}
          </div>
        </div>
        <FadeNote />
        <Reveal className="hm-center hm-center-row" y={12}>
          <MoreLink to="/agreements">Agreements & affidavits</MoreLink>
          <MoreLink to="/templates">Notice templates</MoreLink>
        </Reveal>
      </div>
    </section>
  );
}

/* ================================================================ Tattoo stencils */

/** A lotus in line art: petals as closed curves, drawn one after another. */
const PETALS = Array.from({ length: 7 }, (_, i) => {
  const a = -90 + (i - 3) * 26;
  return { a, len: i === 3 ? 150 : 132 - Math.abs(i - 3) * 8 };
});

function petalPath(len: number) {
  return `M0 0 C ${len * 0.32} ${-len * 0.22}, ${len * 0.82} ${-len * 0.16}, ${len} 0 C ${len * 0.82} ${len * 0.16}, ${len * 0.32} ${len * 0.22}, 0 0 Z`;
}

function TattooScene() {
  const { ref, t } = useSceneClock(9, 0.6);
  const draw = (j: number, total: number) => ph(t, 0.04 + (j / total) * 0.36, 0.12 + (j / total) * 0.36);
  const flip = ph(t, 0.5, 0.62);
  const ruler = ph(t, 0.66, 0.78);
  const total = PETALS.length + 4;
  return (
    <div ref={ref} className="tt-stage" aria-hidden>
      <Fit w={560} h={520}>
        <div className="tt">
          <div className="tt-paper" style={{ transform: `perspective(900px) rotateY(${flip * 180}deg)` }}>
            <div className="tt-face front">
              <svg viewBox="-200 -230 400 400" className="tt-art">
                <g fill="none" stroke="#2b1c5a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  {PETALS.map((pt, j) => (
                    <path key={j} d={petalPath(pt.len)} transform={`rotate(${pt.a})`} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw(j, total)} />
                  ))}
                  {PETALS.map((pt, j) => (
                    <path key={`v${j}`} d={`M10 0 L${pt.len * 0.78} 0`} transform={`rotate(${pt.a})`} strokeWidth="1.2" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw(j, total)} />
                  ))}
                  <path d="M-150 30 C -90 70, 90 70, 150 30" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw(PETALS.length, total)} />
                  <path d="M-120 56 C -60 96, 60 96, 120 56" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw(PETALS.length + 1, total)} />
                  <path d="M0 40 L0 150" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw(PETALS.length + 2, total)} />
                  <circle cx="0" cy="0" r="16" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw(PETALS.length + 3, total)} />
                </g>
              </svg>
              <span className="tt-tag">Lotus · 12 cm</span>
            </div>
            <div className="tt-face back">
              <svg viewBox="-200 -230 400 400" className="tt-art">
                <g fill="none" stroke="#3d2a85" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" transform="scale(-1 1)">
                  {PETALS.map((pt, j) => (
                    <path key={j} d={petalPath(pt.len)} transform={`rotate(${pt.a + 8})`} />
                  ))}
                  {PETALS.map((pt, j) => (
                    <path key={`v${j}`} d={`M10 0 L${pt.len * 0.78} 0`} transform={`rotate(${pt.a + 8})`} strokeWidth="1.2" />
                  ))}
                  <path d="M-150 30 C -90 70, 90 70, 150 50" />
                  <path d="M-120 56 C -60 96, 60 96, 120 70" />
                  <path d="M0 40 L-12 150" />
                  <circle cx="0" cy="0" r="16" />
                </g>
              </svg>
              <span className="tt-tag">Mirrored for transfer</span>
            </div>
          </div>
          <div className="tt-ruler" style={{ opacity: ruler, transform: `scaleX(${lerp(0.3, 1, ruler)})` }}>
            <span>12 cm, true to size</span>
          </div>
          <div className="tt-chips">
            <span className={t > 0.5 ? 'on' : ''}>
              <FlipHorizontal2 size={14} /> Mirror
            </span>
            <span className={t > 0.66 ? 'on' : ''}>
              <Ruler size={14} /> True size
            </span>
            <span className={t > 0.82 ? 'on' : ''}>
              <Contrast size={14} /> Darker for stencil paper
            </span>
          </div>
        </div>
      </Fit>
    </div>
  );
}

export function TattooFeature() {
  return (
    <section className="band band-dark hm-sec hm-tattoo" id="tattoo">
      <div className="container hm-split">
        <div>
          <Head
            eyebrow="Tattoo stencils"
            title={
              <>
                Stencils at your station, <em>mirrored and true to size.</em>
              </>
            }
            lead="Print a thermal stencil from a photo or a ready design. Set the size in centimetres, mirror it for transfer, and print darker on stencil paper."
          />
          <Checks items={['Ready designs and your own photos', 'Mirror, size and darkness in one place', 'Client sheets and paper settings in the app']} />
          <MoreLink to="/tattoos">See tattoo stencils</MoreLink>
        </div>
        <Reveal y={30} delay={0.08}>
          <TattooScene />
        </Reveal>
      </div>
    </section>
  );
}
