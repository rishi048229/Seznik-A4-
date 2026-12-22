/** V15 features: every tool, told through the people who use it. */
import { Check, Crown, Highlighter, Minus, PenLine, Stamp, Type } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';

import { CONVERTER_LIST, PERSONAS } from '../a4kit/content';
import { EASE } from '../a4kit/core';
import { Browser, FILE_DOC, FileIcon, Phone } from '../a4kit/devices';
import { Doc, type DocKind } from '../a4kit/docs';
import { Assistant, ConverterApp, Looping, PdfEditor, RemoteQueue, TemplatesGallery, WebSend } from '../a4kit/screens';
import { Figure, type FigureId } from './figures';
import { Cta, Item, PaperNote, Reveal, Rubric, Stagger, toneStyle, type Go } from './parts';

interface Format {
  kind: DocKind;
  name: string;
  note: string;
  users: FigureId[];
  plus?: boolean;
}

const FORMATS: Format[] = [
  { kind: 'worksheet', name: 'Worksheets', note: 'Tracing, maths, colouring', users: ['kids', 'teachers'] },
  { kind: 'tables', name: 'Times tables', note: 'For the study wall', users: ['kids', 'teachers'] },
  { kind: 'study', name: 'Study sheets', note: 'Revision on one page', users: ['students', 'teachers'] },
  { kind: 'notes', name: 'Notes from Markdown', note: 'Headings, lists, code', users: ['students'] },
  { kind: 'certificate', name: 'Certificates', note: 'Prize day, workshops', users: ['teachers', 'government'], plus: true },
  { kind: 'poster', name: 'Posters', note: 'Events, offers, notices', users: ['students', 'shops', 'teachers'], plus: true },
  { kind: 'affidavit', name: 'Affidavits', note: 'Ready format', users: ['advocates', 'home'] },
  { kind: 'agreement', name: 'Agreements', note: 'Rent, sale, service', users: ['advocates', 'home'] },
  { kind: 'notice', name: 'Notices', note: 'Office and public', users: ['government', 'police', 'advocates'] },
  { kind: 'scan', name: 'Scanned forms', note: 'Scan → PDF copies', users: ['government', 'police'] },
  { kind: 'letter', name: 'Letters', note: 'Word → PDF', users: ['government', 'teachers', 'home'] },
  { kind: 'idphotos', name: 'ID photos', note: '8 on one sheet', users: ['police', 'home', 'students'] },
  { kind: 'resume', name: 'Resumes', note: 'Clean, one page', users: ['students', 'home'], plus: true },
  { kind: 'biodata', name: 'Marriage biodata', note: 'With photo', users: ['home'], plus: true },
  { kind: 'labels', name: 'Labels', note: 'Names, prices, files', users: ['kids', 'shops', 'government'] },
  { kind: 'stencil', name: 'Tattoo stencils', note: 'Mirrored, true size', users: ['tattoo'] },
  { kind: 'bill', name: 'GST bills', note: 'When a customer asks', users: ['shops'] },
];

const WHO: FigureId[] = ['kids', 'students', 'teachers', 'advocates', 'government', 'police', 'shops', 'tattoo', 'home'];

export function FeaturesPage({ go }: { go: Go }) {
  return (
    <>
      <PageHero />
      <Formats />
      <Converters />
      <Editor />
      <CanvasSec />
      <Anywhere />
      <Ai />
      <Compare />
      <Cta go={go} />
    </>
  );
}

