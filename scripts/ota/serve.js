#!/usr/bin/env node
/**
 * Serves "A4 web/public/app-updates" on this computer, the way the website does, to try an update on a test build
 * (A4_OTA=lan) before it goes live: npm run ota:serve. OTA_PORT, default 3010.
 */
const fs = require('fs');
const http = require('http');
const path = require('path');

const root = path.resolve(__dirname, '..', '..', 'A4 web', 'public');
const port = Number(process.env.OTA_PORT || 3010);
http
  .createServer((req, res) => {
    const file = path.join(root, path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    const ok = file.startsWith(path.join(root, 'app-updates')) && fs.existsSync(file) && fs.statSync(file).isFile();
    console.log(ok ? 200 : 404, req.url, req.headers['expo-current-update-id'] ? `running ${req.headers['expo-current-update-id']}` : '', req.headers['expo-fatal-error'] ?? '');
    if (!ok) return res.writeHead(404).end();
    if (file.endsWith('.update')) res.writeHead(200, { 'content-type': 'multipart/mixed; boundary=seznik-a4-update', 'expo-protocol-version': '1', 'expo-sfv-version': '0', 'cache-control': 'no-cache' });
    else res.writeHead(200, { 'content-type': 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  })
  .listen(port, () => console.log(`Updates at http://localhost:${port}/app-updates/`));
