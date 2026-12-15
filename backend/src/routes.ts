import { errorResp, parseJsonBody, type Req, type Resp } from './http';
import * as svc from './service';
import type { Profile } from './repo';

type Route = (deps: svc.Deps, req: Req) => Promise<Resp>;

const wrap =
  (fn: (deps: svc.Deps, req: Req) => Promise<Resp>): Route =>
  async (deps, req) => {
    try {
      return await fn(deps, req);
    } catch (err) {
      return errorResp(err);
    }
  };

/** Looks up the caller's email/phone. Best effort: absent or failing means the fields are left out. */
export type ProfileLookup = (req: Req) => Promise<Profile>;

export const meGet = (lookup: ProfileLookup): Route =>
  wrap(async (deps, req) => ({ status: 200, body: await svc.me(deps, req.sub, await lookup(req).catch(() => ({}))) }));
export const meDelete: Route = wrap(async (deps, req) => {
  await svc.deleteAccount(deps, req.sub, req.username);
  return { status: 204 };
});
export const syncPull: Route = wrap(async (deps, req) => ({ status: 200, body: await svc.pull(deps, req.sub, parseJsonBody(req)) }));
export const syncPush: Route = wrap(async (deps, req) => ({ status: 200, body: await svc.push(deps, req.sub, parseJsonBody(req)) }));
export const blobUpload: Route = wrap(async (deps, req) => ({ status: 200, body: await svc.blobUploadUrl(deps, req.sub, parseJsonBody(req)) }));
export const blobDownload: Route = wrap(async (deps, req) => ({ status: 200, body: await svc.blobDownloadUrl(deps, req.sub, parseJsonBody(req)) }));
export const exportGet: Route = wrap(async (deps, req) => ({ status: 200, body: await svc.exportAll(deps, req.sub, req.query) }));
