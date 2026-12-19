import { buildApp } from './app';
import { buildProdDeps } from './boot';
import { loadConfig } from './config';

async function main() {
  const cfg = loadConfig();
  const { deps, close } = await buildProdDeps(cfg);
  const { app } = await buildApp(deps);
  let closing = false;
  const shutdown = async (sig: string) => {
    if (closing) return;
    closing = true;
    app.log.info({ sig }, 'shutting down');
    const force = setTimeout(() => process.exit(1), 15_000);
    force.unref();
    try {
      await app.close(); // stops accepting, drains requests, closes websockets
      await close();
      process.exit(0);
    } catch {
      process.exit(1);
    }
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
  await app.listen({ host: cfg.host, port: cfg.port });
}

main().catch((e) => {
  // Config errors list every missing setting (never their values); other errors: first line only.
  const msg = String(e?.message ?? e);
  console.error(JSON.stringify({ msg: 'failed to start', error: msg.startsWith('Invalid configuration') ? msg : msg.split('\n')[0] }));
  if (msg.startsWith('Invalid configuration')) console.error(msg);
  process.exit(1);
});
