import type { FastifyRequest } from 'fastify';
import type { AuthUser, Ctx } from './context';
import { E } from './errors';
import { verifyCode } from './otp';

/**
 * "Is this really the owner?" for the few things a stolen 15-minute access token must not be able to do: delete the
 * account, or give a passwordless account its first password. The person proves it with the account's password or
 * with a one-time code sent to the account's own verified email or phone (POST /v1/auth/confirm/start).
 */
export interface Proof { password?: string; code?: string }

export async function confirmTarget(ctx: Ctx, userId: string): Promise<{ hash: string | null; target?: { to: string; channel: 'email' | 'sms' } }> {
  const u = (
    await ctx.db.tx(
      (q) => q.query<{ email: string | null; phone: string | null; password_hash: string | null; email_verified_at: Date | null; phone_verified_at: Date | null }>(
        'select email, phone, password_hash, email_verified_at, phone_verified_at from users where id = $1 and deleted_at is null',
        [userId],
      ),
      { privileged: true },
    )
  ).rows[0];
  if (!u) return { hash: null };
  // Email first: it is free, and a verified address belongs to the owner as much as the number does.
  const target = u.email && u.email_verified_at ? { to: u.email, channel: 'email' as const } : u.phone && u.phone_verified_at ? { to: u.phone, channel: 'sms' as const } : undefined;
  return { hash: u.password_hash, target };
}

/** Throws unless the proof is right. Wrong tries are limited per account. */
export async function requireOwner(ctx: Ctx, _req: FastifyRequest, user: AuthUser, proof: Proof): Promise<void> {
  if (!proof.password && !proof.code) {
    throw E.forbidden('Confirm it is you with your password or a code first. If the app does not ask for one, update it or use the website.', 'confirm_required');
  }
  await ctx.limiter.enforce(`confirm:u:${user.id}`, 10, 900);
  const { hash, target } = await confirmTarget(ctx, user.id);
  if (proof.password) {
    if (hash && (await ctx.d.hasher.verify(hash, proof.password))) return;
    throw E.forbidden('That password is not right', 'wrong_password');
  }
  if (target && (await verifyCode(ctx, { target: target.to, purpose: 'confirm', code: proof.code! }))) return;
  throw E.badRequest('That code is not right or has expired');
}

/** "r•••@gmail.com" / "•••• 8229": enough to know where to look, not enough to learn the address. */
export function maskTarget(to: string): string {
  const at = to.indexOf('@');
  return at > 0 ? `${to[0]}•••${to.slice(at)}` : `•••• ${to.slice(-4)}`;
}
