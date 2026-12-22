// The agent loop, the same for every provider: model turn -> run the tools it asked for -> send the results back,
// until it answers without tools. At most MAX_TOOL_ROUNDS rounds of tools per user message.
import { PROVIDER_MESSAGES, ProviderError, type ProviderAdapter, type ProviderErrorCode, type ToolCall, type ToolDef, type ToolResult } from './providers/types';
import type { Card, ToolOutcome } from './tools';

export const MAX_TOOL_ROUNDS = 8;

export interface LoopEvents {
  text(delta: string): void;
  tool(e: { id: string; name: string; label: string; status: 'running' | 'done' | 'error' }): void;
  card(c: Card): void;
}

export interface LoopInput {
  provider: ProviderAdapter;
  key: string;
  model: string;
  system: string;
  /** Everything before this answer, the new user message last. */
  history: unknown[];
  tools: ToolDef[];
  signal: AbortSignal;
  events: LoopEvents;
  runningLabel(name: string): string;
  exec(call: ToolCall): Promise<ToolOutcome & { ok: boolean }>;
}

export interface LoopResult {
  /** Native messages this answer adds to the thread (always a valid continuation of the history). */
  native: unknown[];
  text: string;
  tools: { name: string; label: string; ok: boolean }[];
  cards: Card[];
  usage: { input: number; output: number };
  error?: { code: ProviderErrorCode; message: string };
}

export async function runLoop(o: LoopInput): Promise<LoopResult> {
  const res: LoopResult = { native: [], text: '', tools: [], cards: [], usage: { input: 0, output: 0 } };
  const fail = (code: ProviderErrorCode, message = PROVIDER_MESSAGES[code]) => (res.error = { code, message });
  let roundText = '';

  for (let round = 0; ; round++) {
    if (o.signal.aborted) {
      fail('aborted');
      break;
    }
    roundText = '';
    const onText = (delta: string) => {
      if (!delta) return;
      // Separate the text of consecutive rounds the same way for the live stream and the stored message.
      if (!roundText && res.text && !res.text.endsWith('\n')) {
        roundText = '\n\n';
        o.events.text('\n\n');
      }
      roundText += delta;
      o.events.text(delta);
    };
    let turn;
    try {
      turn = await o.provider.turn({ key: o.key, model: o.model, system: o.system, history: [...o.history, ...res.native], tools: o.tools, signal: o.signal, onText });
    } catch (e) {
      const pe = e instanceof ProviderError ? e : new ProviderError('provider_error', PROVIDER_MESSAGES.provider_error);
      fail(o.signal.aborted ? 'aborted' : pe.code === 'provider_unreachable' ? 'provider_error' : pe.code, pe.message);
      break;
    }
    res.usage.input += turn.usage.input;
    res.usage.output += turn.usage.output;

    if (turn.stop === 'refused') {
      fail('refused');
      break;
    }
    if (!turn.calls.length) {
      res.native.push(turn.message);
      res.text += roundText;
      roundText = '';
      break;
    }
    // A tool call cut off by the output limit may parse as a smaller valid input: never run it.
    if (turn.stop === 'max_tokens') {
      fail('provider_error', 'The answer was cut off before it finished. Try asking for less at once.');
      break;
    }
    if (round >= MAX_TOOL_ROUNDS) {
      fail('provider_error', 'This took too many steps. Try a simpler request.');
      break;
    }
    res.native.push(turn.message);
    res.text += roundText;
    roundText = '';

    const results: ToolResult[] = [];
    for (const call of turn.calls) {
      o.events.tool({ id: call.id, name: call.name, label: o.runningLabel(call.name), status: 'running' });
      const out = await o.exec(call);
      o.events.tool({ id: call.id, name: call.name, label: out.label, status: out.ok ? 'done' : 'error' });
      res.tools.push({ name: call.name, label: out.label, ok: out.ok });
      if (out.card) {
        res.cards.push(out.card);
        o.events.card(out.card);
      }
      results.push({ call, content: out.content, isError: !out.ok });
    }
    res.native.push(...o.provider.toolResults(results));
  }

  // Text streamed before a failure is kept, as a plain text message so the stored history stays valid.
  if (res.error && roundText.trim()) {
    res.native.push(o.provider.assistantText(roundText.trim()));
    res.text += roundText;
  }
  return res;
}
