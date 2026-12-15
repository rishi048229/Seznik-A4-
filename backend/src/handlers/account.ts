import { deps, lambdaHandler } from './common';
import { meDelete } from '../routes';

export const handler = lambdaHandler({ 'DELETE /v1/me': (req) => meDelete(deps(), req) });
