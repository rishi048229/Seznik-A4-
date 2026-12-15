import { createStore } from '~/lib/store';

/** Recent prints, kept in this browser so a document can be printed again. */
export type Job = { id: string; title: string; kind: string; html: string; at: number };

const MAX_JOBS = 30;
const jobs = createStore<{ items: Job[] }>('a4.jobs.v1', { items: [] });

/** Photo documents carry their images inline; past this size they are not kept (browser storage is ~5 MB). */
const MAX_JOB_CHARS = 400_000;

export function addJob(job: Omit<Job, 'id' | 'at'>) {
  if (job.html.length > MAX_JOB_CHARS) return;
  jobs.set((previous) => {
    // Printing the same document twice in a row keeps one entry.
    const rest = previous.items.filter((item) => !(item.title === job.title && item.html === job.html));
    return { items: [{ ...job, id: Math.random().toString(36).slice(2, 10), at: Date.now() }, ...rest].slice(0, MAX_JOBS) };
  });
}

export function removeJob(id: string) {
  jobs.set((previous) => ({ items: previous.items.filter((item) => item.id !== id) }));
}

export function clearJobs() {
  jobs.set({ items: [] });
}

export const useJobs = () => jobs.use().items;

export function timeAgo(at: number) {
  const minutes = Math.round((Date.now() - at) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}
