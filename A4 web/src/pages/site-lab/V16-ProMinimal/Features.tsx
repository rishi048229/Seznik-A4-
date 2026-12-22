/** V16 features: one bento of live screens, then Free vs Plus. */
import { Check, Minus } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { CONVERTER_LIST } from '../a4kit/content';
import { EASE } from '../a4kit/core';
import { Browser, FileIcon, Phone, Printer } from '../a4kit/devices';
import { Assistant, CanvasEditor, Looping, PdfEditor, RemoteQueue, TemplatesGallery, WebSend } from '../a4kit/screens';
import { Cta, Head, PaperLine, Reveal, type Go } from './parts';

const FORMATS: { name: string; plus?: boolean }[] = [
  { name: 'Worksheets' },
  { name: 'Study sheets' },
  { name: 'Labels' },
  { name: 'Tattoo stencils' },
  { name: 'Agreements' },
  { name: 'Affidavits' },
  { name: 'ID photos' },
  { name: 'Notices' },
  { name: 'Resumes', plus: true },
  { name: 'Marriage biodata', plus: true },
  { name: 'Certificates', plus: true },
  { name: 'Posters', plus: true },
  { name: 'GST bills' },
];

const ROWS: [string, string | boolean, string | boolean][] = [
  ['Converters: Word, Markdown, Image, Scan → PDF', 'Limited', 'Very high limits'],
  ['PDF editor', 'Limited', 'Very high limits'],
  ['Canvas designer', true, true],
  ['Free templates and ready formats', true, true],
  ['Premium templates in every section', false, true],
  ['Print over Bluetooth', true, true],
  ['Cloud sync, phone and website', false, true],
  ['Print from anywhere', false, true],
  ['Assistant on your own AI key', true, true],
];

