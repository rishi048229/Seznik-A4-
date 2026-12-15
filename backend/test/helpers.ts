import { MemoryBlobStore, MemoryRepo } from '../src/memory-repo';
import type { Deps } from '../src/service';
import type { Req } from '../src/http';

export function makeDeps(start = 1_765_800_000_000) {
  const repo = new MemoryRepo();
  const blobs = new MemoryBlobStore();
  const clock = { t: start };
  const deleted: string[] = [];
  const deps: Deps = {
    repo,
    blobs,
    now: () => clock.t,
    deleteIdentity: async (u) => {
      deleted.push(u);
    },
  };
  return { deps, repo, blobs, clock, deleted };
}

export const req = (sub: string, body?: unknown, extra: Partial<Req> = {}): Req => ({
  sub,
  username: sub,
  method: 'POST',
  path: '/',
  query: {},
  body: body === undefined ? undefined : JSON.stringify(body),
  ...extra,
});

export const sha = (n: number) => n.toString(16).padStart(64, '0');
