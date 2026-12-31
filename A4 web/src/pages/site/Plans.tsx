import { useState } from 'react';
import { Link } from 'react-router';

import { PlanCards } from '~/components/plans/PlanCards';
import { PlanCompare } from '~/components/plans/PlanCompare';
import { PlanTour } from '~/components/plans/PlanTour';
import { useAccountUser } from '~/lib/sync/status';
import { CtaBand, PageHero } from './parts/PageBits';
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

/** /plans: both plans, what Professional does, every difference and the questions people ask before they pay. */
export function Plans() {
  const signedIn = useAccountUser() !== null;
  const [period, setPeriod] = useState<'month' | 'year'>('year');
  return (
    <>
      <PageHero
        eyebrow="Plans"
        title="Free to start. Professional for every day."
        accent={['Professional', 'for', 'every', 'day']}
        lead="Printing on your own printer is always free. Professional adds far print, cloud files, premium templates and your own AI."
      />
      <section className="band band-tight pl-first">
        <div className="container pl-wide">
          <PlanCards
            period={period}
            onPeriod={setPeriod}
            starter={
              <Link className="btn btn-ghost" to={signedIn ? '/workspace' : '/auth/sign-up'}>
                {signedIn ? 'Open Workspace' : 'Start free'}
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
        <div className="container pl-wide hm">
          <Head
            align="center"
            eyebrow="Professional"
            title={
              <>
                See what it <em>does for you.</em>
              </>
            }
          />
          <PlanTour />
        </div>
      </section>
      <section className="band">
        <div className="container pl-wide hm">
          <Head
            align="center"
            eyebrow="Compare"
            title={
              <>
                Every difference, <em>line by line.</em>
              </>
            }
          />
          <PlanCompare />
        </div>
      </section>
      <section className="band band-alt">
        <div className="container pl-narrow hm">
          <Head
            align="center"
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
      <CtaBand
        title="Start free today."
        lead="One account for the phone app and the website."
        primary={{ to: signedIn ? '/workspace' : '/auth/sign-up', label: signedIn ? 'Open Workspace' : 'Start free' }}
        secondary={{ to: '/download', label: 'Get the app' }}
      />
    </>
  );
}
