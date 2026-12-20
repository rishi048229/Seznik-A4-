/**
 * Variation 1 · TEXT ONLY. Seznik's tools return well-written markdown and nothing else, so this is what
 * every host can show: chat apps render it rich, the terminal renders it as plain text. The print is
 * approved twice: the host's "Allow tool?" prompt, then the user's approval in the Seznik phone app.
 */
import { useState } from 'react';
import { MotionConfig } from 'motion/react';

import { AiMsg, HostFrame, HostPermission, Md, Thinking, ToolCall, UserMsg, useStepper, type Beat, type HostKind, type PermAnswer } from './host';
import { ARGS, BILLS_BLOCKS, PHONE_NAME, RAW, APPROVE_URL, STUDIO_URL, type Block, type IcVariantProps } from './model';

const PRINT_BLOCKS: Block[] = [
  { t: 'p', text: `Sent to **${PHONE_NAME}** as print job PJ-0193: INV-0042, 2 copies on the A4 HD.` },
  { t: 'p', text: '**One more step:** approve it in the Seznik notification on your phone. It prints right after.' },
  { t: 'links', links: [{ label: 'Approve print in Seznik', href: APPROVE_URL }] },
];

const DONE_BLOCKS: Block[] = [
  { t: 'p', text: 'Yes. **PJ-0193 printed**: 2 copies of INV-0042 on the A4 HD.' },
  { t: 'list', items: ['✓ Queued · 10:46', '✓ Phone received · 10:46', '✓ Printing · 2 of 2 pages', '✓ Done · 10:47'] },
];

const DENY_BLOCKS: Block[] = [
  { t: 'p', text: "Okay, I won't print. **INV-0042** is saved in your Seznik documents." },
  { t: 'links', links: [{ label: 'Open in Seznik Studio', href: STUDIO_URL }] },
];

const STATUS_RAW = 'PJ-0193: done. 2 of 2 pages printed on A4 HD at 10:47 (approved on the phone at 10:46).';

//                0    1     2     3        4       5     6        7     8    9     10
const PLAN: Beat[] = [700, 1100, 1100, 'child', 'gate', 1100, 'child', 1800, 900, 1000, 'child'];

export default function IC1Text({ frame, reduced, demo }: IcVariantProps) {
  const kind: HostKind = frame === 'panel' ? 'desktop' : frame;
  const { step, advance, at } = useStepper(PLAN, { reduced, demo });
  const [answer, setAnswer] = useState<PermAnswer | null>(null);
  const shown = answer ?? (step > 4 ? 'once' : null);
  const denied = shown === 'deny';

  const onAnswer = (a: PermAnswer) => {
    setAnswer(a);
    if (a !== 'deny') advance(4);
  };

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
      <HostFrame kind={kind} reduced={reduced} title="Sharma Traders invoice" scrollKey={`${step}-${shown}`}>
        <UserMsg>Find this month's bills for Sharma Traders, make a GST invoice from them and print 2 copies.</UserMsg>
        {step === 0 && <Thinking />}
        {at(1) && <ToolCall name="search_documents" status={at(2) ? 'done' : 'running'} args={ARGS.search} raw={RAW.search} />}
        {at(2) && <ToolCall name="create_document" status={at(3) ? 'done' : 'running'} args={ARGS.create} raw={RAW.create} open={kind === 'editor'} />}
        {at(3) && (
          <AiMsg>
            <Md blocks={BILLS_BLOCKS} onDone={() => advance(3)} />
          </AiMsg>
        )}
        {at(4) && <HostPermission tool="print_document" answer={shown} onAnswer={onAnswer} detail="Seznik will send 2 copies of INV-0042 to your phone. You approve it there too." />}
        {denied && (
          <AiMsg>
            <Md blocks={DENY_BLOCKS} />
          </AiMsg>
        )}
        {!denied && at(5) && <ToolCall name="print_document" status={at(6) ? 'done' : 'running'} args={ARGS.print} raw={RAW.print} />}
        {!denied && at(6) && (
          <AiMsg>
            <Md blocks={PRINT_BLOCKS} onDone={() => advance(6)} />
          </AiMsg>
        )}
        {!denied && at(8) && <UserMsg>Approved it on my phone. Did it print?</UserMsg>}
        {!denied && step === 8 && <Thinking />}
        {!denied && at(9) && <ToolCall name="printer_status" status={at(10) ? 'done' : 'running'} args={{ job: 'PJ-0193' }} raw={STATUS_RAW} />}
        {!denied && at(10) && (
          <AiMsg>
            <Md blocks={DONE_BLOCKS} onDone={() => advance(10)} />
          </AiMsg>
        )}
      </HostFrame>
    </MotionConfig>
  );
}
