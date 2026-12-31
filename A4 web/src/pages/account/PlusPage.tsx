import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { isPaid, PLAN_NAMES, priceOf, PLUS_SOON, rupeesOf } from '@/lib/plan';
import { ApiError } from '@/lib/sync/core/errors';
import type { BillingInfo, BillingPeriod, MeResponse } from '@/lib/sync/core/types';
import { CheckCircle2, RefreshCw } from '~/components/icons/glyph';
import { PlanCards } from '~/components/plans/PlanCards';
import { PlanCompare } from '~/components/plans/PlanCompare';
import { PlanTour } from '~/components/plans/PlanTour';
import { Rise } from '~/components/studio/SectionCard';
import { PageHead } from '~/components/ui';
import { buyProfessional, useOffer } from '~/lib/billing';
import { confirm, toast } from '~/lib/dialog';
import { startSync, syncController } from '~/lib/sync/manager';
import { useAccountUser } from '~/lib/sync/status';
import { ErrorText, useAction } from './authUi';
import './account.css';
import './plus.css';

const day = (at: number) => new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(bytes > 10 * 1024 * 1024 ? 0 : 1)} MB`;

/** /account/plus: the one page every locked feature and "See Professional" on the website opens (the phone has /plus). */
export function PlusPage() {
  const user = useAccountUser();
  const paid = isPaid(user?.plan);
  const [bill, setBill] = useState<BillingInfo | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [period, setPeriod] = useState<BillingPeriod>('year');
  const [phase, setPhase] = useState<Phase>('idle');
  /** Counts up after a payment or a stop, to read the plan again. */
  const [fresh, setFresh] = useState(0);
  const signedIn = !!user;
  useEffect(() => {
    if (!signedIn) return;
    let on = true;
    void startSync()
      .then(() => Promise.all([syncController().billing(), syncController().me()]))
      .then(([b, m]) => {
        if (!on) return;
        setBill(b);
        setMe(m);
      })
      .catch(() => undefined); // Offline: the page still explains the plans.
    return () => {
      on = false;
    };
  }, [fresh, signedIn]);
  const again = () => setFresh((n) => n + 1);
  const { offer, retry } = useOffer();
  const onSale = offer !== null && offer !== 'failed' && offer.onSale;
  const total = rupeesOf(priceOf(period).total);
  return (
    <div className="account-page">
      <PageHead title="Plans" caption={paid ? 'Your plan, your payments and what is included.' : 'Printing is free. Professional is for work every day.'} back="/account" eyebrow="Account" />
      {paid ? (
        <Rise>
          <YourPlan plan={user!.plan} bill={bill} me={me} onChange={again} />
        </Rise>
      ) : null}
      {user?.plan === 'business' ? null : (
        <PlanCards
          period={period}
          onPeriod={setPeriod}
          busy={phase !== 'idle'}
          starter={paid ? <p>You go back to Starter if Professional ends. Your work stays with you.</p> : signedIn ? <Have text="Your plan now" /> : <Link to="/auth/sign-up" className="btn btn-ghost">Start free</Link>}
          pro={paid ? <Have text="You have Professional" /> : <Buy period={period} phase={phase} setPhase={setPhase} signedIn={signedIn} onBought={again} offer={offer} retry={retry} />}
          note={
            paid ? null : (
              <>
                {onSale ? (
                  <>
                    Autopay by UPI, card or bank, through Razorpay: {total} every {period} until you stop it. You can stop it here any time. Payments are not refunded. Read <Link to="/refunds">Refunds</Link> and <Link to="/terms">Terms</Link>.
                  </>
                ) : offer !== null && offer !== 'failed' ? (
                  PLUS_SOON
                ) : null}
                {signedIn ? <CheckPlan setPhase={setPhase} onBought={again} /> : null}
              </>
            )
          }
        />
      )}
      <Rise delay={0.04}>
        <PlanTour />
      </Rise>
      <PlanCompare />
      {bill?.payments.length ? (
        <section className="glass-card pp-table">
          <h2>Your payments</h2>
          <ul className="pp-paid">
            {bill.payments.map((p) => (
              <li key={p.id}>
                <span>
                  <b>Professional for 1 {p.period}</b>
                  <small>
                    Paid on {day(p.paidAt)}, until {day(p.until)}
                    <br />
                    {rupeesOf(p.amount - p.gst)} + {rupeesOf(p.gst)} GST. Payment {p.id}
                  </small>
                </span>
                <b>{rupeesOf(p.amount)}</b>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

type Phase = 'idle' | 'buying' | 'checking' | 'pending';

function Have({ text }: { text: string }) {
  return (
    <span className="pc-have">
      <CheckCircle2 size={19} /> {text}
    </span>
  );
}

/** What the person has now: the next payment, how much of the month is used, and the way to stop autopay. */
function YourPlan({ plan, bill, me, onChange }: { plan: keyof typeof PLAN_NAMES; bill: BillingInfo | null; me: MeResponse | null; onChange: () => void }) {
  const act = useAction();
  const auto = bill?.autopay ?? null;
  const end = bill?.payments[0]?.until ?? bill?.until ?? null;
  const said = !bill
    ? 'Everything in your plan is turned on.'
    : auto?.status === 'on' && end
      ? `Autopay is on. The next payment of ${rupeesOf(auto.amount)} is on ${day(end)}.`
      : auto?.status === 'late'
        ? 'The last payment did not go through. It is tried again. Please check your UPI app, card or bank balance.'
        : end
          ? `${auto ? 'Autopay is stopped. ' : ''}Your plan stays on until ${day(end)}.`
          : 'Everything in your plan is turned on.';
  const stop = () =>
    void act.run(async () => {
      const sure = await confirm({
        title: 'Stop autopay?',
        message: `No more money is taken. ${end ? `Professional stays on until ${day(end)}, then you move to Starter.` : 'Your plan stays on until the end of the time you paid for.'} Your work stays with you.`,
        confirmLabel: 'Stop autopay',
        cancelLabel: 'Keep it on',
        tone: 'danger',
      });
      if (!sure) return;
      await syncController().billingCancel();
      toast({ message: 'Autopay is stopped.', tone: 'success' });
      onChange();
    });
  const meters = [
    me ? { label: 'Cloud storage', used: me.usage.bytes, of: me.usage.quotaBytes, text: `${mb(me.usage.bytes)} of ${mb(me.usage.quotaBytes)}` } : null,
    me?.farPrints && me.farPrints.limit < 1_000_000 ? { label: 'Far prints this month', used: me.farPrints.used, of: me.farPrints.limit, text: `${me.farPrints.used.toLocaleString('en-IN')} of ${me.farPrints.limit.toLocaleString('en-IN')}` } : null,
  ].filter((m) => m !== null);
  return (
    <section className="glass-card pp-mine" aria-label="Your plan">
      <div className="pp-on">
        <CheckCircle2 size={28} />
        <div>
          <h2>You have {PLAN_NAMES[plan]}</h2>
          <p className={auto?.status === 'late' ? 'is-late' : undefined}>{said}</p>
        </div>
        {auto && auto.status !== 'stopped' ? (
          <button type="button" className="btn btn-ghost btn-sm" disabled={act.busy} onClick={stop}>
            {act.busy ? 'Stopping…' : 'Stop autopay'}
          </button>
        ) : null}
      </div>
      {meters.length ? (
        <div className="pp-meters">
          {meters.map((m) => (
            <div key={m.label}>
              <span>
                {m.label} <b>{m.text}</b>
              </span>
              <i role="progressbar" aria-label={m.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((m.used / m.of) * 100)}>
                <motion.b initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(1, m.used / m.of) }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
              </i>
            </div>
          ))}
        </div>
      ) : null}
      <ErrorText message={act.error} />
    </section>
  );
}

/** For a payment that went through while this page did not hear of it. */
function CheckPlan({ setPhase, onBought }: { setPhase: (p: Phase) => void; onBought: () => void }) {
  const check = useAction();
  const again = () =>
    void check.run(async () => {
      const me = await syncController().me();
      if (isPaid(me.plan)) {
        setPhase('idle');
        onBought();
      }
      toast(isPaid(me.plan) ? { message: 'Professional is on. Syncing your work now.', tone: 'success' } : { message: 'Your account is on Starter' });
    });
  return (
    <>
      <button type="button" className="pp-check" disabled={check.busy} onClick={again}>
        <RefreshCw size={15} /> {check.busy ? 'Checking…' : 'Already paid? Check my plan'}
      </button>
      <ErrorText message={check.error} />
    </>
  );
}

/** Under the price on the Professional card: pay and start autopay, or say honestly that it is not on sale yet. */
function Buy({ period, phase, setPhase, signedIn, onBought, offer, retry }: { period: BillingPeriod; phase: Phase; setPhase: (p: Phase) => void; signedIn: boolean; onBought: () => void } & ReturnType<typeof useOffer>) {
  const [error, setError] = useState<string | null>(null);
  const total = rupeesOf(priceOf(period).total);
  const buy = async () => {
    setError(null);
    setPhase('buying');
    try {
      const done = await buyProfessional(period, () => setPhase('checking'));
      setPhase(done === 'pending' ? 'pending' : 'idle');
      if (done === 'active') {
        toast({ message: 'Professional is on. Thank you.', tone: 'success' });
        onBought();
      }
    } catch (cause) {
      setPhase('idle');
      setError(cause instanceof ApiError && cause.status < 500 && cause.status !== 401 ? cause.message : 'The payment window did not open. Nothing was charged. Check your internet and try again.');
    }
  };
  return (
    <>
      {phase === 'pending' ? (
        <div className="pp-wait" role="status">
          <b>Your payment is being confirmed</b>
          <p>Please do not pay again. Professional turns on by itself, normally in a few minutes.</p>
        </div>
      ) : offer === null ? (
        <button type="button" className="btn btn-primary" disabled>
          Loading…
        </button>
      ) : offer === 'failed' ? (
        <button type="button" className="btn btn-ghost" onClick={retry}>
          Payments could not be loaded. Try again
        </button>
      ) : !offer.onSale ? (
        <span className="pc-have">Coming soon</span>
      ) : (
        <>
          {signedIn ? (
            <button type="button" className="btn btn-primary btn-lg" disabled={phase !== 'idle'} onClick={() => void buy()}>
              {phase === 'buying' ? 'Opening payment…' : phase === 'checking' ? 'Confirming payment…' : `Pay ${total} and start`}
            </button>
          ) : (
            <Link to="/auth?next=/account/plus" className="btn btn-primary btn-lg">
              Sign in to buy
            </Link>
          )}
        </>
      )}
      <ErrorText message={error} />
    </>
  );
}
