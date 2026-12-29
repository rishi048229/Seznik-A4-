import { useEffect } from 'react';

import { LoaderCircle, Printer, X } from '~/components/icons/glyph';
import { StoryIcon } from '~/components/icons/story/StoryIcon';
import { showError, toast } from '~/lib/dialog';
import { dismissJob, printJob, setWebAuto, startWebInbox, useWebInbox } from '~/lib/remote-print/inbox';
import './far-print.css';

/** Pages sent to this browser from the account's other devices: a card in the corner while its printer is connected. */
export default function FarPrintHost() {
  const inbox = useWebInbox();
  useEffect(() => startWebInbox(), []);
  const job = inbox.jobs.find((j) => j.id === inbox.active?.id) ?? (inbox.auto ? undefined : inbox.jobs[0]);
  if (!job) return null;
  const busy = inbox.active?.id === job.id ? inbox.active.step : null;
  const more = inbox.jobs.length - 1;
  return (
    <aside className="fp-card" role="status" aria-live="polite">
      <StoryIcon name="print" size={44} />
      <div className="fp-text">
        <small>{busy === 'getting' ? 'Getting the pages…' : busy === 'printing' ? 'Printing…' : `From ${job.sourceName || 'your other device'}`}</small>
        <b>{job.title}</b>
        <small>
          {job.pageCount} {job.pageCount === 1 ? 'page' : 'pages'}
          {job.copies > 1 ? ` · ${job.copies} copies` : ''}
          {more > 0 ? ` · ${more} more waiting` : ''}
        </small>
      </div>
      {busy ? (
        <LoaderCircle size={20} className="fp-spin" />
      ) : (
        <button type="button" className="fp-x" aria-label={`Do not print ${job.title}`} onClick={() => void dismissJob(job)}>
          <X size={18} />
        </button>
      )}
      {busy ? null : (
        <div className="fp-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              void printJob(job).then(
                () => toast({ message: `${job.title} printed`, tone: 'success' }),
                (error) => showError('Could not print', error, 'Check the printer and try again.'),
              )
            }>
            <Printer size={18} /> Print
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setWebAuto(true)} title="Pages from your own devices print here without asking">
            Always print
          </button>
        </div>
      )}
    </aside>
  );
}