function PageHero() {
  const reduce = useReducedMotion();
  return (
    <section className="v15-phero">
      <div className="v15-wrap">
        <motion.span className="v15-hero-k" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
          Features
        </motion.span>
        <motion.h1 className="v15-h1 is-page" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE }}>
          Every tool, <em>and who it is for.</em>
        </motion.h1>
        <motion.p className="v15-hero-lead" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15, ease: EASE }}>
          Seznik A4 is three tools most people use every day (Canvas, the PDF editor and the converters) and a shelf of ready formats for the rest. Here is all of it, with the people who use it.
        </motion.p>
        <nav className="v15-jump" aria-label="On this page">
          {[
            ['#formats', 'Formats'],
            ['#converters', 'Converters'],
            ['#editor', 'PDF editor'],
            ['#canvas', 'Canvas'],
            ['#anywhere', 'Phone & web'],
            ['#ai', 'AI & MCP'],
            ['#compare', 'Free & Plus'],
          ].map(([h, l]) => (
            <a key={h} href={h}>
              {l}
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}

function Formats() {
  const [who, setWho] = useState<FigureId | 'all'>('all');
  const shown = FORMATS.filter((f) => who === 'all' || f.users.includes(who));
  return (
    <section className="v15-sec" id="formats">
      <div className="v15-wrap">
        <Rubric no="I" label="Ready formats" title={<>Pick who you are. <em>See what you will print.</em></>} lead="Each format opens in the app or the Studio, ready to fill in. The ones marked Plus are premium templates." />
        <div className="v15-who" role="tablist" aria-label="Filter by who you are">
          <button type="button" role="tab" aria-selected={who === 'all'} className={who === 'all' ? 'is-on' : ''} onClick={() => setWho('all')}>
            Everyone
          </button>
          {WHO.map((id) => {
            const p = PERSONAS.find((x) => x.id === id)!;
            return (
              <button key={id} type="button" role="tab" aria-selected={who === id} className={who === id ? 'is-on' : ''} style={toneStyle(id)} onClick={() => setWho(id)}>
                <span className="v15-who-fig" aria-hidden>
                  <Figure id={id} />
                </span>
                {p.short}
              </button>
            );
          })}
        </div>
        <motion.div layout className="v15-formats">
          {shown.map((f) => (
            <motion.div layout key={f.kind} className="v15-format" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35, ease: EASE }}>
              <div className="v15-format-doc">
                <Doc kind={f.kind} />
                {f.plus ? (
                  <span className="v15-plus">
                    <Crown size={11} aria-hidden /> Plus
                  </span>
                ) : null}
              </div>
              <b>{f.name}</b>
              <small>{f.note}</small>
              <span className="v15-format-users" aria-hidden>
                {f.users.map((u) => (
                  <i key={u} style={toneStyle(u)} />
                ))}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function Converters() {
  const [k, setK] = useState(0);
  const c = CONVERTER_LIST[k];
  return (
    <section className="v15-sec v15-sec-tint" id="converters">
      <div className="v15-wrap v15-split">
        <div>
          <Rubric no="II" label="Converters" title={<>Any file in. <em>A clean A4 page out.</em></>} lead="Used most by offices, students and advocates. Free with limited use; very high limits with Plus." />
          <div className="v15-conv" role="tablist" aria-label="Converters">
            {CONVERTER_LIST.map((x, i) => (
              <button key={x.kind} type="button" role="tab" aria-selected={i === k} className={i === k ? 'is-on' : ''} onClick={() => setK(i)}>
                <FileIcon kind={x.kind} className="v15-conv-ic" />
                <span>
                  <b>{x.title}</b>
                  <small>{x.body}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
        <Reveal className="v15-split-vis">
          <div className="v15-conv-stage">
            <div className="v15-conv-phone">
              <Phone>
                <Looping ms={8000} still={0.9} key={c.kind}>
                  {(t) => <ConverterApp t={t} kind={c.kind} />}
                </Looping>
              </Phone>
            </div>
            <div className="v15-conv-out" aria-hidden>
              <FileIcon kind={c.kind} name />
              <span className="v15-conv-arrow">→</span>
              <div className="v15-conv-page">
                <Doc kind={FILE_DOC[c.kind]} />
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Editor() {
  return (
    <section className="v15-sec" id="editor">
      <div className="v15-wrap">
        <Rubric no="III" label="PDF editor" title={<>Highlight it. Sign it. <em>Stamp it.</em></>} lead="The advocate’s favourite, and the government office’s too. Open a PDF, mark it up and print it in the same place." />
        <div className="v15-editor">
          <Reveal className="v15-editor-screen">
            <Browser url="seznik.in/studio/pdf">
              <Looping ms={9000} still={0.85}>
                {(t) => <PdfEditor t={t} />}
              </Looping>
            </Browser>
          </Reveal>
          <Stagger className="v15-editor-tools">
            {[
              { icon: Highlighter, t: 'Highlight', b: 'Mark the clause that matters.' },
              { icon: Type, t: 'Add text', b: 'Fill blanks, dates and names.' },
              { icon: PenLine, t: 'Sign', b: 'Draw your signature once, reuse it.' },
              { icon: Stamp, t: 'Stamp', b: 'Your office or chamber stamp.' },
            ].map((x) => (
              <Item key={x.t} className="v15-editor-tool">
                <x.icon size={20} aria-hidden />
                <b>{x.t}</b>
                <small>{x.b}</small>
              </Item>
            ))}
          </Stagger>
        </div>
      </div>
    </section>
  );
}

function CanvasSec() {
  return (
    <section className="v15-sec v15-sec-tint" id="canvas">
      <div className="v15-wrap v15-split is-rev">
        <div>
          <Rubric no="IV" label="Canvas & templates" title={<>A real A4 page <em>to design on.</em></>} lead="Posters for the school fair, certificates for prize day, a resume, a biodata, a flash sheet for the studio. Start from a template or a blank page." />
          <ul className="v15-ticks">
            <li>
              <Check size={16} aria-hidden /> Free templates for everyone
            </li>
            <li>
              <Check size={16} aria-hidden /> Premium templates in every section with Plus
            </li>
            <li>
              <Check size={16} aria-hidden /> Text, shapes, photos and QR codes
            </li>
            <li>
              <Check size={16} aria-hidden /> Print at true A4 size, or save a PDF
            </li>
          </ul>
        </div>
        <Reveal className="v15-split-vis">
          <Browser url="seznik.in/studio/templates">
            <Looping ms={8000} still={0.06}>
              {(t) => <TemplatesGallery t={t} />}
            </Looping>
          </Browser>
        </Reveal>
      </div>
    </section>
  );
}

function Anywhere() {
  return (
    <section className="v15-sec" id="anywhere">
      <div className="v15-wrap">
        <Rubric no="V" label="Phone & website" title={<>Write it at the office. <em>Print it at home.</em></>} lead="The website and the app share your documents. With Plus, send a page from any browser and the phone beside your printer prints it." />
        <div className="v15-anywhere">
          <Reveal className="v15-anywhere-web">
            <Browser url="seznik.in/studio">
              <Looping ms={8000} still={0.5}>
                {(t) => <WebSend t={t} />}
              </Looping>
            </Browser>
          </Reveal>
          <Reveal className="v15-anywhere-phone" delay={0.1}>
            <Phone>
              <Looping ms={8000} still={0.8}>
                {(t) => <RemoteQueue t={t} />}
              </Looping>
            </Phone>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Ai() {
  return (
    <section className="v15-sec v15-sec-tint" id="ai">
      <div className="v15-wrap v15-split">
        <div>
          <Rubric no="VI" label="AI & MCP" title={<>Ask in plain words. <em>Get a page.</em></>} lead="The Seznik Assistant runs on your own Claude, Gemini or ChatGPT key, in the app and on the website. AI apps can also connect to Seznik over MCP to make, edit and print pages." />
          <div className="v15-mcp" aria-hidden>
            <span className="v15-mcp-k">AI app · Seznik MCP</span>
            <p>
              <b>you</b> Make a leave letter for Monday and print it.
            </p>
            <p>
              <b>seznik</b> make document · leave letter
            </p>
            <p>
              <b>seznik</b> print · A4 Lite
            </p>
            <span className="v15-mcp-ok">
              <Check size={12} /> printed
            </span>
          </div>
        </div>
        <Reveal className="v15-split-vis v15-ai-phone">
          <Phone>
            <Looping ms={9000} still={0.7}>
              {(t) => <Assistant t={t} provider="Gemini" />}
            </Looping>
          </Phone>
        </Reveal>
      </div>
    </section>
  );
}

const ROWS: [string, string | boolean, string | boolean][] = [
  ['Word, Markdown, Image and Scan → PDF', 'Limited use', 'Very high limits'],
  ['PDF editor: highlight, text, sign, stamp', 'Limited use', 'Very high limits'],
  ['Canvas designer', true, true],
  ['Free templates and ready formats', true, true],
  ['Premium templates in every section', false, true],
  ['Print to your A4 over Bluetooth', true, true],
  ['Cloud sync between phone and website', false, true],
  ['Print from anywhere through your phone', false, true],
  ['Assistant on your own AI key', true, true],
];

function Compare() {
  return (
    <section className="v15-sec" id="compare">
      <div className="v15-wrap">
        <Rubric no="VII" label="Free & Plus" title={<>Start free. <em>Upgrade when it is daily.</em></>} lead="Plus pricing will be announced soon." center />
        <Reveal className="v15-compare">
          <table>
            <thead>
              <tr>
                <th scope="col">
                  <span className="v15-sr">Feature</span>
                </th>
                <th scope="col">Free</th>
                <th scope="col">
                  <Crown size={14} aria-hidden /> Plus
                </th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([f, a, b]) => (
                <tr key={f}>
                  <th scope="row">{f}</th>
                  {[a, b].map((v, i) => (
                    <td key={i}>{typeof v === 'string' ? v : v ? <Check size={17} aria-label="Included" /> : <Minus size={17} aria-label="Not included" />}</td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Price</th>
                <td>₹0</td>
                <td>Price soon</td>
              </tr>
            </tfoot>
          </table>
        </Reveal>
        <PaperNote />
      </div>
    </section>
  );
}
