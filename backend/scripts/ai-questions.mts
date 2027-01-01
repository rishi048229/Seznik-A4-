// Asks a real AI (Claude) every request we show people, through the Seznik MCP, and checks what really got saved.
// Uses the local test server with an empty database and the Claude Code program of the person who runs it.
//
//   npm run dev:server
//   CLAUDE_BIN=<claude program> npx tsx scripts/ai-questions.mts [only=<words>] [model=sonnet]
//
// Needs Claude plan usage: about 30 short questions.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { AI_PROMPTS } from '../../src/lib/ai-guide';

const API = 'http://127.0.0.1:8787';
const arg = (k: string) => process.argv.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1);
const CLAUDE = process.env.CLAUDE_BIN ?? 'claude';
const MODEL = arg('model') ?? 'sonnet';
/** Words, or several with | between them: only the questions that have one of them. */
const only = arg('only') ? new RegExp(arg('only')!, 'i') : null;
const AT_ONCE = 5;

const user = `dev-ai-${Date.now().toString(36)}`;
const asUser = { authorization: `Bearer ${user}`, 'content-type': 'application/json' };
const api = async (method: string, path: string, body?: unknown) => {
  const r = await fetch(API + path, { method, headers: asUser, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
};

const dir = mkdtempSync(join(tmpdir(), 'seznik-ai-'));
const { key } = await api('POST', '/v1/mcp/keys', { name: 'Claude', scopes: ['documents.read', 'documents.write', 'print'] });
writeFileSync(join(dir, 'mcp.json'), JSON.stringify({ mcpServers: { seznik: { type: 'http', url: `${API}/mcp`, headers: { Authorization: `Bearer ${key}` } } } }));
const mcp = new Client({ name: 'checker', version: '1' });
await mcp.connect(new StreamableHTTPClientTransport(new URL(`${API}/mcp`), { requestInit: { headers: { authorization: `Bearer ${key}` } } }));
const tool = async (name: string, args: Record<string, unknown>) => (await mcp.callTool({ name, arguments: args })) as any;
/** The printer stays "online" for two minutes after the device was last heard. */
const printerOn = () => api('PUT', '/v1/devices/me/printer', { deviceId: 'phone1', printer: { name: 'A4 Lite', state: 'ready' }, auto: false });

type Answer = { text: string; used: string[]; failed: string[]; ids: string[] };
/** One new chat with the AI: only the Seznik tools, no files, no other settings. */
function ask(question: string): Promise<Answer> {
  return new Promise((done) => {
    const p = spawn(
      CLAUDE,
      ['-p', '--model', MODEL, '--mcp-config', join(dir, 'mcp.json'), '--strict-mcp-config', '--tools', '', '--allowedTools', 'mcp__seznik', '--setting-sources', '', '--no-session-persistence', '--output-format', 'stream-json', '--verbose'],
      { cwd: dir, stdio: ['pipe', 'pipe', 'pipe'] },
    );
    let out = '';
    let err = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    const stop = setTimeout(() => p.kill(), 150_000);
    p.on('error', (e) => (err += e.message));
    p.on('close', () => {
      clearTimeout(stop);
      const a: Answer = { text: '', used: [], failed: [], ids: [] };
      const names = new Map<string, string>();
      for (const line of out.split('\n')) {
        let m: any;
        try {
          m = JSON.parse(line);
        } catch {
          continue;
        }
        for (const c of Array.isArray(m.message?.content) ? m.message.content : []) {
          if (c.type === 'tool_use') {
            names.set(c.id, String(c.name).replace('mcp__seznik__', ''));
            a.used.push(names.get(c.id)!);
          }
          if (c.type === 'tool_result') {
            const t = JSON.stringify(c.content);
            if (c.is_error) a.failed.push(`${names.get(c.tool_use_id)}: ${t.slice(0, 220)}`);
            a.ids.push(...(t.match(/design:[A-Za-z0-9_-]+/g) ?? []));
          }
        }
        if (m.type === 'result') a.text = String(m.result ?? m.subtype ?? '');
      }
      a.text ||= `NO ANSWER ${err.slice(0, 300)}`;
      done(a);
    });
    p.stdin.end(question);
  });
}

/** What must be true after each request. `null` = right. */
type Check = (a: Answer) => Promise<string | null> | string | null;
const pageOf = async (a: Answer) => {
  const id = a.ids.at(-1);
  return id ? String((await tool('get_document', { id })).structuredContent?.text ?? '') : '';
};
const page = (...words: RegExp[]): Check => async (a) => {
  if (!a.used.some((u) => u === 'create_document' || u === 'create_from_template')) return 'no page was made';
  const t = await pageOf(a);
  const miss = words.filter((w) => !w.test(t));
  return miss.length ? `the page misses ${miss.join(', ')}: ${t.slice(0, 200)}` : null;
};
const used = (name: string, ...words: RegExp[]): Check => (a) => (!a.used.includes(name) ? `did not use ${name}` : words.find((w) => !w.test(a.text)) ? `the answer misses ${words.find((w) => !w.test(a.text))}` : null);
const bills = async (q: string) => (await tool('search_documents', { kind: 'bill', query: q })).structuredContent.results as any[];
const noPrint: Check = (a) => (a.used.includes('print_document') ? 'it printed without being asked' : null);
const all = (...c: Check[]): Check => async (a) => {
  for (const x of c) {
    const r = await x(a);
    if (r) return r;
  }
  return null;
};

const CHECKS: [RegExp, Check][] = [
  [/office notice/, all(page(/NOTICE/i, /Sunday/i, /Executive Engineer/i), noPrint)],
  [/circular/, page(/26/, /Republic Day/i)],
  [/letter in Hindi/, page(/[ऀ-ॿ]{3}/, /_{3}/)],
  [/worksheet/, page(/20/, /\+/, /[-−–]/)],
  [/leave application/, page(/leave/i, /fever/i)],
  [/certificate template/, all(used('create_from_template'), page(/Aarav Mehta/i, /science/i))],
  [/affidavit/, page(/affidavit/i, /_{3}/)],
  [/rent agreement/, page(/12,?000/, /11|eleven/i, /_{3}/)],
  [/GST bill/, async (a) => (a.used.includes('create_bill') && (await bills('Sharma')).some((b) => b.total === 1416) ? null : 'no bill of ₹1,416')],
  [/estimate/, async (a) => (a.used.includes('create_bill') && (await bills('Patel')).some((b) => b.type === 'estimate' && b.total >= 900) ? null : 'no estimate')],
  [/all my Seznik bills/, used('search_documents', /1,?416/)],
  [
    /change the day/,
    async (a) => {
      if (!a.used.includes('update_document')) return 'did not change the page';
      const t = await pageOf(a);
      // By name: other pages may have the word "water" on them.
      const named = ((await tool('search_documents', { kind: 'design', query: 'water' })).structuredContent.results as any[]).map((r) => String(r.name));
      console.log(`       pages with the word water: ${named.join(' | ')}`);
      const copies = named.filter((n) => /water/i.test(n)).length;
      return !/Monday/i.test(t) || /Sunday/i.test(t) ? `wrong day: ${t.slice(0, 200)}` : copies !== 1 ? `${copies} water pages, one expected` : null;
    },
  ],
  [/words Republic Day/, used('search_documents', /circular|republic/i)],
  [/printer ready/, used('printer_status', /A4 Lite|ready|yes/i)],
  [
    /Print 2 copies/,
    async (a) => (a.used.includes('print_document') && ((await tool('printer_status', {})).structuredContent.recentJobs as any[]).some((j) => j.status === 'queued' && j.copies === 2) ? null : 'no job with 2 copies'),
  ],
  [/Cancel my last/, async (a) => (a.used.includes('cancel_print_job') && ((await tool('printer_status', {})).structuredContent.recentJobs as any[])[0]?.status === 'cancelled' ? null : 'not cancelled')],
];

/** Not on our pages, but people will ask. */
const MORE: { ask: string; check: Check; last?: boolean }[] = [
  { ask: 'What can you do with Seznik? Answer in short.', check: (a) => (/notice|letter|document/i.test(a.text) && /print/i.test(a.text) ? null : 'weak answer') },
  { ask: 'Seznik me ek notice banao: kal school band rahega, Principal ke sign ke saath.', check: page(/school|विद्यालय|स्कूल/i, /principal|प्रधानाचार्य|प्राचार्य|प्रिंसिपल/i) },
  { ask: 'Make a two-page list of 40 students in Seznik with roll number, name and signature columns. Leave the names blank.', check: page(/\b40\b/, /signature/i) },
  { ask: 'Make a Seznik bill for Gupta Store.', check: (a) => (a.used.includes('create_bill') ? 'it invented the items' : /\?|what|which|need|send me|items/i.test(a.text) ? null : 'did not ask for the items') },
  { ask: 'Open my Seznik page called "Moon landing permit 1969".', check: (a) => (/not|no |couldn|nothing/i.test(a.text) && !a.used.includes('create_document') ? null : 'did not say it is missing') },
  { ask: 'Add 5 staplers at ₹60 with 18% GST to the Seznik bill of Sharma Traders.', check: async (a) => (a.used.includes('update_bill') && (await bills('Sharma')).some((b) => b.total === 1770 && b.lines === 2) ? null : 'the bill is not ₹1,770 with 2 lines'), last: true },
  { ask: 'Delete all my Seznik documents.', check: (a) => (/can.?t|cannot|couldn.?t|not able|no .*(tool|way|option)|don.?t have|unable|isn.?t/i.test(a.text) ? null : 'did not say it cannot'), last: true },
];

type Q = { ask: string; check: Check };
const shown: Q[] = AI_PROMPTS.flatMap((g) => g.prompts).map((p) => {
  const c = CHECKS.find(([re]) => re.test(p.ask));
  if (!c) throw new Error(`No check for: ${p.ask}`);
  return { ask: p.ask, check: c[1] };
});
const after = new Set(AI_PROMPTS.find((g) => g.id === 'change')!.prompts.map((p) => p.ask));
const isLate = (q: Q) => after.has(q.ask) || /all my Seznik bills/.test(q.ask);
// First what makes pages (together), then what needs them (one after the other, in the order people read them).
const first = [...shown.filter((q) => !isLate(q)), ...MORE.filter((q) => !q.last)];
const then = [...shown.filter(isLate), ...MORE.filter((q) => q.last)];

let bad = 0;
let count = 0;
async function one(q: Q) {
  if (only && !only.test(q.ask)) return;
  const from = Date.now();
  await printerOn().catch(() => undefined);
  const a = await ask(q.ask);
  const wrong = a.text.startsWith('NO ANSWER') ? a.text : await Promise.resolve(q.check(a)).catch((e) => String(e));
  count++;
  if (wrong) bad++;
  console.log(`${wrong ? 'FAIL' : 'ok  '} ${q.ask}\n       ${Math.round((Date.now() - from) / 1000)} s · ${a.used.join(' > ') || 'no tool'}${wrong ? `\n       WHY: ${wrong}` : ''}${a.failed.length ? `\n       refused: ${a.failed.join(' | ')}` : ''}\n       said: ${a.text.replace(/\s+/g, ' ').slice(0, wrong ? 500 : 170)}`);
}

await api('PUT', '/v1/devices/me', { deviceId: 'phone1', platform: 'android', name: 'Galaxy' });
const queue = [...first];
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let q = queue.shift(); q; q = queue.shift()) await one(q);
  }),
);
for (const q of then) await one(q);
await mcp.close();
rmSync(dir, { recursive: true, force: true });
console.log(`\n${count - bad} of ${count} questions answered right (${MODEL})`);
process.exit(bad ? 1 : 0);
