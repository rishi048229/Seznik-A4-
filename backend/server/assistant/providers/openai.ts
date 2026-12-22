import OpenAI from 'openai';
import { MAX_OUTPUT_TOKENS, PROVIDER_MESSAGES, ProviderError, TURN_TIMEOUT_MS, type ProviderAdapter, type ToolCall, type TurnInput, type TurnResult } from './types';

type Msg = OpenAI.Chat.Completions.ChatCompletionMessageParam;

/** Typed SDK errors -> stream error codes. Out-of-quota is a 429 too; the API marks it with the error code `insufficient_quota`. */
export function mapOpenAIError(e: unknown): ProviderError {
  if (e instanceof ProviderError) return e;
  if (e instanceof OpenAI.APIUserAbortError) return new ProviderError('aborted', PROVIDER_MESSAGES.aborted);
  if (e instanceof OpenAI.AuthenticationError || e instanceof OpenAI.PermissionDeniedError) return new ProviderError('key_invalid', PROVIDER_MESSAGES.key_invalid);
  if (e instanceof OpenAI.RateLimitError) {
    return e.code === 'insufficient_quota' || e.type === 'insufficient_quota'
      ? new ProviderError('provider_quota', PROVIDER_MESSAGES.provider_quota)
      : new ProviderError('provider_rate_limited', PROVIDER_MESSAGES.provider_rate_limited);
  }
  if (e instanceof OpenAI.APIConnectionError) return new ProviderError('provider_unreachable', PROVIDER_MESSAGES.provider_unreachable);
  if (e instanceof OpenAI.APIError && (e.code === 'insufficient_quota' || e.status === 402)) return new ProviderError('provider_quota', PROVIDER_MESSAGES.provider_quota);
  return new ProviderError('provider_error', PROVIDER_MESSAGES.provider_error);
}

// Chat models that call tools. Audio, realtime, image, search, embedding and the like cannot take this chat.
const CHAT = /^(gpt-|o\d|chatgpt-)/;
const NOT_CHAT = /(audio|realtime|tts|transcribe|image|search|embedding|moderation|instruct|dall-e|whisper|davinci|babbage|codex|computer-use|deep-research|-pro\b)/;

export class OpenAIAdapter implements ProviderAdapter {
  readonly id = 'openai' as const;
  constructor(private opts: { baseURL?: string } = {}) {}

  private client(key: string) {
    // Every option explicit, so no OPENAI_* environment variable on the server can change whose account is used.
    return new OpenAI({ apiKey: key, organization: null, project: null, baseURL: this.opts.baseURL ?? 'https://api.openai.com/v1', maxRetries: 1, timeout: TURN_TIMEOUT_MS });
  }

  async listModels(key: string, signal?: AbortSignal): Promise<string[]> {
    const found: { id: string; created: number }[] = [];
    try {
      for await (const m of this.client(key).models.list({ signal })) {
        if (CHAT.test(m.id) && !NOT_CHAT.test(m.id)) found.push({ id: m.id, created: Number(m.created) || 0 });
        if (found.length >= 300) break;
      }
    } catch (e) {
      throw mapOpenAIError(e);
    }
    return found.sort((a, b) => b.created - a.created || b.id.localeCompare(a.id, 'en', { numeric: true })).map((m) => m.id);
  }

  defaultModel(models: string[]): string {
    return models.find((m) => /-mini\b/.test(m) && !/nano/.test(m)) ?? models[0];
  }

  async turn(t: TurnInput): Promise<TurnResult> {
    let text = '';
    let refusal = '';
    let finish: string | null = null;
    const usage = { input: 0, output: 0 };
    const acc = new Map<number, { id: string; name: string; args: string }>();
    try {
      const stream = await this.client(t.key).chat.completions.create(
        {
          model: t.model,
          messages: [{ role: 'system', content: t.system }, ...(t.history as Msg[])],
          tools: t.tools.map((x) => ({ type: 'function' as const, function: { name: x.name, description: x.description, parameters: x.parameters } })),
          max_completion_tokens: MAX_OUTPUT_TOKENS,
          stream: true,
          stream_options: { include_usage: true },
        },
        { signal: t.signal },
      );
      for await (const chunk of stream) {
        if (chunk.usage) {
          usage.input = chunk.usage.prompt_tokens ?? 0;
          usage.output = chunk.usage.completion_tokens ?? 0;
        }
        const c = chunk.choices?.[0];
        if (!c) continue;
        const d = c.delta ?? {};
        if (d.content) {
          text += d.content;
          t.onText(d.content);
        }
        if (d.refusal) refusal += d.refusal;
        for (const tc of d.tool_calls ?? []) {
          const cur = acc.get(tc.index) ?? { id: '', name: '', args: '' };
          if (tc.id) cur.id = tc.id;
          if (tc.function?.name) cur.name += tc.function.name;
          if (tc.function?.arguments) cur.args += tc.function.arguments;
          acc.set(tc.index, cur);
        }
        if (c.finish_reason) finish = c.finish_reason;
      }
    } catch (e) {
      throw mapOpenAIError(e);
    }
    const parts = [...acc.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
    const calls: ToolCall[] = parts.map((p, i) => ({ id: p.id || `call_${i}`, name: p.name, args: parseArgs(p.args), raw: p.args }));
    const message: Msg = {
      role: 'assistant',
      content: text || null,
      ...(calls.length ? { tool_calls: calls.map((c, i) => ({ id: c.id, type: 'function' as const, function: { name: c.name, arguments: parts[i].args } })) } : {}),
    };
    const stop: TurnResult['stop'] = refusal || finish === 'content_filter' ? 'refused' : finish === 'length' ? 'max_tokens' : calls.length ? 'tool_use' : 'end';
    return { message, calls, usage, stop };
  }

  userMessage(text: string): Msg {
    return { role: 'user', content: text };
  }

  assistantText(text: string): Msg {
    return { role: 'assistant', content: text };
  }

  toolResults(results: { call: ToolCall; content: string; isError: boolean }[]): Msg[] {
    return results.map((r) => ({ role: 'tool' as const, tool_call_id: r.call.id, content: r.isError ? `Error: ${r.content}` : r.content }));
  }
}

function parseArgs(s: string): unknown {
  if (!s.trim()) return {};
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
}
