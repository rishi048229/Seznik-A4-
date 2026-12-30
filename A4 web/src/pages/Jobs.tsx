import { Clock, ExternalLink, Printer, ScrollText, Trash2 } from '~/components/icons/glyph';
import { Link } from 'react-router';

import { FreePlanNote } from '~/components/studio/FreePlanNote';
import { columnsFor, DataTable } from '~/components/table/DataTable';
import { PageHead } from '~/components/ui';
import { clearJobs, removeJob, timeAgo, useJobs, type Job } from '~/lib/jobs';
import { openHtmlInTab, printHtml } from '~/lib/print';
import { confirm } from '~/lib/dialog';

const col = columnsFor<Job>();
const COLUMNS = col.columns([
  col.accessor('title', {
    header: 'Name',
    sortFn: 'text',
    cell: ({ row: { original: job } }) => (
      <span className="dt-main">
        <span className="file-mark">
          <ScrollText size={20} />
        </span>
        <span>
          <b title={job.title}>{job.title}</b>
          <small>
            {job.kind} · {timeAgo(job.at)}
          </small>
        </span>
      </span>
    ),
  }),
  col.accessor('kind', { header: 'Type', sortFn: 'text' }),
  col.accessor('at', { header: 'Printed', sortDescFirst: true, cell: ({ row }) => timeAgo(row.original.at) }),
  col.display({
    id: 'acts',
    header: () => <span className="dt-sr">Actions</span>,
    cell: ({ row: { original: job } }) => (
      <span className="dt-btns">
        <button className="icon-btn" title="Open" aria-label={`Open ${job.title}`} onClick={() => openHtmlInTab(job.html)}>
          <ExternalLink size={17} />
        </button>
        <button className="icon-btn" title="Print again" aria-label={`Print ${job.title} again`} onClick={() => printHtml(job.html, job.title)}>
          <Printer size={17} />
        </button>
        <button className="icon-btn" title="Remove" aria-label={`Remove ${job.title}`} onClick={() => removeJob(job.id)}>
          <Trash2 size={17} />
        </button>
      </span>
    ),
  }),
]);
const NEWEST = [{ id: 'at', desc: true }];
const SEARCH = ['title', 'kind'];
const SMALL = ['kind', 'at'];

/** The app's Jobs tab: everything printed here, newest first. Kept in this browser only. */
export function Jobs() {
  const jobs = useJobs();
  return (
    <div className="me">
      <PageHead
        title="Jobs"
        caption="Everything you’ve printed here. Print any of them again."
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
      {jobs.length === 0 ? (
        <div className="card empty">
          <Clock size={34} />
          <p>
            <b>No print jobs yet</b>
            <br />
            <span className="small">Tap + to print a file, a photo or a tattoo.</span>
          </p>
          <FreePlanNote />
          <Link to="/create" className="btn btn-primary">
            Print something
          </Link>
        </div>
      ) : (
        <DataTable label="Print history" data={jobs} columns={COLUMNS} sort={NEWEST} searchIn={SEARCH} placeholder="Search your prints" hideSmall={SMALL} />
      )}
    </div>
  );
}
