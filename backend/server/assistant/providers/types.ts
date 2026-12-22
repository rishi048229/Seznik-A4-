// One interface over the three AI providers a user can connect. Each adapter keeps history in its provider's own
// message format ("native"), so nothing is lost between turns (Anthropic thinking blocks, Gemini thought signatures).

export type ProviderId = 'anthropic' | 'gemini' | 'openai';
export const PROVIDER_IDS: ProviderId[] = ['anthropic', 'gemini', 'openai'];

/** Error codes the chat stream reports (ASSISTANT.md). `provider_unreachable` is only used while checking a key. */
export type ProviderErrorCode = 'key_invalid' | 'provider_rate_limited' | 'provider_quota' | 'provider_error' | 'provider_unreachable' | 'refused' | 'aborted';

export class ProviderError extends Error {
  constructor(
    readonly code: ProviderErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}

export const PROVIDER_MESSAGES: Record<ProviderErrorCode, string> = {
  key_invalid: 'Your AI provider rejected the key. Connect it again.',
  provider_rate_limited: 'Your AI provider is rate limiting this key. Wait a minute and try again.',
  provider_quota: 'Your AI provider account is out of credit or quota. Add credit with the provider, then try again.',
  provider_error: 'Your AI provider had a problem answering. Try again.',
  provider_unreachable: 'Could not reach your AI provider. Try again in a moment.',
  refused: 'The AI declined to answer this.',
  aborted: 'Stopped.',
};

export interface ToolDef {
  name: string;
  description: string;
  /** JSON Schema from the zod input schema (z.toJSONSchema); adapters sanitize it for their provider. */
  parameters: Record<string, unknown>;
}

export interface ToolCall {
  id: string;
  name: string;
  /** Parsed arguments, or undefined when the provider sent arguments that are not valid JSON. */
  args: unknown;
  /** The arguments exactly as received (for the INVALID_JSON error result). */
  raw: string;
}

export interface ToolResult { call: ToolCall; content: string; isError: boolean }

export interface TurnResult {
  /** The assistant message to append to history, exactly as the provider returned it. */
  message: unknown;
  calls: ToolCall[];
  usage: { input: number; output: number };
  /** end: answered; tool_use: wants tools run; max_tokens: cut off; refused: the model or a safety filter declined. */
  stop: 'end' | 'tool_use' | 'max_tokens' | 'refused';
}

export interface TurnInput {
  key: string;
  model: string;
  system: string;
  history: unknown[];
  tools: ToolDef[];
  signal: AbortSignal;
  onText: (delta: string) => void;
}

export interface ProviderAdapter {
  readonly id: ProviderId;
  /** Lists chat models that can call tools, newest first. Validates the key (throws ProviderError). */
  listModels(key: string, signal?: AbortSignal): Promise<string[]>;
  /** The model picked when a key is connected (ASSISTANT.md: Models). */
  defaultModel(models: string[]): string;
  /** One streamed model turn with tools. Throws ProviderError. */
  turn(input: TurnInput): Promise<TurnResult>;
  userMessage(text: string): unknown;
  /** A text-only assistant message (partial text kept after an error, so the history stays valid). */
  assistantText(text: string): unknown;
  /** The native message(s) carrying tool results back to the model. */
  toolResults(results: ToolResult[]): unknown[];
}

export const PROVIDERS: { id: ProviderId; name: string; keyUrl: string }[] = [
  { id: 'anthropic', name: 'Claude', keyUrl: 'https://console.anthropic.com/settings/keys' },
  { id: 'gemini', name: 'Gemini', keyUrl: 'https://aistudio.google.com/apikey' },
  { id: 'openai', name: 'ChatGPT', keyUrl: 'https://platform.openai.com/api-keys' },
];

export const MAX_OUTPUT_TOKENS = 16000;
export const TURN_TIMEOUT_MS = 120_000;

/** Newest version first: "gemini-3.8-flash" before "gemini-2.5-flash". */
export const byVersionDesc = (a: string, b: string) => b.localeCompare(a, 'en', { numeric: true });
