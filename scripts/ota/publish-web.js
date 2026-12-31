#!/usr/bin/env node
/**
 * Over-the-air updates (Expo Updates protocol v1) as plain signed files on our website. Phones with the same app
 * version take the newest one when the app starts.
 *
 *   npm run ota:publish              make an update from the code as it is now
 *   npm run ota:publish -- --start   a new app version: "no update yet", and remember its native code
 *   npm run ota:publish -- --undo    phones go back to what came with the app
 *
 * Everything lands in "A4 web/public/app-updates/<version>/" and goes live with the next website deploy.
 * Only JavaScript and pictures can change this way. When native code changed since --start, this stops: raise the
 * version in app.json and send a new bundle to Google Play.
 *
 * The private key is NOT in the project: A4_OTA_KEY, or seznik-a4-keys/app-updates/private-key.pem in the home
 * folder. Without it no update can ever be sent to the apps that are out: keep a second copy.
 */
const { execSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const keyFile = process.env.A4_OTA_KEY || path.join(os.homedir(), 'seznik-a4-keys', 'app-updates', 'private-key.pem');
const mode = process.argv.includes('--start') ? 'start' : process.argv.includes('--undo') ? 'undo' : 'update';
/** vercel.json sends the update files with this boundary. */
const BOUNDARY = 'seznik-a4-update';
const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', ttf: 'font/ttf', otf: 'font/otf', json: 'application/json', mp3: 'audio/mpeg', html: 'text/html' };

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
if (!fs.existsSync(keyFile)) fail(`The signing key is missing: ${keyFile}`);
const key = fs.readFileSync(keyFile, 'utf8');
const certificate = new crypto.X509Certificate(fs.readFileSync(path.join(root, 'certs', 'app-updates.crt')));
if (!certificate.checkPrivateKey(crypto.createPrivateKey(key))) fail('This key does not belong to certs/app-updates.crt: phones would refuse the update.');

// Developer addresses must never end up in an update; .env.production has the real ones.
const env = { ...process.env, NODE_ENV: 'production' };
for (const name of Object.keys(env)) if (/^(EXPO_PUBLIC_|A4_OTA$|A4_OTA_URL$)/.test(name)) delete env[name];
const localEnv = path.join(root, '.env.local');
if (mode === 'update' && fs.existsSync(localEnv) && /^\s*EXPO_PUBLIC_/m.test(fs.readFileSync(localEnv, 'utf8'))) fail('.env.local has EXPO_PUBLIC_ values and would win over .env.production. Move them away first.');

const config = JSON.parse(execSync('npx expo config --type public --json', { cwd: root, env, maxBuffer: 1 << 26 }).toString());
const version = config.version;
const site = path.join(root, 'A4 web', 'public', 'app-updates');
const dir = path.join(site, version);
const nativeFile = path.join(dir, 'native.txt');

/** Changes whenever something that needs a new app from the store changes. */
function nativeCode() {
  const hash = crypto.createHash('sha256');
  const files = [];
  const walk = (folder) => {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      if (['node_modules', '.gradle', 'build', '.cxx'].includes(entry.name)) continue;
      const full = path.join(folder, entry.name);
      if (entry.isDirectory()) walk(full);
      else files.push(full);
    }
  };
  for (const folder of ['modules', 'plugins']) if (fs.existsSync(path.join(root, folder))) walk(path.join(root, folder));
  for (const file of files.sort()) {
    const text = fs.readFileSync(file);
    hash.update(path.relative(root, file).split(path.sep).join('/')).update(/\.(kt|java|js|ts|tsx|json|xml|gradle|pro|cpp|h|swift)$/.test(file) ? text.toString('utf8').replace(/\r/g, '') : text);
  }
  const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8')).packages;
  for (const name of Object.keys(lock).sort()) {
    const folder = path.join(root, name);
    // Only packages with native Android code matter.
    if (name && (fs.existsSync(path.join(folder, 'android')) || fs.existsSync(path.join(folder, 'expo-module.config.json')))) hash.update(`${name}@${lock[name].version}`);
  }
  hash.update(JSON.stringify(config.android?.permissions ?? null)).update(JSON.stringify(config.plugins ?? null));
  return hash.digest('hex');
}

