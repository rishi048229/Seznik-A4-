import { CognitoIdentityProviderClient, AdminDeleteUserCommand } from '@aws-sdk/client-cognito-identity-provider';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { S3Client } from '@aws-sdk/client-s3';
import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { DynamoRepo } from '../dynamo-repo';
import { errorResp, type Req, type Resp } from '../http';
import type { Deps } from '../service';
import { S3BlobStore } from '../s3-blobstore';

let cached: Deps | undefined;

/** Built once per warm Lambda container. Environment comes from the CDK stack. */
export function deps(): Deps {
  if (cached) return cached;
  const table = process.env.TABLE_NAME;
  const bucket = process.env.BUCKET_NAME;
  const pool = process.env.USER_POOL_ID;
  if (!table || !bucket || !pool) throw new Error('missing TABLE_NAME, BUCKET_NAME or USER_POOL_ID');
  const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } });
  const cognito = new CognitoIdentityProviderClient({});
  cached = {
    repo: new DynamoRepo(db, table),
    blobs: new S3BlobStore(new S3Client({}), bucket),
    now: () => Date.now(),
    deleteIdentity: async (username) => {
      await cognito.send(new AdminDeleteUserCommand({ UserPoolId: pool, Username: username }));
    },
  };
  return cached;
}

type Route = (req: Req) => Promise<Resp>;

/**
 * Turns an API Gateway event into a Req, runs the route chosen by `routeKey`, and writes a one-line
 * log with the route, status and duration only (never tokens, bodies, ids, emails or phone numbers).
 */
export function lambdaHandler(routes: Record<string, Route>) {
  return async (event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyStructuredResultV2> => {
    const started = Date.now();
    let resp: Resp;
    const route = routes[event.routeKey];
    try {
      const claims = event.requestContext.authorizer?.jwt?.claims ?? {};
      const sub = typeof claims.sub === 'string' ? claims.sub : '';
      if (!sub) {
        resp = { status: 401, body: { error: { code: 'unauthorized', message: 'Sign in again' } } };
      } else if (!route) {
        resp = { status: 404, body: { error: { code: 'not_found', message: 'Unknown route' } } };
      } else {
        const auth = event.headers?.authorization ?? event.headers?.Authorization;
        const raw = event.isBase64Encoded && event.body ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
        resp = await route({
          sub,
          username: typeof claims.username === 'string' ? claims.username : sub,
          accessToken: auth?.replace(/^Bearer\s+/i, ''),
          method: event.requestContext.http.method,
          path: event.rawPath,
          query: event.queryStringParameters ?? {},
          body: raw,
        });
      }
    } catch (err) {
      resp = errorResp(err);
      console.error(JSON.stringify({ level: 'error', route: event.routeKey, name: (err as Error).name, code: (err as { code?: string }).code }));
    }
    console.log(JSON.stringify({ level: 'info', route: event.routeKey, status: resp.status, ms: Date.now() - started }));
    return {
      statusCode: resp.status,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      ...(resp.body === undefined ? {} : { body: JSON.stringify(resp.body) }),
    };
  };
}
