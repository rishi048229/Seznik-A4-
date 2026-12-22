import { AnthropicAdapter } from './anthropic';
import { GeminiAdapter } from './gemini';
import { OpenAIAdapter } from './openai';
import type { ProviderAdapter, ProviderId } from './types';

export * from './types';

const real: Record<ProviderId, ProviderAdapter> = { anthropic: new AnthropicAdapter(), gemini: new GeminiAdapter(), openai: new OpenAIAdapter() };

/** The real SDK adapters, unless Deps.assistantProviders replaces one (tests). */
export function providerFor(override: Partial<Record<ProviderId, ProviderAdapter>> | undefined, id: ProviderId): ProviderAdapter {
  return override?.[id] ?? real[id];
}
