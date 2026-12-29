import { CheckCircle2, RefreshCw, Sparkles } from '~/components/icons/glyph';
import { useEffect } from 'react';

import { FEATURE_ORDER, isPaid, PLAN_FEATURES, PLAN_NAMES, PLUS_ON_SALE, PLUS_SOON } from '@/lib/plan';
import { Rise } from '~/components/studio/SectionCard';
import { PageHead } from '~/components/ui';
import { toast } from '~/lib/dialog';
import { startSync, syncController } from '~/lib/sync/manager';
import { useAccountUser } from '~/lib/sync/status';
import { ErrorText, useAction } from './authUi';
import './account.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/** /account/plus: the one page every locked feature and "See Plus" on the website opens (the phone has /plus). */
export function PlusPage() {
  const user = useAccountUser();
  const action = useAction();
  const paid = isPaid(user?.plan);

  useEffect(() => {
    void startSync();
  }, []);

  const check = () =>
    void action.run(async () => {
      const me = await syncController().me();
      toast(isPaid(me.plan) ? { message: 'Plus is on. Syncing your work now.', tone: 'success' } : { message: 'Your account is on the Free plan' });
    });

  return (
    <div className="account-page">
      <PageHead title="Seznik Plus" caption="More of everything, on every device." back="/account" eyebrow="Plans" />

      <Rise>
        <div className="glass-card account-card">
          <StoryBox className="account-icon">
            {paid ? <CheckCircle2 size={22} /> : <Sparkles size={22} />}
          </StoryBox>
          <div className="grow">
            <b>{user && paid ? `Your account has ${PLAN_NAMES[user.plan]}` : 'What Plus adds'}</b>
            {paid ? <p className="small muted">Everything below is already turned on.</p> : null}
            <ul className="account-perks">
              {FEATURE_ORDER.map((feature) => (
                <li key={feature}>
                  <b>{PLAN_FEATURES[feature].title}.</b> {PLAN_FEATURES[feature].text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Rise>

      {paid ? null : (
        <Rise delay={0.03}>
          <div className="glass-card account-card">
            <div className="grow">
              <b>{PLUS_ON_SALE ? 'You are on the Free plan' : 'Coming soon'}</b>
              <p className="small muted">{PLUS_ON_SALE ? 'Get Plus in the Seznik A4 phone app, then check here.' : PLUS_SOON}</p>
              {user ? (
                <div className="account-actions">
                  <button type="button" className="btn btn-ghost btn-sm" disabled={action.busy} onClick={check}>
                    <RefreshCw size={16} /> {action.busy ? 'Checking…' : 'Check my plan again'}
                  </button>
                </div>
              ) : null}
              <ErrorText message={action.error} />
            </div>
          </div>
        </Rise>
      )}
    </div>
  );
}
