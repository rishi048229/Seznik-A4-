import type { Bill, BillTotals, BusinessProfile } from '@/lib/bills/types';

/**
 * Seznik Assistant: the in-app AI chat that runs on the user's OWN API key (Claude, Gemini or ChatGPT).
 * These types follow the server contract in backend/ASSISTANT.md exactly. Shared by the website and the
 * phone app; no React, no platform APIs.
 */

export type ProviderId = 'anthropic' | 'gemini' | 'openai';

export type Provider = { id: ProviderId; name: string; keyUrl: string };

export type Connection = {
  provider: ProviderId;
  /** Only a preview such as "sk-ant-…abcd"; the key itself never comes back. */
  keyPreview: string;
  model: string;
  models: string[];
  connectedAt: number;
};

export type Usage = {
  /** "2026-12" (calendar month, India time). */
  month: string;
  used: number;
  /** 200 on Plus and Business, 0 on Free. */
  limit: number;
};

/** GET /v1/assistant (also the body of PUT /key and PATCH). */
export type Status = {
  /** False when the server has no ASSISTANT_KEY_SECRET: the assistant is off. */
  configured: boolean;
  plan: string;
  /** False on the Free plan. */
  allowed: boolean;
  providers: Provider[];
  connection: Connection | null;
  usage: Usage;
};

export type Thread = {
  id: string;
  title: string;
  provider: ProviderId;
  model: string;
  createdAt: number;
  updatedAt: number;
};

export type ToolResult = { name: string; label: string; ok: boolean };

/** A bill card: the same object the MCP tools return as structuredContent (billPayload on the server). */
export type Card = {
  kind: 'bill';
  document: { id: string /* "bill:<id>" */; kind: 'bill'; bill: Bill };
  /** Signature stripped. */
  profile: BusinessProfile;
  totals: BillTotals;
  /** links.studio is the website link /bills?bill=<id>. */
  links: { studio: string };
};

export type DisplayMessage = {
  id: string;
  role: 'user' | 'assistant';
  /** Markdown-ish plain text. */
  text: string;
  tools: ToolResult[];
  cards: Card[];
  createdAt: number;
};

export type ThreadDetail = { thread: Thread; messages: DisplayMessage[] };

/** Error codes the `error` stream event can carry (the stream's last event on failure). */
export type StreamErrorCode = 'key_invalid' | 'provider_rate_limited' | 'provider_quota' | 'provider_error' | 'refused' | 'too_long' | 'server_error';

/** Error codes of a JSON error answer (before a chat stream starts, or from the other endpoints). */
export type AssistantErrorCode =
  | 'plan_required'
  | 'limit_reached'
  | 'rate_limited'
  | 'no_key'
  | 'thread_model_changed'
  | 'not_found'
  | 'bad_request'
  | 'assistant_off'
  | 'invalid_key'
  | 'provider_unreachable'
  | 'unauthorized'
  | 'network'
  | 'server';

export type ToolStatus = 'running' | 'done' | 'error';

/** One server-sent event of POST /v1/assistant/chat, parsed. */
export type StreamEvent =
  | { type: 'thread'; id: string; title: string; /** A ProviderId; '' if the server left it out. */ provider: ProviderId | (string & {}); model: string }
  | { type: 'text'; delta: string }
  | { type: 'tool'; id: string; name: string; label: string; status: ToolStatus }
  | { type: 'card'; card: Card }
  | { type: 'done'; messageId: string; usage: { used: number; limit: number } }
  | { type: 'error'; code: StreamErrorCode | (string & {}); message: string };

export const PROVIDER_IDS: readonly ProviderId[] = ['anthropic', 'gemini', 'openai'];

export const MESSAGE_MAX = 4000;

export function isProviderId(value: unknown): value is ProviderId {
  return value === 'anthropic' || value === 'gemini' || value === 'openai';
}

/** "bill:abc" → "abc" (the id Bills uses in /bills?bill=<id>). */
export function billIdOf(card: Card): string {
  return card.document.id.replace(/^bill:/, '') || card.document.bill.id;
}
