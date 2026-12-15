import { deps, lambdaHandler } from './common';
import { syncPull, syncPush } from '../routes';

export const handler = lambdaHandler({
  'POST /v1/sync/pull': (req) => syncPull(deps(), req),
  'POST /v1/sync/push': (req) => syncPush(deps(), req),
});
