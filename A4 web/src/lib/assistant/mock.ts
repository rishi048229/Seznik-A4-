import { billNumber, billTotals, financialYear, today } from '@/lib/bills/gst';
import type { Bill, BusinessProfile } from '@/lib/bills/types';
import type { Card, Connection, DisplayMessage, ProviderId, Status, Thread } from '@/lib/assistant/types';

/**
 * Dev-only stand-in for the assistant endpoints (`?mock=1` in the dev server; see api.ts). It answers with
 * real Response objects, and the chat answers with a real text/event-stream body cut into odd-sized chunks
 * with keep-alive comments, so the shared SSE parser is exercised exactly as with the server.
 *
 * Pick the starting state with `?assistant=`:
 *   none   Plus plan, no AI connected (default)
 *   ready  Plus plan, Claude connected, three saved chats
 *   free   Free plan (upgrade panel)
 *   off    the server has no key secret (assistant_off)
 * Connect form: a key containing "bad" is rejected (invalid_key), "down" gives provider_unreachable.
 * Chat: a message containing "error" ends in a key_invalid stream error, "quota" in provider_quota,
 * "limit" gets 429 limit_reached before the stream. Changing the model then writing in an older chat gives
 * 409 thread_model_changed.
 */

type Scenario = 'none' | 'ready' | 'free' | 'off';

function scenario(): Scenario {
  try {
    const q = new URLSearchParams(window.location.search).get('assistant');
    if (q === 'none' || q === 'ready' || q === 'free' || q === 'off') sessionStorage.setItem('a4.assistant.mock', q);
    const s = sessionStorage.getItem('a4.assistant.mock');
    return s === 'ready' || s === 'free' || s === 'off' ? s : 'none';
  } catch {
    return 'none';
  }
}

const PROVIDERS = [
  { id: 'anthropic' as const, name: 'Claude', keyUrl: 'https://console.anthropic.com/settings/keys' },
  { id: 'gemini' as const, name: 'Gemini', keyUrl: 'https://aistudio.google.com/apikey' },
  { id: 'openai' as const, name: 'ChatGPT', keyUrl: 'https://platform.openai.com/api-keys' },
];

const MODELS: Record<ProviderId, string[]> = {
  anthropic: ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'],
  gemini: ['gemini-3-flash', 'gemini-3-pro'],
  openai: ['gpt-5-mini', 'gpt-5'],
};

const PREVIEW_PREFIX: Record<ProviderId, string> = { anthropic: 'sk-ant-', gemini: 'AIza', openai: 'sk-' };

const PROFILE: BusinessProfile = {
  name: 'Seznik Demo Store',
  address: 'Shop 12, MG Road, Pune 411001',
  state: '27',
  gstin: '27ABCDE1234F1Z5',
  phone: '98765 43210',
  email: 'demo@seznik.in',
  upiId: 'demostore@okaxis',
  bankName: 'HDFC Bank',
  accountNo: '50100123456789',
  ifsc: 'HDFC0001234',
  terms: 'Goods once sold will not be taken back.',
  prefix: 'INV',
  counters: {},
  signature: [],
  composition: false,
  billTemplate: 'classic',
};

const MIN = 60_000;
const HOUR = 60 * MIN;
const now = Date.now();
const s = scenario();

let plan = s === 'free' ? 'free' : 'plus';
let used = s === 'free' ? 0 : 12;
let connection: Connection | null =
  s === 'ready' ? { provider: 'anthropic', keyPreview: 'sk-ant-…x7Qd', model: 'claude-haiku-5-5', models: MODELS.anthropic, connectedAt: now - 5 * 86_400_000 } : null;

