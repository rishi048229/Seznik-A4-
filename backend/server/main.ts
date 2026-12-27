import { buildApp } from './app';
import { buildProdDeps } from './boot';
import { loadConfig } from './config';

async function main() {
  const cfg = loadConfig();
  const { deps, close } = await buildProdDeps(cfg);
  const { app } = await buildApp(deps);
  let closing = false;
  const shutdown = async (sig: string, code = 0) => {
    if (closing) return;
    closing = true;
    app.log.info({ sig }, 'shutting down');
    const force = setTimeout(() => process.exit(1), 15_000);
    force.unref();
    try {
      await app.close(); // stops accepting, drains requests, closes websockets
      await close();
      process.exit(code);
    } catch {
      process.exit(1);
    }
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
  // One forgotten promise must not take every user's request down; an unknown throw leaves unknown state: restart.
  process.on('unhandledRejection', (e: any) => app.log.error({ name: e?.name, code: e?.code, stack: String(e?.stack ?? '').slice(0, 2000) }, 'unhandled rejection'));
  process.on('uncaughtException', (e: any) => {
    app.log.fatal({ name: e?.name, code: e?.code, stack: String(e?.stack ?? '').slice(0, 2000) }, 'uncaught exception');
    process.exitCode = 1;
    void shutdown('uncaughtException', 1);
  });
  await app.listen({ host: cfg.host, port: cfg.port });
}

main().catch((e) => {
  // Config errors list every missing setting (never their values); other errors: first line only.
  const msg = String(e?.message ?? e);
  console.error(JSON.stringify({ msg: 'failed to start', error: msg.startsWith('Invalid configuration') ? msg : msg.split('\n')[0] }));
  if (msg.startsWith('Invalid configuration')) console.error(msg);
  process.exit(1);
});
