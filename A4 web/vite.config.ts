import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const appRoot = fileURLToPath(new URL('..', import.meta.url));

/**
 * The web app shares the phone app's document generators (../src/lib/printables, bills, …),
 * so `@/…` points at the phone app's src folder, exactly as it does there. Web-only code uses `~/…`.
 */
/**
 * The phone app's tattoo flash list (src/constants/tattoos/flash.ts) loads each PNG with Metro's
 * `require()`. Turn those into ES imports so the web reads the same list and gets hashed image URLs.
 */
function flashRequires(): Plugin {
  return {
    name: 'a4-flash-requires',
    enforce: 'pre',
    transform(code, id) {
      if (!/[\\/]src[\\/]constants[\\/]tattoos[\\/]flash\.ts$/.test(id.split('?')[0])) return null;
      const imports: string[] = [];
      const body = code.replace(/require\((['"])([^'"]+\.png)\1\)/g, (_match, _quote, path: string) => {
        const name = `__flash${imports.length}`;
        imports.push(`import ${name} from ${JSON.stringify(path)};`);
        return name;
      });
      return { code: `${imports.join('\n')}\n${body}`, map: null };
    },
  };
}

export default defineConfig({
  // Use the web's own tsconfig for every file, also the shared ../src ones, so a build without the phone app's
  // node_modules (Vercel) does not need expo/tsconfig.base.
  tsconfig: fileURLToPath(new URL('./tsconfig.json', import.meta.url)),
  plugins: [flashRequires(), react()],
  // Shared phone-app constants read Expo's public env vars (src/constants/store.ts); the browser has no `process`.
  define: {
    __APP_VERSION__: JSON.stringify((JSON.parse(readFileSync(`${appRoot}app.json`, 'utf8')) as { expo: { version: string } }).expo.version),
    'process.env.EXPO_PUBLIC_STORE_EMAIL': JSON.stringify(process.env.EXPO_PUBLIC_STORE_EMAIL ?? ''),
  },
  resolve: {
    // Shared ../src files import these; resolve them from the web's node_modules (the phone's may be absent).
    dedupe: ['qrcode-generator', 'react', 'react-dom', 'pdf-lib', 'marked', 'mammoth', 'xlsx', 'jszip', 'fflate', '@pdfsmaller/pdf-encrypt-lite', '@pdfsmaller/pdf-decrypt'],
    alias: [
      // Phone-only modules the shared generators import, swapped for web versions.
      { find: /^@\/lib\/printables\/image-data$/, replacement: fileURLToPath(new URL('./src/shims/image-data.ts', import.meta.url)) },
      { find: /^@\/assets\//, replacement: `${appRoot}assets/` },
      { find: /^@\//, replacement: `${appRoot}src/` },
      { find: /^~\//, replacement: fileURLToPath(new URL('./src/', import.meta.url)) },
    ],
  },
  build: {
    rolldownOptions: {
      output: {
        // Pages are split per route (React.lazy); the shared libraries get their own long-lived chunks.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 30 },
            { name: 'router', test: /node_modules[\\/](react-router|cookie)[\\/]/, priority: 25 },
            { name: 'motion', test: /node_modules[\\/](motion|motion-dom|motion-utils|framer-motion|lenis)[\\/]/, priority: 20 },
            // The printer's rasteriser and renderer (pako, modern-screenshot) only load when something prints,
            // so they are kept apart from the small status / connect code the header and sidebar read on every page.
            // render.ts / encode.ts are left out of both groups: they are only imported dynamically, and a group would
            // also capture their dependencies (the shared document helpers every tool page uses).
            { name: 'printer-render', test: /node_modules[\\/](pako|modern-screenshot)[\\/]/, priority: 16 },
            { name: 'printer', test: /[\\/]A4 web[\\/]src[\\/]lib[\\/]printer[\\/](?!render\.ts|encode\.ts)/, priority: 15 },
          ],
        },
      },
    },
  },
  server: {
    port: 5180,
    host: true,
    fs: { allow: [appRoot] },
  },
});