let seq = 7;
function makeBill(customer: string, qty: number, number = billNumber('INV', financialYear(today()), seq)): Bill {
  return {
    id: `mock-${number.replace(/\W+/g, '-').toLowerCase()}`,
    type: 'tax',
    number,
    date: today(),
    customer: { name: customer, phone: '98220 11223', gstin: '27AAACS1234K1Z2', address: 'Plot 4, Bhosari MIDC, Pune 411026', state: '27' },
    placeOfSupply: '27',
    lines: [{ name: 'A4 paper, 500 sheets, 75 gsm', hsn: '4802', qty, unit: 'pack', rate: 300, discount: 0, gstRate: 12 }],
    taxIncluded: false,
    notes: '',
    status: 'unpaid',
    paid: 0,
    createdAt: now,
    updatedAt: Date.now(),
  };
}

function cardOf(bill: Bill): Card {
  return {
    kind: 'bill',
    document: { id: `bill:${bill.id}`, kind: 'bill', bill },
    profile: PROFILE,
    totals: billTotals(bill, PROFILE.state),
    links: { studio: `${window.location.origin}/bills?bill=${encodeURIComponent(bill.id)}` },
  };
}

type MockThread = Thread & { messages: DisplayMessage[]; bill?: Bill };
let threads: MockThread[] = [];

if (s === 'ready') {
  const bill = makeBill('Gupta Stationers', 10, billNumber('INV', financialYear(today()), 6));
  threads = [
    {
      id: 't-gupta',
      title: 'Invoice for Gupta Stationers',
      provider: 'anthropic',
      model: 'claude-haiku-5-5',
      createdAt: now - 3 * HOUR,
      updatedAt: now - 3 * HOUR,
      bill,
      messages: [
        { id: 'm1', role: 'user', text: 'Bill Gupta Stationers for 10 packs of A4 paper at ₹300, 12% GST', tools: [], cards: [], createdAt: now - 3 * HOUR },
        {
          id: 'm2',
          role: 'assistant',
          text: `Done. **${bill.number}** for Gupta Stationers, 10 packs of A4 paper with 12% GST.`,
          tools: [
            { name: 'list_customers', label: 'Found Gupta Stationers', ok: true },
            { name: 'create_bill', label: `Created ${bill.number}`, ok: true },
          ],
          cards: [cardOf(bill)],
          createdAt: now - 3 * HOUR,
        },
      ],
    },
    { id: 't-week', title: 'Bills from this week', provider: 'anthropic', model: 'claude-haiku-5-5', createdAt: now - 26 * HOUR, updatedAt: now - 26 * HOUR, messages: [
      { id: 'm3', role: 'user', text: 'How much did I bill this week?', tools: [], cards: [], createdAt: now - 26 * HOUR },
      { id: 'm4', role: 'assistant', text: 'You made **4 bills** this week for a total of **₹18,640**.\n\n- INV/26-27/003 · Patil Medical · ₹4,480\n- INV/26-27/004 · Sharma Traders · ₹6,720\n- INV/26-27/005 · Om Xerox · ₹3,360\n- INV/26-27/006 · Gupta Stationers · ₹4,080', tools: [{ name: 'search_documents', label: 'Found 4 bills', ok: true }], cards: [], createdAt: now - 26 * HOUR },
    ] },
    { id: 't-old', title: 'Estimate for 50 visiting cards', provider: 'gemini', model: 'gemini-3-flash', createdAt: now - 6 * 86_400_000, updatedAt: now - 6 * 86_400_000, messages: [
      { id: 'm5', role: 'user', text: 'Make an estimate for 50 visiting cards at ₹2 each', tools: [], cards: [], createdAt: now - 6 * 86_400_000 },
      { id: 'm6', role: 'assistant', text: 'Made estimate **EST/26-27/002** for ₹118.', tools: [{ name: 'create_bill', label: 'Created EST/26-27/002', ok: true }], cards: [], createdAt: now - 6 * 86_400_000 },
    ] },
  ];
}

/* ---------------------------------------------------------------- helpers */

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });

function status(): Status {
  return {
    configured: s !== 'off',
    plan,
    allowed: plan !== 'free',
    providers: PROVIDERS,
    connection,
    usage: { month: new Date().toISOString().slice(0, 7), used, limit: plan === 'free' ? 0 : 200 },
  };
}

