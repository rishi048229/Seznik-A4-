// Bundles the API, worker and migration runner into dist/server/*.js (one file each).
// Only @node-rs/argon2 stays external: it ships native binaries, so the Docker image installs it separately.
import { build } from 'esbuild';
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';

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

// The MCP App widget (written by the website build into server/mcp-app/). The server reads it next to main.js;
// without it the MCP server serves a small placeholder page.
const widget = new URL('../server/mcp-app/workspace.html', import.meta.url);
if (existsSync(widget)) {
  mkdirSync(new URL('../dist/server/mcp-app', import.meta.url), { recursive: true });
  copyFileSync(widget, new URL('../dist/server/mcp-app/workspace.html', import.meta.url));
  console.log('copied server/mcp-app/workspace.html');
} else {
  console.warn('server/mcp-app/workspace.html is missing: the MCP workspace view will be a placeholder');
}
