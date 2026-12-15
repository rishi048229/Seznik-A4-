import { CognitoIdentityProviderClient, GetUserCommand } from '@aws-sdk/client-cognito-identity-provider';
import { deps, lambdaHandler } from './common';
import { meGet } from '../routes';

const cognito = new CognitoIdentityProviderClient({});

/** Access tokens carry no email/phone, so ask Cognito with the caller's own token (needs no IAM). */
const lookup = async (req: { accessToken?: string }) => {
  if (!req.accessToken) return {};
  const user = await cognito.send(new GetUserCommand({ AccessToken: req.accessToken }));
  const attr = (name: string) => user.UserAttributes?.find((a) => a.Name === name)?.Value;
  return { email: attr('email'), phone: attr('phone_number') };
};

const get = meGet(lookup);
export const handler = lambdaHandler({ 'GET /v1/me': (req) => get(deps(), req) });
