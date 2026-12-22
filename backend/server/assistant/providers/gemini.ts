import { ApiError, GoogleGenAI, type Content, type FunctionDeclaration, type Part } from '@google/genai';
import { MAX_OUTPUT_TOKENS, PROVIDER_MESSAGES, ProviderError, TURN_TIMEOUT_MS, byVersionDesc, type ProviderAdapter, type ToolCall, type TurnInput, type TurnResult } from './types';

/**
 * The SDK has one error class (ApiError) with the HTTP status. Gemini answers a wrong key with a 400 INVALID_ARGUMENT
 * and an exhausted quota with the same 429 as a rate limit, so those two are told apart by the message.
 */
export function mapGeminiError(e: unknown): ProviderError {
  if (e instanceof ProviderError) return e;
  if (e instanceof Error && e.name === 'AbortError') return new ProviderError('aborted', PROVIDER_MESSAGES.aborted);
  if (e instanceof ApiError) {
    const msg = e.message ?? '';
    if (e.status === 401 || e.status === 403 || (e.status === 400 && /API[_ ]?key/i.test(msg))) return new ProviderError('key_invalid', PROVIDER_MESSAGES.key_invalid);
    if (e.status === 429) {
      return /quota|billing/i.test(msg) && !/per minute|rate/i.test(msg)
        ? new ProviderError('provider_quota', PROVIDER_MESSAGES.provider_quota)
        : new ProviderError('provider_rate_limited', PROVIDER_MESSAGES.provider_rate_limited);
    }
    if (e.status === 402) return new ProviderError('provider_quota', PROVIDER_MESSAGES.provider_quota);
    return new ProviderError('provider_error', PROVIDER_MESSAGES.provider_error);
  }
  if (e instanceof TypeError) return new ProviderError('provider_unreachable', PROVIDER_MESSAGES.provider_unreachable); // fetch failed
  return new ProviderError('provider_error', PROVIDER_MESSAGES.provider_error);
}

// Gemini takes a subset of JSON Schema for function parameters; anything else is dropped (zod still validates every call).
const KEEP = new Set(['type', 'description', 'enum', 'properties', 'required', 'items', 'minimum', 'maximum', 'minItems', 'maxItems', 'minLength', 'maxLength', 'anyOf', 'nullable', 'format']);
export function geminiSchema(s: unknown): unknown {
  if (Array.isArray(s)) return s.map(geminiSchema);
  if (!s || typeof s !== 'object') return s;
  const src = s as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(src)) {
    if (!KEEP.has(k)) continue;
    if (k === 'properties' && v && typeof v === 'object') out[k] = Object.fromEntries(Object.entries(v).map(([pk, pv]) => [pk, geminiSchema(pv)]));
    else if (k === 'format' && !['date-time', 'enum'].includes(String(v))) continue;
    else out[k] = geminiSchema(v);
  }
  if (typeof src.exclusiveMinimum === 'number' && out.minimum === undefined) out.minimum = src.exclusiveMinimum;
  if (typeof src.exclusiveMaximum === 'number' && out.maximum === undefined) out.maximum = src.exclusiveMaximum;
  return out;
}

