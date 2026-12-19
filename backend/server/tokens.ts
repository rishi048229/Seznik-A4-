import { SignJWT, jwtVerify } from 'jose';
import type { Clock } from './ports';
import { E } from './errors';

const ISS = 'seznik-a4';
const AUD = 'seznik-a4-api';

export interface AccessClaims { sub: string; tv: number; jti: string }

/** Short-lived access tokens, HS256. The first key signs; every key verifies, so rotation = prepend a new key. */
export class TokenService {
  private keys: Map<string, Uint8Array>;
  constructor(private cfg: { kid: string; secret: string }[], private clock: Clock, private ttlSec: number) {
    this.keys = new Map(cfg.map((k) => [k.kid, new TextEncoder().encode(k.secret)]));
  }
  async sign(userId: string, tokenVersion: number, plan: string, jti: string): Promise<string> {
    const k = this.cfg[0];
    const iat = Math.floor(this.clock.now() / 1000);
    return new SignJWT({ tv: tokenVersion, plan })
      .setProtectedHeader({ alg: 'HS256', kid: k.kid })
      .setSubject(userId)
      .setIssuer(ISS)
      .setAudience(AUD)
      .setJti(jti)
      .setIssuedAt(iat)
      .setExpirationTime(iat + this.ttlSec)
      .sign(this.keys.get(k.kid)!);
  }
  async verify(token: string): Promise<AccessClaims> {
    try {
      const { payload } = await jwtVerify(
        token,
        async (header) => {
          const key = this.keys.get(header.kid ?? '');
          if (!key) throw new Error('unknown key');
          return key;
        },
        { issuer: ISS, audience: AUD, algorithms: ['HS256'], clockTolerance: 5, currentDate: new Date(this.clock.now()) },
      );
      if (typeof payload.sub !== 'string' || typeof payload.tv !== 'number' || typeof payload.jti !== 'string') throw new Error('claims');
      return { sub: payload.sub, tv: payload.tv, jti: payload.jti };
    } catch {
      throw E.unauthorized('Your session is not valid. Sign in again.');
    }
  }
}
