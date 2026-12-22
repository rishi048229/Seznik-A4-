import Anthropic from '@anthropic-ai/sdk';
import { MAX_OUTPUT_TOKENS, PROVIDER_MESSAGES, ProviderError, TURN_TIMEOUT_MS, type ProviderAdapter, type ToolCall, type TurnInput, type TurnResult } from './types';

export const ANTHROPIC_DEFAULT_MODEL = 'claude-haiku-5-5';

/** Typed SDK errors -> stream error codes. A credit/billing problem has no class of its own, so it is read from the error type. */
export function mapAnthropicError(e: unknown): ProviderError {
  if (e instanceof ProviderError) return e;
  if (e instanceof Anthropic.APIUserAbortError) return new ProviderError('aborted', PROVIDER_MESSAGES.aborted);
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return new ProviderError('key_invalid', PROVIDER_MESSAGES.key_invalid);
  if (e instanceof Anthropic.RateLimitError) return new ProviderError('provider_rate_limited', PROVIDER_MESSAGES.provider_rate_limited);
  if (e instanceof Anthropic.APIConnectionError) return new ProviderError('provider_unreachable', PROVIDER_MESSAGES.provider_unreachable);
  if (e instanceof Anthropic.APIError) {
    if (e.status === 402 || e.type === 'billing_error') return new ProviderError('provider_quota', PROVIDER_MESSAGES.provider_quota);
    // Older accounts get the low-credit refusal as a plain 400 invalid_request_error; only its text tells it apart.
    if (e instanceof Anthropic.BadRequestError && /credit balance|billing/i.test(e.apiMessage ?? e.message)) return new ProviderError('provider_quota', PROVIDER_MESSAGES.provider_quota);
  }
  return new ProviderError('provider_error', PROVIDER_MESSAGES.provider_error);
}

export class AnthropicAdapter implements ProviderAdapter {
  readonly id = 'anthropic' as const;
  constructor(private opts: { baseURL?: string } = {}) {}

  private client(key: string) {
    // Every option explicit, so no ANTHROPIC_* environment variable on the server can change whose account is used.
    return new Anthropic({ apiKey: key, authToken: null, baseURL: this.opts.baseURL ?? 'https://api.anthropic.com', maxRetries: 1, timeout: TURN_TIMEOUT_MS });
  }

  async listModels(key: string, signal?: AbortSignal): Promise<string[]> {
    const out: string[] = [];
    try {
      for await (const m of this.client(key).models.list({ limit: 100 }, { signal })) {
        if (!m.id.startsWith('claude-') || m.lifecycle === 'retired') continue;
        // Requests send output_config.effort and up to MAX_OUTPUT_TOKENS: skip models that cannot take them.
        if (m.capabilities && !m.capabilities.effort?.medium?.supported) continue;
        if (m.max_tokens != null && m.max_tokens < MAX_OUTPUT_TOKENS) continue;
        out.push(m.id);
        if (out.length >= 300) break;
      }
    } catch (e) {
      throw mapAnthropicError(e);
    }
    return out;
  }

  defaultModel(models: string[]): string {
    return models.includes(ANTHROPIC_DEFAULT_MODEL) ? ANTHROPIC_DEFAULT_MODEL : models[0];
  }

  async turn(t: TurnInput): Promise<TurnResult> {
    const client = this.client(t.key);
    // Adaptive thinking is the default and sampling parameters are rejected, so neither `thinking` nor temperature/top_p/top_k is sent.
    const params: Anthropic.MessageStreamParams = {
      model: t.model,
      max_tokens: MAX_OUTPUT_TOKENS,
      system: t.system,
      messages: t.history as Anthropic.MessageParam[],
      tools: t.tools.map((x) => ({ name: x.name, description: x.description, input_schema: x.parameters as Anthropic.Tool.InputSchema, eager_input_streaming: true })),
      output_config: { effort: 'medium' },
      cache_control: { type: 'ephemeral' },
    };
    // Eager input streaming hands back tool input the server did not validate; JSON the SDK cannot parse at all fails the
    // stream before there is a tool_use id to answer, so that turn is re-issued once.
    for (let attempt = 0; ; attempt++) {
      try {
        return await this.stream(client, params, t);
      } catch (e) {
        if (!(e instanceof Anthropic.APIError) && !(e instanceof ProviderError) && attempt === 0 && !t.signal.aborted) continue;
        throw mapAnthropicError(e);
      }
    }
  }

  private async stream(client: Anthropic, params: Anthropic.MessageStreamParams, t: TurnInput): Promise<TurnResult> {
    const stream = client.messages.stream(params, { signal: t.signal });
    const raw = new Map<number, string>();
    for await (const ev of stream) {
      if (ev.type === 'content_block_delta') {
        if (ev.delta.type === 'text_delta') t.onText(ev.delta.text);
        else if (ev.delta.type === 'input_json_delta') raw.set(ev.index, (raw.get(ev.index) ?? '') + ev.delta.partial_json);
      }
    }
    const msg = await stream.finalMessage();
    const calls: ToolCall[] = [];
    msg.content.forEach((b, i) => {
      if (b.type !== 'tool_use') return;
      calls.push({ id: b.id, name: b.name, args: b.input, raw: raw.get(i) ?? JSON.stringify(b.input ?? null) });
    });
    const stop: TurnResult['stop'] =
      msg.stop_reason === 'refusal'
        ? 'refused'
        : msg.stop_reason === 'max_tokens' || msg.stop_reason === 'model_context_window_exceeded'
          ? 'max_tokens'
          : calls.length
            ? 'tool_use'
            : 'end';
    const u = msg.usage;
    return {
      // The full content, thinking blocks included and unchanged: the next request must send them back as they were.
      message: { role: 'assistant', content: msg.content },
      calls,
      usage: { input: (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), output: u.output_tokens ?? 0 },
      stop,
    };
  }

  userMessage(text: string): Anthropic.MessageParam {
    return { role: 'user', content: [{ type: 'text', text }] };
  }

  assistantText(text: string): Anthropic.MessageParam {
    return { role: 'assistant', content: [{ type: 'text', text }] };
  }

  toolResults(results: { call: ToolCall; content: string; isError: boolean }[]): Anthropic.MessageParam[] {
    return [
      {
        role: 'user',
        content: results.map((r) => ({ type: 'tool_result' as const, tool_use_id: r.call.id, content: r.content, ...(r.isError ? { is_error: true } : {}) })),
      },
    ];
  }
}
