import { deps, lambdaHandler } from './common';
import { exportGet } from '../routes';

export const handler = lambdaHandler({ 'GET /v1/export': (req) => exportGet(deps(), req) });
