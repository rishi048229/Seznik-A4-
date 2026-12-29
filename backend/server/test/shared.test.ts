import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

// server/shared/bills/* are copies of the app's src/lib/bills/{types,gst}.ts (the Docker image cannot see ../src).
// This fails when someone changes the app's bill maths without re-running `node scripts/sync-shared.mjs`.
const backend = join(__dirname, '..', '..');
const appSource = join(backend, '..', 'src', 'lib', 'bills', 'gst.ts');

describe('shared app code (bills, canvas, plans)', () => {
  test.skipIf(!existsSync(appSource))('server/shared matches src/lib (bills, canvas and plan.ts)', () => {
    const r = spawnSync(process.execPath, [join(backend, 'scripts', 'sync-shared.mjs'), '--check'], { cwd: backend, encoding: 'utf8' });
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
  });
});
