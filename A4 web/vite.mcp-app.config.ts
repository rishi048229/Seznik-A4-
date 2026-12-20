import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * The Seznik MCP App: ONE self-contained HTML file (scripts and styles inlined) that the MCP server serves as
 * its `ui://` resource. `npm run build:mcp-app` writes it to backend/server/mcp-app/workspace.html.
 * Entry: src/mcp-app/workspace.html. Same `@/` (phone app src) and `~/` (web src) aliases as the site.
 */
const appRoot = fileURLToPath(new URL('..', import.meta.url));
const entryDir = fileURLToPath(new URL('./src/mcp-app/', import.meta.url));
const outDir = fileURLToPath(new URL('../backend/server/mcp-app/', import.meta.url));

export default defineConfig({
  root: entryDir,
  base: './',
  tsconfig: fileURLToPath(new URL('./tsconfig.json', import.meta.url)),
  plugins: [react(), viteSingleFile({ removeViteModuleLoader: true })],
  resolve: {
    dedupe: ['qrcode-generator', 'react', 'react-dom'],
    alias: [
      { find: /^@\/lib\/printables\/image-data$/, replacement: fileURLToPath(new URL('./src/shims/image-data.ts', import.meta.url)) },
      { find: /^@\/assets\//, replacement: `${appRoot}assets/` },
      { find: /^@\//, replacement: `${appRoot}src/` },
      { find: /^~\//, replacement: fileURLToPath(new URL('./src/', import.meta.url)) },
    ],
  },
  build: {
    outDir,
    // The folder belongs to the backend: only replace our own file.
    emptyOutDir: false,
    target: 'es2022',
    reportCompressedSize: true,
    rolldownOptions: { input: `${entryDir}workspace.html` },
  },
});
