#!/usr/bin/env node
/**
 * Exports the current JS bundle and assets as a new over-the-air update for
 * the local update server (scripts/ota/server.js).
 *
 *   npm run ota:publish
 *
 * Writes ota-updates/<runtimeVersion>/<timestamp>/. Phones running an APK with the
 * same runtimeVersion pick it up the next time the app starts, or from
 * Me → App updates.
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..', '..');
const run = (command) => execSync(command, { cwd: projectRoot, stdio: ['ignore', 'pipe', 'inherit'] }).toString();

const config = JSON.parse(run('npx expo config --type public --json'));
const runtimeVersion = resolveRuntimeVersion(config);
const stamp = String(Date.now());
const outDir = path.join(projectRoot, 'ota-updates', runtimeVersion, stamp);

console.log(`Exporting update for runtime ${runtimeVersion} ...`);
execSync(`npx expo export --platform android --output-dir "${outDir}"`, { cwd: projectRoot, stdio: 'inherit' });
fs.writeFileSync(path.join(outDir, 'expoConfig.json'), JSON.stringify(config));

console.log(`\nPublished update ${stamp} for runtime ${runtimeVersion}.`);
console.log('Phones pick it up on their next launch, or from Me → App updates.');

function resolveRuntimeVersion(expoConfig) {
  const runtime = expoConfig.runtimeVersion;
  if (typeof runtime === 'string') return runtime;
  if (runtime && runtime.policy === 'appVersion') return expoConfig.version;
  throw new Error(
    `Unsupported runtimeVersion ${JSON.stringify(runtime)}. Use a string or { "policy": "appVersion" } in app.json.`
  );
}
