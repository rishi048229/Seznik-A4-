// Local dev server: the real Fastify app on an in-process Postgres (PGlite), no accounts, no network.
//   npm run dev:server        -> http://127.0.0.1:8787   (restart = empty database unless DEV_DB_DIR is set)
// Dev conveniences (all refuse to run outside NODE_ENV=development):
//   Authorization: Bearer dev-<name>   fake login, user gets the Plus plan
//   GET /dev/outbox                    the emails and SMS "sent" so far (read the codes here)
//   POST /dev/plan {email, plan}       change a plan
//   Google token "dev-google:<email>:<sub>"
import { buildApp } from './app';
import type { GoogleVerifier } from './ports';
import { makeKit } from './testkit';

async function main() {
  process.env.NODE_ENV = 'development';
  process.env.DEV_AUTH ??= '1';
  process.env.CORS_ORIGINS ??= 'http://localhost:5173,http://localhost:5180,http://127.0.0.1:5180';
  const port = Number(process.env.PORT ?? 8787);
  process.env.PUBLIC_API_URL ??= `http://127.0.0.1:${port}`;

  const devGoogle: GoogleVerifier = {
    async verify(t) {
      const m = /^dev-google:([^:]+):(.+)$/.exec(t);
      if (!m) throw Object.assign(new Error('bad dev google token'), { statusCode: 401 });
      return { sub: m[2], email: m[1], emailVerified: true, name: m[1].split('@')[0] };
    },
  };
  const kit = await makeKit({ env: process.env, rls: true, dev: true, printMail: true, google: devGoogle, dataDir: process.env.DEV_DB_DIR, clock: { t: 0, now: () => Date.now(), advance() {} } });
  const { app } = await buildApp(kit.deps);
  await app.listen({ host: kit.deps.config.host, port });
  console.log(`Seznik A4 dev API on http://${kit.deps.config.host}:${port}  (Bearer dev-<name>, GET /dev/outbox)`);
  const stop = async () => {
    await app.close();
    await kit.handle.db.close();
    process.exit(0);
  };
  process.on('SIGINT', () => void stop());
  process.on('SIGTERM', () => void stop());
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
