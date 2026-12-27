import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['test/**/*.test.ts', 'server/test/**/*.test.ts'], environment: 'node', testTimeout: 20_000, hookTimeout: 60_000, maxWorkers: '50%' },
});
