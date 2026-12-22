/**
 * Plain words for every assistant error code (backend/ASSISTANT.md), and what the screen should offer.
 * Pure TypeScript: no react-native, no DOM.
 */

export type ErrorAction = 'reconnect' | 'new-chat' | 'retry' | 'plan' | 'sign-in' | null;

export type FriendlyError = { title: string; message: string; action: ErrorAction };

const PROVIDER_NAMES: Record<string, string> = { anthropic: 'Claude', gemini: 'Gemini', openai: 'ChatGPT' };

export function providerName(id: string | null | undefined): string {
  return (id && PROVIDER_NAMES[id]) || 'your AI';
}

/** `provider` is the connected provider's id, so the words can name it. */
export function friendlyAssistantError(code: string, provider?: string | null): FriendlyError {
  const ai = providerName(provider);
  switch (code) {
    // ---- before the stream ----
    case 'plan_required':
      return { title: 'A Plus feature', message: 'The assistant is part of Plus and Business.', action: 'plan' };
    case 'limit_reached':
      return { title: 'Monthly limit reached', message: 'You have used all your assistant messages this month. They reset on the 1st.', action: null };
    case 'rate_limited':
      return { title: 'Slow down a little', message: 'That is more than 10 messages a minute. Wait a moment, then send again.', action: 'retry' };
    case 'no_key':
      return { title: 'Connect your AI', message: 'Connect Claude, Gemini or ChatGPT with your own key to start.', action: 'reconnect' };
    case 'thread_model_changed':
      return { title: 'New chat started', message: 'You changed the AI or model, so this message went to a new chat.', action: null };
    case 'not_found':
      return { title: 'Chat not found', message: 'That chat was deleted. Start a new one.', action: 'new-chat' };
    case 'bad_request':
      return { title: 'Could not send', message: 'Messages can be up to 4,000 characters.', action: null };
    case 'assistant_off':
      return { title: 'Assistant is off', message: 'The assistant is switched off on the server right now. Try again later.', action: null };
    case 'invalid_key':
      return { title: 'Key not accepted', message: `${ai} did not accept this key. Copy it again from your ${ai} account and paste the whole key.`, action: null };
    case 'provider_unreachable':
      return { title: `Could not reach ${ai}`, message: `${ai} did not answer while we checked the key. Try again in a minute.`, action: 'retry' };
    case 'unauthorized':
      return { title: 'Sign in again', message: 'Your sign-in has expired. Sign in again to use the assistant.', action: 'sign-in' };
    case 'not_configured':
      return { title: 'Cloud not set up', message: 'This build has no cloud connection, so the assistant is not available.', action: null };
    case 'network':
      return { title: 'No connection', message: 'Could not reach Seznik. Check your internet and try again.', action: 'retry' };

    // ---- the stream's error event ----
    case 'key_invalid':
      return { title: `${ai} rejected your key`, message: `The key may have been deleted or expired. Reconnect with a new ${ai} key.`, action: 'reconnect' };
    case 'provider_rate_limited':
      return { title: `${ai} is busy`, message: `${ai} is limiting requests on your account. Wait a minute and try again.`, action: 'retry' };
    case 'provider_quota':
      return { title: `Out of ${ai} credit`, message: `Your ${ai} account is out of credit or quota. Add credit in your ${ai} account, then try again.`, action: null };
    case 'provider_error':
      return { title: `${ai} had a problem`, message: `${ai} could not answer this time. Try again.`, action: 'retry' };
    case 'refused':
      return { title: 'The AI declined', message: 'The model would not do this. Try asking in a different way.', action: null };
    case 'too_long':
      return { title: 'This chat is full', message: 'The chat has grown too long for the model. Start a new chat to carry on.', action: 'new-chat' };
    case 'server_error':
    case 'server':
    default:
      return { title: 'Something went wrong', message: 'The assistant had a problem. Try again in a moment.', action: 'retry' };
  }
}

/** "12 / 200". */
export function usageText(usage: { used: number; limit: number } | null | undefined): string {
  if (!usage || usage.limit <= 0) return '';
  return `${Math.max(0, usage.used)} / ${usage.limit}`;
}

/** Starter prompts on an empty chat. */
export const STARTERS: string[] = [
  'Make a bill for 2 kg basmati rice at ₹120 per kg, 5% GST',
  'Show my unpaid bills from this month',
  'Change the last bill: add 1 box of tea at ₹250',
  'Find my customer Sharma Traders',
];
