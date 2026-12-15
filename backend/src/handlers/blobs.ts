import { deps, lambdaHandler } from './common';
import { blobDownload, blobUpload } from '../routes';

export const handler = lambdaHandler({
  'POST /v1/blobs/upload-url': (req) => blobUpload(deps(), req),
  'POST /v1/blobs/download-url': (req) => blobDownload(deps(), req),
});
