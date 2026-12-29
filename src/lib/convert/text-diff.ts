import { escapeHtml } from '@/lib/documents/html';

import { docHtml } from './doc-html';

/**
 * Compare two versions of a document's text: a word-level diff (Myers' algorithm, O(ND)) and an A4 report
 * that marks what was removed (red, struck through) and added (green, underlined). Pure TypeScript.
 */

export type DiffOp = { type: 'same' | 'add' | 'remove'; text: string };

/** Myers diff of two token lists. */
export function diffTokens(a: string[], b: string[]): DiffOp[] {
  const n = a.length;
  const m = b.length;
  const max = n + m;
  // Cap the work on very different texts: fall back to remove-all/add-all.
  const limit = Math.min(max, 2000);
  const v = new Int32Array(2 * limit + 2);
  const trace: Int32Array[] = [];
  let found = -1;
  for (let d = 0; d <= limit; d += 1) {
    trace.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      const i = k + limit;
      let x = k === -d || (k !== d && v[i - 1] < v[i + 1]) ? v[i + 1] : v[i - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x += 1;
        y += 1;
      }
      v[i] = x;
      if (x >= n && y >= m) {
        found = d;
        break;
      }
    }
    if (found >= 0) break;
  }
  if (found < 0) return [...(n ? [{ type: 'remove' as const, text: a.join('') }] : []), ...(m ? [{ type: 'add' as const, text: b.join('') }] : [])];
  // Walk back through the trace.
  const ops: DiffOp[] = [];
  let x = n;
  let y = m;
  for (let d = found; d > 0; d -= 1) {
    const vd = trace[d];
    const k = x - y;
    const i = k + limit;
    const prevK = k === -d || (k !== d && vd[i - 1] < vd[i + 1]) ? k + 1 : k - 1;
    const prevX = vd[prevK + limit];
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      ops.push({ type: 'same', text: a[x - 1] });
      x -= 1;
      y -= 1;
    }
    if (x === prevX) ops.push({ type: 'add', text: b[y - 1] });
    else ops.push({ type: 'remove', text: a[x - 1] });
    x = prevX;
    y = prevY;
  }
  while (x > 0 && y > 0) {
    ops.push({ type: 'same', text: a[x - 1] });
    x -= 1;
    y -= 1;
  }
  ops.reverse();
  // Join neighbours of the same kind.
  const out: DiffOp[] = [];
  for (const op of ops) {
    const last = out[out.length - 1];
    if (last && last.type === op.type) last.text += op.text;
    else out.push({ ...op });
  }
  return out;
}

/** Words with their following spaces kept, so the diff can be printed back as text. */
export function tokenize(text: string) {
  return text.replace(/\r\n?/g, '\n').match(/\S+\s*|\s+/g) ?? [];
}

export type DiffStats = { added: number; removed: number; same: number };

const words = (s: string) => (s.match(/\S+/g) ?? []).length;

/** Diffs two texts, page by page when both have the same number of pages (much faster on long files). */
export function diffTexts(a: string[], b: string[]): { ops: DiffOp[]; stats: DiffStats } {
  const pairs: [string, string][] = a.length === b.length ? a.map((t, i) => [t, b[i]]) : [[a.join('\n\n'), b.join('\n\n')]];
  const ops: DiffOp[] = [];
  const push = (op: DiffOp) => {
    const last = ops[ops.length - 1];
    if (last?.type === op.type) last.text += op.text;
    else ops.push({ ...op });
  };
  for (const [i, [x, y]] of pairs.entries()) {
    if (i) push({ type: 'same', text: '\n\n' });
    for (const op of diffTokens(tokenize(x), tokenize(y))) push(op);
  }
  const stats = { added: 0, removed: 0, same: 0 };
  for (const op of ops) stats[op.type === 'add' ? 'added' : op.type === 'remove' ? 'removed' : 'same'] += words(op.text);
  return { ops, stats };
}

/** The comparison as a printable A4 report. Long unchanged stretches are shortened. */
export function diffReportHtml(ops: DiffOp[], stats: DiffStats, names: { before: string; after: string }) {
  const parts: string[] = [];
  for (const [i, op] of ops.entries()) {
    const html = escapeHtml(op.text);
    if (op.type === 'add') parts.push(`<ins>${html}</ins>`);
    else if (op.type === 'remove') parts.push(`<del>${html}</del>`);
    else {
      const t = op.text;
      if (t.length > 700) {
        // Cut between words, never inside one. The first and last stretch show no text on their outer side.
        const headEnd = i === 0 ? 0 : t.slice(0, 260).search(/\s\S*$/) + 1;
        const tailStart = i === ops.length - 1 ? t.length : t.length - 260 + Math.max(0, t.slice(-260).search(/\s/));
        parts.push(`${escapeHtml(t.slice(0, headEnd))}<span class="gap">… ${words(t.slice(headEnd, tailStart)).toLocaleString('en-IN')} unchanged words …</span>${escapeHtml(t.slice(tailStart).trimStart())}`);
      } else parts.push(html);
    }
  }
  const total = stats.added + stats.removed;
  const summary = total
    ? `<p class="sum"><span class="a">+${stats.added.toLocaleString('en-IN')} words added</span> <span class="r">−${stats.removed.toLocaleString('en-IN')} removed</span> <span>${stats.same.toLocaleString('en-IN')} unchanged</span></p>`
    : `<p class="sum">No differences in the text.</p>`;
  const body = `
    <h1>Comparison</h1>
    <table class="names"><tr><th>Before</th><td>${escapeHtml(names.before)}</td></tr><tr><th>After</th><td>${escapeHtml(names.after)}</td></tr></table>
    ${summary}
    <p class="legend"><del>removed text</del> <ins>added text</ins></p>
    <div class="diff">${parts.join('')}</div>`;
  const css = `
    .names { width: auto; font-size: 0.95em; } .names th { width: 5em; }
    .sum span { margin-right: 1.2em; font-weight: 700; } .sum .a { color: #0a7a35; } .sum .r { color: #b3261e; }
    .legend { font-size: 0.85em; color: #555; }
    .diff { white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.55; }
    ins { background: #d6f5df; color: #064d22; text-decoration: underline; text-decoration-thickness: 1.5px; }
    del { background: #fde0dc; color: #8c1d18; text-decoration: line-through; }
    .gap { display: block; margin: 0.6em 0; color: #777; font-style: italic; text-align: center; }
  `;
  return docHtml(body, { margin: 'normal', fontPt: 10.5 }, css);
}
