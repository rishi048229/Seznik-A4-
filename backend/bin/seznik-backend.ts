import * as cdk from 'aws-cdk-lib';
import { BackendStack } from '../lib/backend-stack';

const app = new cdk.App();
const ctx = (k: string) => {
  const v = app.node.tryGetContext(k);
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined;
};

const stage = (ctx('stage') ?? 'prod') as 'prod' | 'dev';
if (stage !== 'prod' && stage !== 'dev') throw new Error('context "stage" must be prod or dev');

const webOrigins = (ctx('webOrigins') ?? '')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);
for (const o of webOrigins) {
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(o)) throw new Error(`webOrigins must be https origins without a path, got "${o}"`);
}
const googleClientId = ctx('googleClientId');
const googleSecretName = ctx('googleSecretName');
if (Boolean(googleClientId) !== Boolean(googleSecretName)) {
  throw new Error('Set both googleClientId and googleSecretName, or neither');
}

new BackendStack(app, `SeznikA4Backend-${stage}`, {
  stage,
  webOrigins,
  googleClientId,
  googleSecretName,
  domainPrefix: ctx('domainPrefix'),
  alarmEmail: ctx('alarmEmail'),
  env: process.env.CDK_DEFAULT_ACCOUNT && process.env.CDK_DEFAULT_REGION
    ? { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION }
    : undefined,
  description: 'Seznik A4 cloud sync: Cognito, API Gateway, Lambda, DynamoDB, S3',
});
