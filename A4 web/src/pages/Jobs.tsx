import { Clock, ExternalLink, Printer, ScrollText, Trash2 } from 'lucide-react';
import { Link } from 'react-router';

import { PrinterChip } from '~/components/studio/PrinterChip';
import { Rise } from '~/components/studio/SectionCard';
import { PageHead } from '~/components/ui';
import { clearJobs, removeJob, timeAgo, useJobs } from '~/lib/jobs';
import { openHtmlInTab, printHtml } from '~/lib/print';
import { confirm } from '~/lib/dialog';

/** The app's Jobs tab: everything printed here, newest first. Kept in this browser only. */
export function Jobs() {
  const jobs = useJobs();
  return (
    <div className="me">
      <PageHead
        title="Jobs"
        caption="Everything you’ve printed here. Print any of them again. Kept in this browser only."
        right={
          jobs.length ? (
            <button className="btn btn-ghost btn-sm" onClick={() =>
                void confirm({
                  title: 'Clear print history?',
                  message: 'Your files stay in your browser. Only this list is cleared.',
                  confirmLabel: 'Clear history',
                  cancelLabel: 'Keep',
                  tone: 'danger',
                }).then((yes) => yes && clearJobs())
              }>
              Clear
            </button>
          ) : null
        }
      />
      <div style={{ justifySelf: 'start' }}>
        <PrinterChip />
      </div>
      {jobs.length === 0 ? (
        <div className="card empty">
          <Clock size={34} />
          <p>
            <b>No print jobs yet</b>
            <br />
            <span className="small">Tap + to print a file, a photo or a tattoo.</span>
          </p>
          <Link to="/create" className="btn btn-primary">
            Print something
          </Link>
        </div>
      ) : (
        <div className="list">
          {jobs.map((job, index) => (
            <Rise key={job.id} delay={Math.min(index, 8) * 0.03}>
              <div className="me-row">
                <span className="file-mark">
                  <ScrollText size={20} />
                </span>
                <span className="grow">
                  <b className="small" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {job.title}
                  </b>
                  <span className="caption">
                    {job.kind} · {timeAgo(job.at)}
                  </span>
                </span>
                <button className="icon-btn" title="Open" aria-label={`Open ${job.title}`} onClick={() => openHtmlInTab(job.html)}>
                  <ExternalLink size={17} />
                </button>
                <button className="icon-btn" title="Print again" aria-label={`Print ${job.title} again`} onClick={() => printHtml(job.html, job.title)}>
                  <Printer size={17} />
                </button>
                <button className="icon-btn" title="Remove" aria-label={`Remove ${job.title}`} onClick={() => removeJob(job.id)}>
                  <Trash2 size={17} />
                </button>
              </div>
            </Rise>
          ))}
        </div>
      )}
    </div>
  );
}
