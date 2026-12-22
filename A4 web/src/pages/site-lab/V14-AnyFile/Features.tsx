import {
  ArrowRight,
  Baby,
  Bluetooth,
  Briefcase,
  Check,
  Cloud,
  Crown,
  FileText,
  Heart,
  Highlighter,
  KeyRound,
  Layers,
  Minus,
  PenLine,
  PenTool,
  Plug,
  Printer as PrinterIcon,
  RotateCw,
  Smartphone,
  Sparkles,
  Stamp,
  Type,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';

import { CONVERTER_LIST } from '../a4kit/content';
import { Browser, FILE_INFO, FileIcon, Phone } from '../a4kit/devices';
import { Assistant, ConverterApp, Looping, PdfEditor, RemoteQueue, TemplatesGallery } from '../a4kit/screens';
import { Cta, Head, Item, PaperNote, Reveal, Stagger, TemplateCarousel, type Go } from './parts';

type Kind = 'word' | 'md' | 'image' | 'scan';

const JUMP = [
  ['converters', 'Converters'],
  ['pdf', 'PDF editor'],
  ['canvas', 'Canvas & templates'],
  ['tools', 'Ready-made tools'],
  ['anywhere', 'Sync & print anywhere'],
  ['ai', 'AI & MCP'],
  ['plans', 'Free vs Plus'],
] as const;

const TOOL_GROUPS: { title: string; icon: LucideIcon; tone: string; tools: string[] }[] = [
  { title: 'Kids & study', icon: Baby, tone: 'sky', tools: ['Kids worksheets', 'Study sheets', 'Name stickers', 'Charts', 'Colouring pages', 'Ruled & graph paper'] },
  { title: 'Agreements & letters', icon: Briefcase, tone: 'sun', tools: ['Rent agreement', 'Affidavit', 'NOC', 'Vehicle sale', 'Leave letter', 'All formats'] },
  { title: 'Personal', icon: Heart, tone: 'lilac', tools: ['Resume', 'Marriage biodata', 'ID & passport photos', 'Cards & invites'] },
  { title: 'Print & design', icon: FileText, tone: 'mint', tools: ['PDF & photos', 'Big poster', 'Collage', 'Labels', 'Notes & QR', 'Tattoo stencils'] },
  { title: 'Office & shop', icon: PrinterIcon, tone: 'peach', tools: ['Visiting card', 'Certificate', 'Rent receipt', 'Salary slip', 'Shop kit', 'GST bills'] },
];

const COMPARE: [string, string | boolean, string | boolean][] = [
  ['Word, Markdown, Image, Scan → PDF', 'Limited use', 'Very high limits'],
  ['PDF editor: highlight, sign, stamp', 'Limited use', 'Very high limits'],
  ['Canvas designer', true, true],
  ['Free templates and ready-made tools', true, true],
  ['Premium templates in every section', false, true],
  ['Print to your A4 over Bluetooth', true, true],
  ['Cloud sync, phone ⇄ website', false, true],
  ['Print from anywhere through your phone', false, true],
];

function ConverterTabs() {
  const [kind, setKind] = useState<Kind>('word');
  return (
    <div className="v14-ctabs">
      <div className="v14-ctabs-list" role="tablist" aria-label="Converter">
        {CONVERTER_LIST.map((c) => (
          <button key={c.kind} type="button" role="tab" aria-selected={kind === c.kind} className={kind === c.kind ? 'on' : ''} onClick={() => setKind(c.kind)}>
            <FileIcon kind={c.kind} />
            <span>
              <b>{c.title}</b>
              <small>{c.body}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="v14-ctabs-phone">
        <Phone>
          <Looping ms={7000} still={0.6}>
            {(t) => <ConverterApp key={kind} t={t} kind={kind} />}
          </Looping>
        </Phone>
        <span className="v14-tag">
          <FileText size={14} aria-hidden /> {FILE_INFO[kind].name}
        </span>
      </div>
    </div>
  );
}

export function FeaturesPage({ go }: { go: Go }) {
  return (
    <>
      <section className="v14-phero">
        <div className="v14-hero-bg" aria-hidden />
        <div className="v14-wrap">
          <Reveal>
            <span className="v14-pill">
              <i /> Features
            </span>
          </Reveal>
          <Reveal delay={0.05}>
            <h1 className="v14-h1 v14-h1-page">
              Everything between <span className="g">a file and a page.</span>
            </h1>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="v14-hero-lead">Convert, edit, design and print. The same tools on the phone app and the web Studio, joined by your Seznik account.</p>
          </Reveal>
          <Reveal delay={0.15} className="v14-jump">
            {JUMP.map(([id, label]) => (
              <a key={id} href={`#${id}`} onClick={(e) => {
                e.preventDefault();
                document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}>
                {label}
              </a>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="v14-sec" id="converters">
        <div className="v14-wrap">
          <Head kicker="Converters" tone="blue" title="Pick a file. Get a PDF that prints right." lead="Every converter makes an A4 PDF you can edit, save or print. Tap a converter to watch it on the phone." />
          <ConverterTabs />
        </div>
      </section>

      <section className="v14-sec v14-sec-alt" id="pdf">
        <div className="v14-wrap">
          <Head kicker="PDF editor" tone="violet" title="Highlight, sign, stamp, print." center />
          <Reveal y={40} className="v14-wide-shot">
            <Browser url="seznik.in/studio/pdf" className="v14-shadow">
              <Looping ms={9000} still={0.78}>
                {(t) => <PdfEditor t={t} />}
              </Looping>
            </Browser>
          </Reveal>
          <Stagger className="v14-toolrow">
            {[
              [Highlighter, 'Highlight'],
              [PenLine, 'Signature'],
              [Stamp, 'Stamps'],
              [Type, 'Text boxes'],
              [Layers, 'Reorder pages'],
              [RotateCw, 'Rotate'],
              [PrinterIcon, 'Print'],
            ].map(([Ic, label]) => {
              const I = Ic as LucideIcon;
              return (
                <Item key={label as string} className="v14-toolchip">
                  <I size={16} aria-hidden /> {label as string}
                </Item>
              );
            })}
          </Stagger>
        </div>
      </section>

      <section className="v14-sec" id="canvas">
        <div className="v14-wrap">
          <Head
            kicker="Canvas & templates"
            tone="orange"
            title={
              <>
                Templates for what people <em>really</em> print.
              </>
            }
            lead="Every section has templates: kids, study, legal and office, personal, tattoo. Premium ones come with Plus. Preview any of them before you start."
          />
          <Reveal y={40} className="v14-wide-shot">
            <Browser url="seznik.in/studio/templates" className="v14-shadow">
              <Looping ms={14000} still={0.6} className="v14-tpl-loop">
                {(t) => <TemplatesGallery t={t} />}
              </Looping>
            </Browser>
          </Reveal>
          <TemplateCarousel />
        </div>
      </section>

      <section className="v14-sec v14-sec-alt" id="tools">
        <div className="v14-wrap">
          <Head kicker="Ready-made tools" tone="teal" title="Fill a short form. Watch the page build." lead="The same groups as the phone app. Every tool prints a full A4 page or saves a PDF." center />
          <Stagger className="v14-groups">
            {TOOL_GROUPS.map((g) => (
              <Item key={g.title} className={`v14-group v14-tone-${g.tone}`}>
                <span className="v14-group-ic">
                  <g.icon size={20} aria-hidden />
                </span>
                <h3>{g.title}</h3>
                <ul>
                  {g.tools.map((t) => (
                    <li key={t}>
                      {t === 'Tattoo stencils' ? <PenTool size={13} aria-hidden /> : <Check size={13} aria-hidden />} {t}
                    </li>
                  ))}
                </ul>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="v14-sec" id="anywhere">
        <div className="v14-wrap v14-split">
          <div>
            <Head kicker="Sync & print anywhere" tone="blue" title="Your pages follow you." lead="Sign in and your designs, PDFs and settings sync between the phone app and the website. Send a page from anywhere; the phone next to the printer prints it." />
            <Stagger className="v14-ai-points light">
              <Item className="v14-ai-point">
                <Cloud size={18} aria-hidden />
                <span>
                  <b>Cloud sync</b>
                  <small>Phone and website stay up to date, live. Plus.</small>
                </span>
              </Item>
              <Item className="v14-ai-point">
                <Smartphone size={18} aria-hidden />
                <span>
                  <b>Print from anywhere</b>
                  <small>Make it on the web, print it at the shop. Plus.</small>
                </span>
              </Item>
              <Item className="v14-ai-point">
                <Bluetooth size={18} aria-hidden />
                <span>
                  <b>Direct from the browser</b>
                  <small>Chrome or Edge on a computer can talk to the printer.</small>
                </span>
              </Item>
            </Stagger>
          </div>
          <Reveal y={40} className="v14-phone-solo">
            <Phone>
              <Looping ms={8000} still={0.8}>
                {(t) => <RemoteQueue t={t} />}
              </Looping>
            </Phone>
          </Reveal>
        </div>
      </section>

      <section className="v14-sec v14-sec-dark" id="ai">
        <div className="v14-wrap v14-split v14-split-rev">
          <Reveal y={40} className="v14-phone-solo">
            <Phone>
              <Looping ms={9000} still={0.7}>
                {(t) => <Assistant t={t} provider="Gemini" />}
              </Looping>
            </Phone>
          </Reveal>
          <div>
            <Head kicker="AI & MCP" tone="green" title="Your own AI, inside Seznik." lead="The Assistant works with your own Claude, Gemini or ChatGPT key, in the app and on the website. Or connect an AI app to Seznik over MCP, and it can make, edit and print pages for you." />
            <Stagger className="v14-ai-points">
              <Item className="v14-ai-point">
                <KeyRound size={18} aria-hidden />
                <span>
                  <b>Your key, your account</b>
                  <small>Paste a key once. Chat in the app or on the web.</small>
                </span>
              </Item>
              <Item className="v14-ai-point">
                <Plug size={18} aria-hidden />
                <span>
                  <b>MCP connector</b>
                  <small>One prompt sets it up. Sign in first.</small>
                </span>
              </Item>
              <Item className="v14-ai-point">
                <Sparkles size={18} aria-hidden />
                <span>
                  <b>Straight to paper</b>
                  <small>Ask for a page, check it, print it.</small>
                </span>
              </Item>
            </Stagger>
          </div>
        </div>
      </section>

      <section className="v14-sec v14-sec-alt" id="plans">
        <div className="v14-wrap">
          <Head kicker="Free vs Plus" tone="green" title="What you get on each plan." lead="Plus price: coming soon." center />
          <Reveal className="v14-compare">
            <table>
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  <th scope="col">Free</th>
                  <th scope="col">
                    <span className="v14-plus">
                      <Crown size={12} aria-hidden /> Plus
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([f, a, b]) => (
                  <tr key={f}>
                    <th scope="row">{f}</th>
                    {[a, b].map((v, i) => (
                      <td key={i}>{v === true ? <Check size={17} aria-label="Included" className="yes" /> : v === false ? <Minus size={17} aria-label="Not included" className="no" /> : <span className={i ? 'hi' : ''}>{v}</span>}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
          <PaperNote />
          <Reveal className="v14-center">
            <button type="button" className="v14-btn v14-btn-dark v14-btn-lg" onClick={() => go('printers')}>
              Now meet the printer <ArrowRight size={18} aria-hidden />
            </button>
          </Reveal>
        </div>
      </section>
      <Cta go={go} />
    </>
  );
}
