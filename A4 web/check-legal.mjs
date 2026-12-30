// Fails while the legal pages still have blanks. Run before a public launch: npm run check:legal
import { readFileSync } from 'node:fs';

const text = readFileSync(new URL('./src/legal-details.ts', import.meta.url), 'utf8');
const missing = [...text.matchAll(/^\s{2}(\w+): null,/gm)].map((m) => m[1]);
const site = readFileSync(new URL('./src/site.ts', import.meta.url), 'utf8');
const email = process.env.VITE_SUPPORT_EMAIL || site.match(/VITE_SUPPORT_EMAIL \|\| '([^']*)'/)?.[1] || '';
if (!/^\S+@\S+\.\S+$/.test(email)) missing.push('support email (src/site.ts, or VITE_SUPPORT_EMAIL in Vercel)');
if (missing.length) {
  console.error(`Legal pages are not ready. Missing: ${missing.join(', ')}`);
  process.exit(1);
}
console.log('Legal details are complete.');
