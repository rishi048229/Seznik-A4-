// Fails while the legal pages still have blanks. Run before a public launch: npm run check:legal
import { readFileSync } from 'node:fs';

const text = readFileSync(new URL('./src/legal-details.ts', import.meta.url), 'utf8');
const missing = [...text.matchAll(/^\s{2}(\w+): null,/gm)].map((m) => m[1]);
if (!/^(?!#).*VITE_SUPPORT_EMAIL=\S+@\S+/m.test(process.env.VITE_SUPPORT_EMAIL ? `VITE_SUPPORT_EMAIL=${process.env.VITE_SUPPORT_EMAIL}` : '')) missing.push('VITE_SUPPORT_EMAIL (support email, set in Vercel)');
if (missing.length) {
  console.error(`Legal pages are not ready. Missing: ${missing.join(', ')}`);
  process.exit(1);
}
console.log('Legal details are complete.');
