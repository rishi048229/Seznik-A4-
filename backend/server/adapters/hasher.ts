import type { PasswordHasher } from '../ports';

/** argon2id via @node-rs/argon2 (prebuilt binaries for Windows and Linux, no compiling). */
export async function createArgon2Hasher(p: { memoryCost: number; timeCost: number }): Promise<PasswordHasher> {
  const argon = await import('@node-rs/argon2');
  const opts = { algorithm: argon.Algorithm.Argon2id, memoryCost: p.memoryCost, timeCost: p.timeCost, parallelism: 1 };
  return {
    hash: (pw) => argon.hash(pw, opts),
    async verify(hash, pw) {
      try {
        return await argon.verify(hash, pw);
      } catch {
        return false;
      }
    },
  };
}