const NOT_CHAT = /(embedding|image|tts|audio|live|aqa|robotics|computer-use|veo|imagen|lyria|learnlm)/;
const REFUSED = new Set(['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'RECITATION', 'IMAGE_SAFETY']);

export class GeminiAdapter implements ProviderAdapter {
  readonly id = 'gemini' as const;
  constructor(private opts: { baseURL?: string } = {}) {}

  private client(key: string) {
    // Developer API with this key only: `enterprise`/`vertexai` set so no GOOGLE_* environment variable can switch backends.
    return new GoogleGenAI({ apiKey: key, enterprise: false, vertexai: false, httpOptions: { ...(this.opts.baseURL ? { baseUrl: this.opts.baseURL } : {}), timeout: TURN_TIMEOUT_MS } });
  }

  async listModels(key: string, signal?: AbortSignal): Promise<string[]> {
    const out: string[] = [];
    try {
      const pager = await this.client(key).models.list({ config: { pageSize: 100, ...(signal ? { abortSignal: signal } : {}) } });
      for await (const m of pager) {
        const id = String(m.name ?? '').replace(/^models\//, '');
        if (!id.startsWith('gemini-') || NOT_CHAT.test(id)) continue;
        if (m.supportedActions && !m.supportedActions.includes('generateContent')) continue;
        out.push(id);
        if (out.length >= 300) break;
      }
    } catch (e) {
      throw mapGeminiError(e);
    }
    return out.sort(byVersionDesc);
  }

  defaultModel(models: string[]): string {
    const flash = models.filter((m) => /flash/.test(m) && !/lite/.test(m));
    return flash.find((m) => !/preview|exp/.test(m)) ?? flash[0] ?? models[0];
  }

  async turn(t: TurnInput): Promise<TurnResult> {
    const parts: Part[] = [];
    const usage = { input: 0, output: 0 };
    let finish = '';
    let blocked = false;
    try {
      const stream = await this.client(t.key).models.generateContentStream({
        model: t.model,
        contents: t.history as Content[],
        config: {
          systemInstruction: t.system,
          tools: [{ functionDeclarations: t.tools.map((x): FunctionDeclaration => ({ name: x.name, description: x.description, parametersJsonSchema: geminiSchema(x.parameters) })) }],
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          abortSignal: t.signal,
        },
      });
      for await (const chunk of stream) {
        if (chunk.promptFeedback?.blockReason) blocked = true;
        const um = chunk.usageMetadata;
        if (um) {
          usage.input = um.promptTokenCount ?? usage.input;
          usage.output = (um.candidatesTokenCount ?? 0) + (um.thoughtsTokenCount ?? 0);
        }
        const c = chunk.candidates?.[0];
        if (c?.finishReason) finish = String(c.finishReason);
        for (const p of c?.content?.parts ?? []) {
          if (typeof p.text === 'string' && !p.thought) t.onText(p.text);
          // Keep every part (thought signatures included) so the next request can send them back; join plain text pieces.
          const last = parts[parts.length - 1];
          if (isPlainText(p) && last && isPlainText(last)) last.text = (last.text ?? '') + p.text;
          else parts.push({ ...p });
        }
      }
    } catch (e) {
      throw mapGeminiError(e);
    }
    const calls: ToolCall[] = [];
    parts.forEach((p, i) => {
      if (!p.functionCall) return;
      const id = p.functionCall.id || `local_${i}`;
      calls.push({ id, name: p.functionCall.name ?? '', args: p.functionCall.args ?? {}, raw: JSON.stringify(p.functionCall.args ?? {}) });
    });
    const stop: TurnResult['stop'] = blocked || REFUSED.has(finish) ? 'refused' : finish === 'MAX_TOKENS' ? 'max_tokens' : calls.length ? 'tool_use' : 'end';
    return { message: { role: 'model', parts } satisfies Content, calls, usage, stop };
  }

  userMessage(text: string): Content {
    return { role: 'user', parts: [{ text }] };
  }

  assistantText(text: string): Content {
    return { role: 'model', parts: [{ text }] };
  }

  toolResults(results: { call: ToolCall; content: string; isError: boolean }[]): Content[] {
    return [
      {
        role: 'user',
        parts: results.map((r) => ({
          functionResponse: {
            ...(r.call.id.startsWith('local_') ? {} : { id: r.call.id }),
            name: r.call.name,
            response: r.isError ? { error: r.content } : { output: r.content },
          },
        })),
      },
    ];
  }
}

const isPlainText = (p: Part) => typeof p.text === 'string' && !p.thought && !p.thoughtSignature && Object.keys(p).every((k) => k === 'text');
