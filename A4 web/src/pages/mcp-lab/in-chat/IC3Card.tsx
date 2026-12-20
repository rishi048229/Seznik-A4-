/**
 * Variation 3 · INLINE SEZNIK CARD (MCP App). Tool results render as small interactive Seznik widgets in
 * the chat, in the V1 Workspace style: a label-sheet card (earlier turn), a "Found 3 bills" card and the
 * invoice card with copies, printer, Approve / Edit / Cancel and live print status.
 * Two locks: the host's own "Allow Seznik to use print_document?" AND our in-card Approve. Nothing prints
 * until both said yes.
 */
import { useState } from 'react';
import { MotionConfig } from 'motion/react';

import { AiMsg, AppEmbed, HostFrame, HostPermission, Md, Thinking, ToolCall, UserMsg, useAfter, useStepper, type Beat, type HostKind, type PermAnswer } from './host';
import { BillsCard, InvoiceCard, LabelCard, usePrintJob, type CardPhase, type LockState } from './widgets';
import { ARGS, INITIAL_LINES, RAW, type Block, type IcVariantProps, type PrinterId } from './model';

const SAY_BILLS: Block[] = [{ t: 'p', text: 'Three bills for Sharma Traders this month, **₹25,610** in total. Want a GST invoice for them?' }];
const SAY_INV: Block[] = [{ t: 'p', text: '**INV-0042** is ready. I asked to print 2 copies: allow it here, then approve it in the Seznik card.' }];
const SAY_DONE: Block[] = [{ t: 'p', text: 'Printed. 2 copies of **INV-0042** came out of the A4 HD.' }];
const SAY_CANCEL: Block[] = [{ t: 'p', text: "Okay, nothing printed. INV-0042 is saved in Seznik if you need it later." }];

//                    0    1     2        3       4    5     6        7
const PLAN: Beat[] = [700, 1000, 'child', 'gate', 800, 1100, 'child', 'gate'];

export default function IC3Card({ frame, reduced, demo }: IcVariantProps) {
  const kind: HostKind = frame === 'phone' ? 'phone' : 'desktop';
  const { step, advance, at } = useStepper(PLAN, { reduced, demo, gateMs: 2400 });
  const [answer, setAnswer] = useState<PermAnswer | null>(null);
  const [mine, setMine] = useState<LockState>('wait');
  const [copies, setCopies] = useState(2);
  const [printer, setPrinter] = useState<PrinterId>('hd');
  const [lines, setLines] = useState(INITIAL_LINES);

  const app: LockState = answer === null ? 'wait' : answer === 'deny' ? 'no' : 'ok';
  const both = app === 'ok' && mine === 'ok';
  const job = usePrintJob(both, copies, reduced);
  const phase: CardPhase = mine === 'no' ? 'cancelled' : app === 'no' ? 'blocked' : both ? (job.stage === 3 ? 'done' : 'printing') : 'review';

  // Autoplay: the host prompt gets "Allow once", then the user approves in the card.
  useAfter(demo && at(7) && answer === null && mine === 'wait', 2400, () => setAnswer('once'), reduced);
  useAfter(demo && app === 'ok' && mine === 'wait', 2200, () => setMine('ok'), reduced);

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
      <HostFrame kind={kind} reduced={reduced} title="Sharma Traders invoice" scrollKey={`${step}-${answer}-${mine}-${job.stage}-${job.page}`}>
        <UserMsg>Make shipping labels for today's 24 hamper orders and print 1 copy on the Lite.</UserMsg>
        <ToolCall name="make_label_sheet" status="done" args={ARGS.labels} raw={RAW.labels} />
        <AppEmbed>
          <LabelCard />
        </AppEmbed>

        <UserMsg>Find this month's bills for Sharma Traders.</UserMsg>
        {step === 0 && <Thinking />}
        {at(1) && <ToolCall name="search_documents" status={at(2) ? 'done' : 'running'} args={ARGS.search} raw={RAW.search} />}
        {at(2) && (
          <>
            <AppEmbed>
              <BillsCard onMake={() => { advance(2); advance(3); }} />
            </AppEmbed>
            <AiMsg>
              <Md blocks={SAY_BILLS} onDone={() => advance(2)} />
            </AiMsg>
          </>
        )}

        {at(4) && <UserMsg>Make a GST invoice from these 3 bills and print 2 copies.</UserMsg>}
        {step === 4 && <Thinking />}
        {at(5) && <ToolCall name="create_document" status={at(6) ? 'done' : 'running'} args={ARGS.create} raw={RAW.create} />}
        {at(6) && (
          <>
            <AppEmbed>
              <InvoiceCard
                lines={lines}
                setLines={setLines}
                copies={copies}
                setCopies={setCopies}
                printer={printer}
                setPrinter={setPrinter}
                phase={phase}
                app={app}
                mine={mine}
                job={job}
                onApprove={() => setMine('ok')}
                onCancel={() => setMine('no')}
                appName="AI Chat"
              />
            </AppEmbed>
            <AiMsg>
              <Md blocks={SAY_INV} onDone={() => advance(6)} />
            </AiMsg>
          </>
        )}
        {at(7) && mine !== 'no' && (
          <HostPermission
            tool="print_document"
            answer={answer}
            onAnswer={setAnswer}
            detail={`Seznik wants to send ${copies} ${copies === 1 ? 'copy' : 'copies'} of INV-0042 to your phone. You also approve it in the Seznik card.`}
          />
        )}
        {at(7) && app === 'ok' && <ToolCall name="print_document" status={mine === 'ok' ? 'done' : 'running'} args={{ ...ARGS.print, copies }} raw={RAW.print} />}
        {phase === 'done' && (
          <AiMsg>
            <Md blocks={SAY_DONE} />
          </AiMsg>
        )}
        {phase === 'cancelled' && (
          <AiMsg>
            <Md blocks={SAY_CANCEL} />
          </AiMsg>
        )}
      </HostFrame>
    </MotionConfig>
  );
}
