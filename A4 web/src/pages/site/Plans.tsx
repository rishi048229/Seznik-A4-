import { useState } from 'react';
import { Link } from 'react-router';

import { Reveal, SplitWords } from '~/components/motion';
import { PeriodSwitch, PlanBars, PlanBill } from '~/components/plans/PlanBill';
import { PlanCompare } from '~/components/plans/PlanCompare';
import { PlanFinder } from '~/components/plans/PlanFinder';
import { PlanGuide } from '~/components/plans/PlanGuide';
import { useAccountUser } from '~/lib/sync/status';
import { CtaBand } from './parts/PageBits';
import { FAQ } from './home/content';
import { Faq, Head } from './home/kit';
import './home/home.css';
import './site-pages.css';
import './plans.css';

const QUESTIONS: typeof FAQ = [
  ...FAQ.filter((f) => f.q.includes('Professional')),
  { q: 'Is the free plan really free?', a: 'Yes. Starter has no end date and needs no card. You can print on your own printer as much as you like.' },
  { q: 'How do I stop autopay?', a: 'Open Account, then Plans, and press Stop autopay. No more payments are taken, and Professional stays on until the end of the time you paid for.' },
  { q: 'What happens to my work if I stop?', a: 'You go back to Starter. Everything on your phone and your computer stays with you and keeps working.' },
  { q: 'Do I need to buy it twice for the app and the website?', a: 'No. It is one account. When Professional is on, it is on in the app and on the website.' },
  { q: 'Can I get my money back?', a: 'Payments are not refunded, so please try Starter first. You can stop autopay any time.' },
];

/** /plans: which plan you need, the prices, every part explained, the exact cost, the comparison and the questions. */
export function Plans() {
  const signedIn = useAccountUser() !== null;
  const [period, setPeriod] = useState<'month' | 'year'>('year');
  const start = signedIn ? { to: '/workspace', label: 'Open Workspace' } : { to: '/auth/sign-up', label: 'Start free' };
  return (
    <>
      <section className="page-hero pl-hero">
        <div className="container pl-top">
          <div>
            <SplitWords as="h1" text="Two plans. Every part explained." className="h-hero" accent={['explained']} immediate delay={0.1} />
            <Reveal delay={0.3} y={16}>
              <p className="lead">Printing on your own printer is free for always. Tick what you need and see if you should pay for more.</p>
            </Reveal>
          </div>
          <Reveal delay={0.2} y={24}>
            <PlanFinder />
          </Reveal>
        </div>
        <div className="container pl-prices">
          <PeriodSwitch period={period} onPeriod={setPeriod} name="pl-period" />
          <PlanBars
            period={period}
            starter={
              <Link className="btn btn-ghost" to={start.to}>
                {start.label}
              </Link>
            }
            pro={
              <Link className="btn btn-primary" to="/account/plus">
                Get Professional
              </Link>
            }
          />
        </div>
      </section>
      <section className="band band-alt">
        <div className="container hm">
          <Head
            eyebrow="What you get"
            title={
              <>
                Six parts, <em>one by one.</em>
              </>
            }
            lead="What each part does, how it works, a real example, and what you have on each plan."
          />
          <PlanGuide />
        </div>
      </section>
      <section className="band">
        <div className="container hm">
          <Head
            eyebrow="What you pay"
            title={
              <>
                The full amount, <em>on paper.</em>
              </>
            }
          />
          <PlanBill period={period} onPeriod={setPeriod} />
        </div>
      </section>
      <section className="band band-alt">
        <div className="container pl-wide hm">
          <Head
            eyebrow="Side by side"
            title={
              <>
                Every difference, <em>line by line.</em>
              </>
            }
            lead="Priority support means your message is answered first. HD PDF is still being made, so it is not part of what you pay for today."
          />
          <PlanCompare />
        </div>
      </section>
      <section className="band">
        <div className="container pl-narrow hm">
          <Head
            eyebrow="Questions"
            title={
              <>
                Before <em>you pay.</em>
              </>
            }
          />
          <Faq items={QUESTIONS} />
        </div>
      </section>
      <CtaBand title="Start free today." lead="One account for the phone app and the website." primary={start} secondary={{ to: '/download', label: 'Get the app' }} />
    </>
  );
}