/** One signed part, as the app expects it. */
function save(name, json) {
  const body = JSON.stringify(json);
  const signature = crypto.sign('sha256', Buffer.from(body), key).toString('base64');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'android.update'),
    `--${BOUNDARY}\r\nContent-Disposition: form-data; name="${name}"\r\nContent-Type: application/json; charset=utf-8\r\n` +
      `expo-signature: sig="${signature}", keyid="main"\r\n\r\n${body}\r\n--${BOUNDARY}--\r\n`
  );
}

if (mode === 'start') {
  save('directive', { type: 'noUpdateAvailable' });
  fs.writeFileSync(nativeFile, `${nativeCode()}\n`);
  console.log(`Version ${version} is ready for updates. Nothing is sent to phones yet.`);
  process.exit(0);
}
if (!fs.existsSync(nativeFile)) fail(`Run "npm run ota:publish -- --start" once for version ${version}, when its app is built.`);
if (mode === 'undo') {
  save('directive', { type: 'rollBackToEmbedded', parameters: { commitTime: new Date().toISOString() } });
  console.log(`Phones with version ${version} go back to what came with the app, after the next website deploy.`);
  process.exit(0);
}
if (fs.readFileSync(nativeFile, 'utf8').trim() !== nativeCode()) fail(`Native code changed since version ${version} was built. Raise the version in app.json and send a new bundle to Google Play.`);

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'a4-update-'));
execSync(`npx expo export --platform android --output-dir "${out}"`, { cwd: root, env, stdio: 'inherit' });
const metadata = JSON.parse(fs.readFileSync(path.join(out, 'metadata.json'), 'utf8')).fileMetadata.android;
const store = path.join(site, 'files');
fs.mkdirSync(store, { recursive: true });
const base = `${(process.env.A4_OTA_SITE || new URL(config.updates.url).origin).replace(/\/$/, '')}/app-updates/files`;
/** Named after what is in it, so a file that did not change is not stored or downloaded again. */
const entry = (file, ext, type) => {
  const data = fs.readFileSync(path.join(out, file));
  const name = `${crypto.createHash('sha256').update(data).digest('hex').slice(0, 40)}.${ext}`;
  if (!fs.existsSync(path.join(store, name))) fs.writeFileSync(path.join(store, name), data);
  return { hash: crypto.createHash('sha256').update(data).digest('base64url'), key: crypto.createHash('md5').update(data).digest('hex'), fileExtension: `.${ext}`, contentType: type, url: `${base}/${name}` };
};
const manifest = {
  id: crypto.randomUUID(),
  createdAt: new Date().toISOString(),
  runtimeVersion: version,
  launchAsset: entry(metadata.bundle, 'hbc', 'application/javascript'),
  assets: metadata.assets.map((a) => entry(a.path, a.ext, TYPES[a.ext] ?? 'application/octet-stream')),
  metadata: {},
  extra: { expoClient: config },
};
save('manifest', manifest);
fs.rmSync(out, { recursive: true, force: true });

// Files no version uses any more are removed.
const used = new Set();
for (const v of fs.readdirSync(site)) {
  const file = path.join(site, v, 'android.update');
  if (v !== 'files' && fs.existsSync(file)) for (const m of fs.readFileSync(file, 'utf8').matchAll(/app-updates\/files\/([\w.]+)/g)) used.add(m[1]);
}
for (const name of fs.readdirSync(store)) if (!used.has(name)) fs.unlinkSync(path.join(store, name));
console.log(`\nUpdate ${manifest.id} for version ${version} is ready. It reaches phones after the next website deploy.`);
