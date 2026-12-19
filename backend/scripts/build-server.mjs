// Bundles the API, worker and migration runner into dist/server/*.js (one file each).
// Only @node-rs/argon2 stays external: it ships native binaries, so the Docker image installs it separately.
import { build } from 'esbuild';
import { rmSync } from 'node:fs';

rmSync(new URL('../dist/server', import.meta.url), { recursive: true, force: true });
await build({
  entryPoints: { main: 'server/main.ts', worker: 'server/worker.ts', migrate: 'server/migrate.ts', admin: 'server/admin.ts' },
  outdir: 'dist/server',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  sourcemap: true,
  external: ['@node-rs/argon2', '@electric-sql/pglite', 'pg-native', 'bufferutil', 'utf-8-validate'],
  logLevel: 'info',
});
