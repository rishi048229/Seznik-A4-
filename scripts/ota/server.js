#!/usr/bin/env node
/**
 * Local over-the-air update server for A4 Print (Expo Updates protocol v1).
 * Nothing goes through Expo's servers: phones download updates from this PC.
 *
 *   npm run ota:publish   export the current JS and assets as a new update
 *   npm run ota:serve     serve the newest update to phones on the same Wi-Fi
 *
 * Updates live in ota-updates/<runtimeVersion>/<timestamp>/ (written by publish.js).
 * A phone only takes updates whose runtimeVersion matches its APK (app.json "version"),
 * so a change to native code needs a new APK and a new version number.
 *
 * Environment: OTA_PORT (default 3010).
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..', 'ota-updates');
const PORT = Number(process.env.OTA_PORT || 3010);

const MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  ttf: 'font/ttf',
  otf: 'font/otf',
  woff: 'font/woff',
  woff2: 'font/woff2',
  json: 'application/json',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
};

function latestUpdateDir(runtimeVersion) {
  const dir = path.join(ROOT, safeSegment(runtimeVersion));
  if (!fs.existsSync(dir)) return null;
  const builds = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^\d+$/.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => Number(b) - Number(a));
  return builds.length ? path.join(dir, builds[0]) : null;
}

function safeSegment(value) {
  if (!/^[A-Za-z0-9._-]+$/.test(value) || value === '.' || value === '..') {
    throw new HttpError(400, 'Bad runtime version');
  }
  return value;
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sha256Base64Url(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('base64url');
}

function md5Hex(buffer) {
  return crypto.createHash('md5').update(buffer).digest('hex');
}

function uuidFromHash(hex) {
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function assetEntry(baseUrl, runtimeVersion, updateDir, relativePath, ext, isLaunchAsset) {
  const file = fs.readFileSync(path.join(updateDir, relativePath));
  const query = new URLSearchParams({
    runtimeVersion,
    update: path.basename(updateDir),
    file: relativePath.split(path.sep).join('/'),
  });
  return {
    hash: sha256Base64Url(file),
    key: md5Hex(file),
    fileExtension: `.${ext}`,
    contentType: isLaunchAsset ? 'application/javascript' : MIME[ext] || 'application/octet-stream',
    url: `${baseUrl}/api/assets?${query}`,
  };
}

function buildManifest(baseUrl, runtimeVersion, platform, updateDir) {
  const metadataBuffer = fs.readFileSync(path.join(updateDir, 'metadata.json'));
  const metadata = JSON.parse(metadataBuffer.toString('utf8'));
  const files = metadata.fileMetadata && metadata.fileMetadata[platform];
  if (!files) throw new HttpError(404, `No ${platform} bundle in this update`);
  const expoConfigPath = path.join(updateDir, 'expoConfig.json');
  const expoClient = fs.existsSync(expoConfigPath) ? JSON.parse(fs.readFileSync(expoConfigPath, 'utf8')) : {};

  return {
    id: uuidFromHash(crypto.createHash('sha256').update(metadataBuffer).digest('hex')),
    createdAt: new Date(Number(path.basename(updateDir))).toISOString(),
    runtimeVersion,
    launchAsset: assetEntry(baseUrl, runtimeVersion, updateDir, files.bundle, 'bundle', true),
    assets: (files.assets || []).map((asset) =>
      assetEntry(baseUrl, runtimeVersion, updateDir, asset.path, asset.ext, false)
    ),
    metadata: {},
    extra: { expoClient },
  };
}

function sendMultipart(res, parts) {
  const boundary = `a4print-${crypto.randomBytes(8).toString('hex')}`;
  const body =
    parts
      .map(
        ({ name, json }) =>
          `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n` +
          `Content-Type: application/json; charset=utf-8\r\n\r\n${JSON.stringify(json)}\r\n`
      )
      .join('') + `--${boundary}--\r\n`;
  res.writeHead(200, {
    'content-type': `multipart/mixed; boundary=${boundary}`,
    'expo-protocol-version': '1',
    'expo-sfv-version': '0',
    'cache-control': 'private, max-age=0',
  });
  res.end(body);
}

function handleManifest(req, res, url) {
  const platform = req.headers['expo-platform'] || url.searchParams.get('platform');
  const runtimeVersion = req.headers['expo-runtime-version'] || url.searchParams.get('runtime-version');
  if (platform !== 'android' && platform !== 'ios') throw new HttpError(400, 'Unsupported platform');
  if (!runtimeVersion) throw new HttpError(400, 'Missing runtime version');

  const updateDir = latestUpdateDir(runtimeVersion);
  if (!updateDir) {
    log(`manifest ${runtimeVersion}: nothing published yet`);
    sendMultipart(res, [{ name: 'directive', json: { type: 'noUpdateAvailable' } }]);
    return;
  }
  const baseUrl = `http://${req.headers.host}`;
  const manifest = buildManifest(baseUrl, runtimeVersion, platform, updateDir);
  if (req.headers['expo-current-update-id'] === manifest.id) {
    log(`manifest ${runtimeVersion}: phone is up to date (${manifest.id})`);
    sendMultipart(res, [{ name: 'directive', json: { type: 'noUpdateAvailable' } }]);
    return;
  }
  log(`manifest ${runtimeVersion}: sending update ${manifest.id} (${path.basename(updateDir)})`);
  sendMultipart(res, [
    { name: 'manifest', json: manifest },
    { name: 'extensions', json: { assetRequestHeaders: {} } },
  ]);
}

function handleAsset(res, url) {
  const runtimeVersion = safeSegment(url.searchParams.get('runtimeVersion') || '');
  const update = url.searchParams.get('update') || '';
  const file = url.searchParams.get('file') || '';
  if (!/^\d+$/.test(update)) throw new HttpError(400, 'Bad update');
  const updateDir = path.join(ROOT, runtimeVersion, update);
  const target = path.resolve(updateDir, file);
  if (!target.startsWith(updateDir + path.sep) || !fs.existsSync(target)) {
    throw new HttpError(404, 'Asset not found');
  }
  const ext = path.extname(target).slice(1).toLowerCase();
  const isBundle = target.includes(`${path.sep}_expo${path.sep}`);
  const data = fs.readFileSync(target);
  res.writeHead(200, {
    'content-type': isBundle ? 'application/javascript' : MIME[ext] || 'application/octet-stream',
    'content-length': data.length,
    'cache-control': 'public, max-age=31536000, immutable',
  });
  res.end(data);
}

function log(message) {
  console.log(`[${new Date().toLocaleTimeString()}] ${message}`);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (req.method !== 'GET') throw new HttpError(405, 'Method not allowed');
    if (url.pathname === '/api/manifest') return handleManifest(req, res, url);
    if (url.pathname === '/api/assets') return handleAsset(res, url);
    if (url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/plain' });
      res.end('A4 Print update server is running.\n');
      return;
    }
    throw new HttpError(404, 'Not found');
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    if (status === 500) console.error(error);
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: error.message }));
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const addresses = Object.values(require('os').networkInterfaces())
    .flat()
    .filter((entry) => entry && entry.family === 'IPv4' && !entry.internal)
    .map((entry) => `http://${entry.address}:${PORT}/api/manifest`);
  log(`A4 Print update server on port ${PORT}`);
  addresses.forEach((address) => log(`  ${address}`));
  log(`Serving from ${ROOT}`);
});
