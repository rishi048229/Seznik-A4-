/**
 * Variation 2 · TEXT + PAGE IMAGE. The same markdown as variation 1, plus preview_page returns a PNG of the
 * A4 page (an MCP image result), which the host shows inline. Shown for an invoice and a label sheet.
 * Clicking the image opens the host's own image viewer.
 */
import { useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ImageIcon, X } from 'lucide-react';

import './ic2.css';
import { A4Page } from '../kit';
import { AiMsg, HostFrame, Md, Thinking, ToolCall, UserMsg, useHost, useStepper, type Beat, type HostKind } from './host';
import { ARGS, DOCS, RAW, APPROVE_URL, STUDIO_URL, type Block, type IcVariantProps } from './model';

const INV_INTRO: Block[] = [{ t: 'p', text: 'Here is **INV-0042** for Sharma Traders, made from this month\'s 3 bills (BL-0187, BL-0193, BL-0201).' }];
const INV_REST: Block[] = [
  {
    t: 'kv',
    rows: [
      ['Subtotal (3 items)', '₹36,000'],
      ['CGST 9% + SGST 9%', '₹6,480'],
      ['Total', '₹42,480'],
    ],
    strongLast: true,
  },
  { t: 'p', text: 'Want 2 copies on the A4 HD? You approve the print in Seznik first.' },
  {
    t: 'links',
    links: [
      { label: 'Open in Seznik Studio', href: STUDIO_URL },
      { label: 'Approve print in Seznik', href: APPROVE_URL },
    ],
  },
];
const LBL_INTRO: Block[] = [{ t: 'p', text: "Done: **24 labels**, 3 × 8 on one A4 sheet, with names, order numbers and PIN codes from today's orders." }];
const LBL_REST: Block[] = [
  { t: 'p', text: 'Use A4 label paper with 24 labels (70 × 37 mm). Print it like any page.' },
  { t: 'links', links: [{ label: 'Open in Seznik Studio', href: 'https://seznik.in/studio/d/lbl-0012' }] },
];

//                    0    1     2     3        4    5        6     7    8     9     10       11   12
const PLAN: Beat[] = [700, 1100, 1100, 'child', 900, 'child', 1600, 800, 1100, 1000, 'child', 900, 'child'];

type Img = 'inv' | 'lbl';

export default function IC2Image({ frame, reduced, demo }: IcVariantProps) {
  const kind: HostKind = frame === 'phone' ? 'phone' : 'desktop';
  const { step, advance, at } = useStepper(PLAN, { reduced, demo });
  const [zoom, setZoom] = useState<Img | null>(null);

  const overlay = (
    <AnimatePresence>
      {zoom && (
        <motion.div className="ic2-viewer" data-ic-modal onClick={() => setZoom(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="ic2-viewer-bar" onClick={(e) => e.stopPropagation()}>
            <span>{zoom === 'inv' ? 'INV-0042.png' : 'LBL-0012.png'} · from Seznik · preview_page</span>
            <button aria-label="Close image" onClick={() => setZoom(null)}>
              <X size={18} />
            </button>
          </div>
          <motion.div initial={{ scale: 0.94, y: 10 }} animate={{ scale: 1, y: 0 }} onClick={(e) => e.stopPropagation()}>
            <A4Page doc={zoom === 'inv' ? DOCS.invoice : DOCS.labels} width={kind === 'phone' ? 330 : 520} className="ic2-big" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
      <HostFrame kind={kind} reduced={reduced} title="Invoice and labels" scrollKey={step} overlay={overlay}>
        <UserMsg>Make a GST invoice for Sharma Traders from this month's bills and show me the page.</UserMsg>
        {step === 0 && <Thinking />}
        {at(1) && <ToolCall name="create_document" status={at(2) ? 'done' : 'running'} args={ARGS.create} raw={RAW.create} />}
        {at(2) && <ToolCall name="preview_page" status={at(3) ? 'done' : 'running'} args={ARGS.preview} raw={RAW.preview} />}
        {at(3) && (
          <AiMsg>
            <Md blocks={INV_INTRO} onDone={() => advance(3)} />
            {at(4) && <ToolImage which="inv" loaded={at(5)} onOpen={() => setZoom('inv')} />}
            {at(5) && <Md blocks={INV_REST} onDone={() => advance(5)} />}
          </AiMsg>
        )}
        {at(7) && <UserMsg>Also make shipping labels for today's 24 hamper orders.</UserMsg>}
        {step === 7 && <Thinking />}
        {at(8) && <ToolCall name="make_label_sheet" status={at(9) ? 'done' : 'running'} args={ARGS.labels} raw={RAW.labels} />}
        {at(9) && <ToolCall name="preview_page" status={at(10) ? 'done' : 'running'} args={ARGS.previewLabels} raw={RAW.previewLabels} />}
        {at(10) && (
          <AiMsg>
            <Md blocks={LBL_INTRO} onDone={() => advance(10)} />
            {at(11) && <ToolImage which="lbl" loaded={at(12)} onOpen={() => setZoom('lbl')} />}
            {at(12) && <Md blocks={LBL_REST} onDone={() => advance(12)} />}
          </AiMsg>
        )}
      </HostFrame>
    </MotionConfig>
  );
}

/** An image the tool returned, as a host shows it: a picture with rounded corners, click to view large. */
function ToolImage({ which, loaded, onOpen }: { which: Img; loaded: boolean; onOpen: () => void }) {
  const { kind } = useHost();
  const ready = loaded;
  const w = kind === 'phone' ? 230 : 290;
  const doc = which === 'inv' ? DOCS.invoice : DOCS.labels;
  return (
    <figure className="ic2-img">
      <button className="ic2-img-box" onClick={onOpen} disabled={!ready} aria-label={`View ${doc.code} large`} style={{ width: w + 28 }}>
        <AnimatePresence initial={false}>
          {!ready && (
            <motion.span className="ic2-shimmer" style={{ height: Math.round(w * 1.414) }} exit={{ opacity: 0 }}>
              <ImageIcon size={22} />
            </motion.span>
          )}
        </AnimatePresence>
        {ready && (
          <motion.span className="ic2-img-in" initial={{ opacity: 0, filter: 'blur(6px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 0.5 }}>
            <A4Page doc={doc} width={w} />
          </motion.span>
        )}
      </button>
      <figcaption>
        {doc.code}.png · page 1 of 1 · image from Seznik
      </figcaption>
    </figure>
  );
}
