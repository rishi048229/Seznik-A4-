import type { ProviderId, Status } from '@/lib/assistant/types';
import { AssistantApiError } from './api';

/** Plain words for the assistant pages. */

const FALLBACK_NAME: Record<ProviderId, string> = { anthropic: 'Claude', gemini: 'Gemini', openai: 'ChatGPT' };

export function providerName(status: Status | null, id: string | undefined): string {
  if (!id) return 'your AI';
  return status?.providers.find((p) => p.id === id)?.name ?? FALLBACK_NAME[id as ProviderId] ?? 'your AI';
}

/** Neutral letter mark for a provider (no company logos). */
export function providerMark(id: string | undefined): string {
  return id === 'anthropic' ? 'Cl' : id === 'gemini' ? 'Ge' : id === 'openai' ? 'GP' : 'AI';
}

export type InlineAction = 'reconnect' | 'new-chat' | 'retry';

/** The `error` event of a chat stream. */
export function streamErrorText(code: string, ai: string): { text: string; action?: InlineAction } {
  switch (code) {
    case 'key_invalid':
      return { text: `${ai} rejected your API key. It may have been deleted or expired. Connect a new key to keep chatting.`, action: 'reconnect' };
    case 'provider_rate_limited':
      return { text: `${ai} is limiting requests on your key right now. Wait a minute, then try again.`, action: 'retry' };
    case 'provider_quota':
      return { text: `Your ${ai} account is out of credit or quota. Add credit in your ${ai} account, then try again.`, action: 'retry' };
    case 'provider_error':
      return { text: `${ai} had a problem answering. Try again in a moment.`, action: 'retry' };
    case 'refused':
      return { text: `${ai} declined this request. Try asking in a different way.` };
    case 'too_long':
      return { text: 'This chat has grown too long. Start a new chat to keep going.', action: 'new-chat' };
    default:
      return { text: 'Seznik had a problem with this answer. Try again in a moment.', action: 'retry' };
  }
}

function nextMonth(): string {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + 1, 1).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** A JSON error from any assistant endpoint (chat errors before the stream starts included). */
export function apiErrorText(error: unknown, ai = 'your AI'): string {
  if (error instanceof AssistantApiError) {
    switch (error.code) {
      case 'plan_required':
        return 'The assistant is part of Seznik Professional.';
      case 'limit_reached':
        return `You have used all your assistant messages for this month. They start again on ${nextMonth()}.`;
      case 'rate_limited':
        return 'That is a lot of messages in a minute. Wait a moment, then send again.';
      case 'no_key':
        return 'No AI is connected. Connect your own key to chat.';
      case 'thread_model_changed':
        return 'The model changed, so this chat cannot continue. Start a new chat.';
      case 'not_found':
        return 'This chat no longer exists.';
      case 'bad_request':
        return 'Messages can be up to 4,000 characters.';
      case 'assistant_off':
        return 'The assistant is switched off on the server right now.';
      case 'invalid_key':
        return `${ai} did not accept this key. Check that you copied all of it, and that it is an API key, not a password.`;
      case 'provider_unreachable':
        return `Could not reach ${ai} to check the key. Try again in a moment.`;
      case 'unauthorized':
        return 'Your sign-in has ended. Sign in again to continue.';
      case 'network':
        return 'Could not reach Seznik. Check your internet connection and try again.';
      default:
        return 'Seznik had a problem. Please try again in a moment.';
    }
  }
  return 'Something went wrong. Please try again.';
}

export function timeAgo(at: number): string {
  const diff = Date.now() - at;
  if (diff < 60_000) return 'now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  if (diff < 7 * 86_400_000) return `${Math.floor(diff / 86_400_000)}d`;
  return new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
