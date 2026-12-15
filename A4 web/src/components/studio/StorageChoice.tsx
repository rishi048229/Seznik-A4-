import { Cloud, HardDrive } from 'lucide-react';
import { Link } from 'react-router';

import { Rise } from '~/components/studio/SectionCard';
import { cloudConfigured } from '~/lib/sync/config';
import { markChosenOffline, useStoredMode } from '~/lib/sync/status';
import '~/pages/account/account.css';

/**
 * Shown once on the Studio home when cloud sync exists and nothing has been chosen yet. Skipping
 * keeps everything on this browser, exactly like before. Not shown when the site has no cloud settings.
 */
export function StorageChoice() {
  const stored = useStoredMode();
  if (!cloudConfigured || stored.chosen) return null;
  return (
    <Rise>
      <section className="glass-card storage-choice" aria-label="Where should your data live?">
        <div className="storage-choice-head">
          <div className="grow">
            <b>Where should your documents live?</b>
            <p className="small muted">You can change this any time in Me → Storage &amp; sync.</p>
          </div>
        </div>
        <div className="storage-choice-options">
          <button type="button" className="storage-option" onClick={markChosenOffline}>
            <b>
              <HardDrive size={18} /> This browser only
            </b>
            <span>Everything stays here, works without an account. Nothing is sent anywhere.</span>
          </button>
          <Link to="/auth" className="storage-option">
            <b>
              <Cloud size={18} /> Sync with my account
            </b>
            <span>Sign in to see the same bills, designs and settings on your phone and other browsers.</span>
          </Link>
        </div>
      </section>
    </Rise>
  );
}
