import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export interface SealedKey { ciphertext: Buffer; iv: Buffer; tag: Buffer }

// The user id and provider are bound in as associated data, so a row copied to another user or provider never decrypts.
const aad = (userId: string, provider: string) => Buffer.from(`seznik-assistant:${userId}:${provider}`, 'utf8');

/** AES-256-GCM with a fresh 12-byte IV per key. */
export function sealKey(secret: Buffer, userId: string, provider: string, key: string): SealedKey {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', secret, iv);
  c.setAAD(aad(userId, provider));
  const ciphertext = Buffer.concat([c.update(key, 'utf8'), c.final()]);
  return { ciphertext, iv, tag: c.getAuthTag() };
}

/** The plain key, or null when the secret changed or the row was tampered with. */
export function openKey(secret: Buffer, userId: string, provider: string, s: SealedKey): string | null {
  try {
    const d = createDecipheriv('aes-256-gcm', secret, s.iv);
    d.setAAD(aad(userId, provider));
    d.setAuthTag(s.tag);
    return Buffer.concat([d.update(s.ciphertext), d.final()]).toString('utf8');
  } catch {
    return null;
  }
}

/** "sk-ant-…abcd", "sk-…abcd", "AIza…abcd": enough to recognise a key, never enough to use it. */
export function keyPreview(key: string): string {
  const head = /^(sk-ant-|sk-|AIza)/.exec(key)?.[1] ?? '';
  return `${head}…${key.slice(-4)}`;
}