function reply(body: unknown, status = 200): Response {
  if (status === 204) return new Response(null, { status });
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const fail = (status: number, code: string, message: string) => reply({ error: { code, message } }, status);

const publicThread = ({ messages: _m, bill: _b, ...t }: MockThread): Thread => t;

/* ------------------------------------------------------------------- fetch */

export async function mockFetch(method: string, path: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  await wait(260, signal);
  const parts = new URL(path, 'https://mock.invalid').pathname.split('/').filter(Boolean); // v1, assistant, …
  if (parts[1] !== 'assistant') return fail(404, 'not_found', 'No mock for this call');
  const sub = parts[2];

  if (!sub) {
    if (method === 'GET') return reply(status());
    if (method === 'PATCH') {
      const model = (body as { model?: string })?.model ?? '';
      if (!connection) return fail(409, 'no_key', 'No AI connected');
      if (!connection.models.includes(model)) return fail(400, 'bad_request', 'Unknown model');
      connection = { ...connection, model };
      return reply(status());
    }
  }

  if (s === 'off' && method !== 'GET') return fail(503, 'assistant_off', 'The assistant is off');

  if (sub === 'key') {
    if (method === 'DELETE') {
      connection = null;
      return reply(null, 204);
    }
    if (method === 'PUT') {
      await wait(700, signal);
      const input = body as { provider: ProviderId; key: string; model?: string };
      if (plan === 'free') return fail(402, 'plan_required', 'Professional plan required');
      const key = (input.key ?? '').trim();
      if (/down/i.test(key)) return fail(502, 'provider_unreachable', 'Could not reach the provider');
      if (key.length < 8 || /bad|invalid/i.test(key)) return fail(400, 'invalid_key', 'The provider rejected this key');
      const models = MODELS[input.provider];
      connection = {
        provider: input.provider,
        keyPreview: `${PREVIEW_PREFIX[input.provider]}…${key.slice(-4)}`,
        model: input.model && models.includes(input.model) ? input.model : models[0],
        models,
        connectedAt: Date.now(),
      };
      return reply(status());
    }
  }

  if (sub === 'threads') {
    const id = parts[3] ? decodeURIComponent(parts[3]) : '';
    if (!id) return reply({ threads: [...threads].sort((a, b) => b.updatedAt - a.updatedAt).map(publicThread) });
    const t = threads.find((x) => x.id === id);
    if (!t) return fail(404, 'not_found', 'No such thread');
    if (method === 'DELETE') {
      threads = threads.filter((x) => x.id !== id);
      return reply(null, 204);
    }
    return reply({ thread: publicThread(t), messages: t.messages });
  }

  if (sub === 'chat' && method === 'POST') return chat(body as { threadId?: string; message: string }, signal);

  return fail(404, 'not_found', 'No mock for this call');
}

/* -------------------------------------------------------------------- chat */

function chat(input: { threadId?: string; message: string }, signal?: AbortSignal): Response {
  const message = (input.message ?? '').trim();
  if (plan === 'free') return fail(402, 'plan_required', 'Professional plan required');
  if (!connection) return fail(409, 'no_key', 'No AI connected');
  if (!message || message.length > 4000) return fail(400, 'bad_request', 'Message must be 1 to 4000 characters');
  if (/limit/i.test(message) || used >= 200) return fail(429, 'limit_reached', 'Monthly limit reached');
  let thread = input.threadId ? threads.find((t) => t.id === input.threadId) : undefined;
  if (input.threadId && !thread) return fail(404, 'not_found', 'No such thread');
  if (thread && (thread.provider !== connection.provider || thread.model !== connection.model)) return fail(409, 'thread_model_changed', 'Start a new thread');

  if (!thread) {
    const title = message.length > 42 ? `${message.slice(0, 40).trim()}…` : message;
    thread = { id: `t${Date.now()}`, title, provider: connection.provider, model: connection.model, createdAt: Date.now(), updatedAt: Date.now(), messages: [] };
    threads = [thread, ...threads];
  }
  const t = thread;
  used += 1;
  const userMsg: DisplayMessage = { id: `u${Date.now()}`, role: 'user', text: message, tools: [], cards: [], createdAt: Date.now() };
  t.messages.push(userMsg);
  t.updatedAt = Date.now();
  const answer: DisplayMessage = { id: `a${Date.now()}`, role: 'assistant', text: '', tools: [], cards: [], createdAt: Date.now() };
  t.messages.push(answer);

  const encoder = new TextEncoder();
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      /** Writes one event cut into two or three uneven chunks, so lines split across reads. */
      const emit = async (event: string, data: unknown) => {
        if (closed) return;
        const text = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
        const cuts = [Math.min(7, text.length), Math.floor(text.length * 0.6), text.length];
        let from = 0;
        for (const to of cuts) {
          if (to > from) controller.enqueue(encoder.encode(text.slice(from, to)));
          from = to;
        }
      };
      const say = async (text: string) => {
        for (const word of text.match(/\S+\s*|\s+/g) ?? []) {
          answer.text += word;
          await emit('text', { delta: word });
          await wait(28, signal);
        }
      };
      const tool = async (id: string, name: string, running: string, done: string, ok = true, ms = 800) => {
        await emit('tool', { id, name, label: running, status: 'running' });
        await wait(ms, signal);
        await emit('tool', { id, name, label: done, status: ok ? 'done' : 'error' });
        answer.tools.push({ name, label: done, ok });
      };
      try {
        await emit('thread', { id: t.id, title: t.title, provider: t.provider, model: t.model });
        controller.enqueue(encoder.encode(': keep-alive\n\n'));
        await wait(350, signal);

        if (/error|quota/i.test(message)) {
          await say('Let me look that up in your documents.');
          await tool('t1', 'search_documents', 'Searching your documents', 'Could not search', false, 600);
          const quota = /quota/i.test(message);
          await emit('error', quota ? { code: 'provider_quota', message: 'Your provider account is out of credit' } : { code: 'key_invalid', message: 'The provider rejected the key' });
        } else if (t.bill) {
          const bill = { ...t.bill, lines: t.bill.lines.map((l) => ({ ...l, qty: l.qty + 2 })), updatedAt: Date.now() };
          t.bill = bill;
          await say(`Updating **${bill.number}**.`);
          await tool('t1', 'update_bill', 'Updating the bill', `Updated ${bill.number}`);
          const card = cardOf(bill);
          answer.cards.push(card);
          await emit('card', card);
          await say(`\n\nDone. It now has ${bill.lines[0].qty} packs. The total is **₹${card.totals.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}**.`);
          await emit('done', { messageId: answer.id, usage: { used, limit: 200 } });
        } else {
          seq += 1;
          const name = /sharma/i.test(message) ? 'Sharma Traders' : 'Patil Medical Stores';
          const bill = makeBill(name, 4);
          t.bill = bill;
          await say(`Sure. Let me check whether ${name} is already a customer.`);
          controller.enqueue(encoder.encode(': ping\n\n'));
          await tool('t1', 'list_customers', 'Looking up customers', `Found ${name}`);
          await say('\n\nMaking the invoice now.');
          await tool('t2', 'create_bill', 'Creating the bill', `Created ${bill.number}`, true, 1000);
          const card = cardOf(bill);
          answer.cards.push(card);
          await emit('card', card);
          await say(
            `\n\nDone. **${bill.number}** for ${name}:\n- 4 packs of A4 paper at ₹300\n- 12% GST (CGST 6% + SGST 6%)\n\nTotal **₹${card.totals.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}**. Press Print on the card to print it, or open it in Bills to change anything.`,
          );
          await emit('done', { messageId: answer.id, usage: { used, limit: 200 } });
        }
        closed = true;
        controller.close();
      } catch (error) {
        closed = true;
        controller.error(error);
      }
    },
    cancel() {
      closed = true;
    },
  });

  return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } });
}