export function FeaturesPage({ go }: { go: Go }) {
  const reduce = useReducedMotion();
  return (
    <>
      <section className="v16-phero">
        <div className="v16-wrap">
          <motion.span className="v16-eyebrow" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}>
            Features
          </motion.span>
          <motion.h1 className="v16-h1" initial={reduce ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, ease: EASE }}>
            All of it.
            <br />
            <span className="g">In one app.</span>
          </motion.h1>
          <motion.p className="v16-lead" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.15, ease: EASE }}>
            Canvas, a PDF editor and converters, with templates for every desk. On your phone and on the website.
          </motion.p>
        </div>
      </section>

      <section className="v16-sec" style={{ paddingTop: 0 }}>
        <div className="v16-wrap v16-bento">
          <Reveal className="v16-tile w6">
            <div className="v16-tile-split">
              <div>
                <span className="v16-tile-k">Canvas</span>
                <h3 className="v16-tile-t">Design on a real A4 page.</h3>
                <p className="v16-tile-b">Posters, certificates, worksheets, resumes and biodata. Text, shapes, photos and QR codes at true size, then print or save a PDF.</p>
              </div>
              <div className="v16-tile-vis">
                <Browser url="seznik.in/studio/canvas">
                  <Looping ms={9500} still={0.8}>
                    {(t) => <CanvasEditor t={t} />}
                  </Looping>
                </Browser>
              </div>
            </div>
          </Reveal>

          <Reveal className="v16-tile w4 is-dark">
            <span className="v16-tile-k">PDF editor</span>
            <h3 className="v16-tile-t">Highlight. Sign. Stamp.</h3>
            <p className="v16-tile-b">Mark the clause, fill the blanks, sign and stamp. Then print from the same screen.</p>
            <div className="v16-tile-vis">
              <Browser url="seznik.in/studio/pdf" dark>
                <Looping ms={9000} still={0.85}>
                  {(t) => <PdfEditor t={t} />}
                </Looping>
              </Browser>
            </div>
          </Reveal>

          <Reveal className="v16-tile w2" delay={0.06}>
            <span className="v16-tile-k">Your AI</span>
            <h3 className="v16-tile-t">Ask for a page.</h3>
            <p className="v16-tile-b">On your own Claude, Gemini or ChatGPT key.</p>
            <div className="v16-tile-vis is-phone">
              <Phone>
                <Looping ms={9000} still={0.7}>
                  {(t) => <Assistant t={t} provider="ChatGPT" />}
                </Looping>
              </Phone>
            </div>
          </Reveal>

          <Reveal className="v16-tile w3">
            <span className="v16-tile-k">Converters</span>
            <h3 className="v16-tile-t">Any file in. A4 out.</h3>
            <div className="v16-convs">
              {CONVERTER_LIST.map((c) => (
                <div key={c.kind} className="v16-conv">
                  <FileIcon kind={c.kind} />
                  <span>
                    <b>{c.title}</b>
                    <small>{c.body}</small>
                  </span>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal className="v16-tile w3" delay={0.06}>
            <span className="v16-tile-k">Templates</span>
            <h3 className="v16-tile-t">Something for every desk.</h3>
            <p className="v16-tile-b">Free templates for everyone. Premium ones, marked Plus, in every section.</p>
            <div className="v16-chips">
              {FORMATS.map((f) => (
                <span key={f.name} className={f.plus ? 'is-plus' : ''}>
                  {f.name}
                  {f.plus ? ' · Plus' : ''}
                </span>
              ))}
            </div>
          </Reveal>

          <Reveal className="v16-tile w6">
            <div className="v16-tile-split">
              <div>
                <span className="v16-tile-k">Template gallery</span>
                <h3 className="v16-tile-t">Preview before you pick.</h3>
                <p className="v16-tile-b">Browse by section, open a preview, and start editing in one tap.</p>
              </div>
              <div className="v16-tile-vis">
                <Browser url="seznik.in/studio/templates">
                  <Looping ms={8000} still={0.06}>
                    {(t) => <TemplatesGallery t={t} />}
                  </Looping>
                </Browser>
              </div>
            </div>
          </Reveal>

          <Reveal className="v16-tile w4">
            <span className="v16-tile-k">Sync · Plus</span>
            <h3 className="v16-tile-t">Write it here. Print it there.</h3>
            <p className="v16-tile-b">Phone and website share your documents. Send from any browser; the phone beside the printer prints.</p>
            <div className="v16-tile-vis">
              <Browser url="seznik.in/studio">
                <Looping ms={8000} still={0.5}>
                  {(t) => <WebSend t={t} />}
                </Looping>
              </Browser>
            </div>
          </Reveal>

          <Reveal className="v16-tile w2" delay={0.06}>
            <span className="v16-tile-k">Print queue</span>
            <h3 className="v16-tile-t">It just prints.</h3>
            <div className="v16-tile-vis is-phone">
              <Phone>
                <Looping ms={8000} still={0.8}>
                  {(t) => <RemoteQueue t={t} />}
                </Looping>
              </Phone>
            </div>
          </Reveal>

          <Reveal className="v16-tile w3 is-dark">
            <span className="v16-tile-k">MCP</span>
            <h3 className="v16-tile-t">Connect any AI app.</h3>
            <p className="v16-tile-b">AI apps connect to Seznik over MCP to make, edit and print pages.</p>
            <div className="v16-term" aria-hidden>
              <div>
                <b>seznik</b>make document · leave letter
              </div>
              <div>
                <b>seznik</b>print · A4 Lite
              </div>
              <div className="ok">✓ printed</div>
            </div>
          </Reveal>

          <Reveal className="v16-tile w3" delay={0.06}>
            <span className="v16-tile-k">Print</span>
            <h3 className="v16-tile-t">Straight to your A4.</h3>
            <p className="v16-tile-b">Over Bluetooth from the app, or from Chrome and Edge on a computer.</p>
            <div className="v16-tile-vis" style={{ paddingBottom: '34%' }}>
              <Looping ms={6000} still={0.85}>
                {(t) => <Printer model="lite" doc="worksheet" p={Math.min(0.62, t * 0.8)} busy={t < 0.78} />}
              </Looping>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="v16-sec v16-gray">
        <div className="v16-wrap">
          <Head eyebrow="Free and Plus" title="Choose how much you print." lead="Plus pricing will be announced soon." center />
          <Reveal className="v16-compare">
            <table>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="v16-sr">Feature</span>
                  </th>
                  <th scope="col">Free</th>
                  <th scope="col">Plus</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map(([f, a, b]) => (
                  <tr key={f}>
                    <th scope="row">{f}</th>
                    {[a, b].map((v, i) => (
                      <td key={i}>{typeof v === 'string' ? v : v ? <Check size={18} aria-label="Included" /> : <Minus size={18} aria-label="Not included" />}</td>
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
          <PaperLine />
        </div>
      </section>
      <Cta go={go} />
    </>
  );
}
