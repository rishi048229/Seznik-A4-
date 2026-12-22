/**
 * The chat screen's state as a pure reducer: a thread's messages, the reply being streamed, and errors.
 * No react-native, no DOM: the phone (and the website, if it wants) drives it with stream events.
 */
import type { Card, DisplayMessage, StreamEvent, ThreadDetail, ToolStatus } from './types';

export type ToolChip = { id: string; name: string; label: string; status: ToolStatus };
export type ChatError = { code: string; message: string };

export type UserMessage = { role: 'user'; id: string; text: string; createdAt: number };
export type AssistantMessage = {
  role: 'assistant';
  id: string;
  text: string;
  tools: ToolChip[];
  cards: Card[];
  /** Text is still arriving. */
  streaming: boolean;
  /** The person pressed Stop. */
  stopped: boolean;
  /** The stream ended with an error (text before it is kept). */
  error: ChatError | null;
  createdAt: number;
};
export type ChatMessage = UserMessage | AssistantMessage;

export type ChatPhase = 'idle' | 'loading' | 'sending' | 'streaming';

export type ChatState = {
  threadId: string | null;
  title: string;
  /** The provider and model this thread is bound to ('' for a new chat). */
  provider: string;
  model: string;
  messages: ChatMessage[];
  phase: ChatPhase;
  /** The thread being opened; a late answer for another one is ignored. */
  loadingId: string | null;
  /** A problem that is not part of any reply: the message was not sent, or a chat did not open. */
  notice: ChatError | null;
  /** From the last `done` event. */
  usage: { used: number; limit: number } | null;
};

export type ChatAction =
  | { type: 'new' }
  | { type: 'loading'; threadId: string }
  | { type: 'loaded'; detail: ThreadDetail }
  | { type: 'loadFailed'; threadId: string; error: ChatError }
  | { type: 'send'; userId: string; assistantId: string; text: string; at: number }
  | { type: 'event'; event: StreamEvent }
  /** Refused before the stream started: the message was not sent, so it is taken out again. */
  | { type: 'requestFailed'; error: ChatError }
  /** The connection broke mid-stream. */
  | { type: 'streamFailed'; error: ChatError }
  | { type: 'stopped' }
  /** The stream closed without `done` or `error`. */
  | { type: 'ended' }
  | { type: 'dismissNotice' };

export const initialChat: ChatState = {
  threadId: null,
  title: '',
  provider: '',
  model: '',
  messages: [],
  phase: 'idle',
  loadingId: null,
  notice: null,
  usage: null,
};

export function isBusy(state: ChatState) {
  return state.phase === 'sending' || state.phase === 'streaming';
}

/** Server history → chat messages. Tools from history are finished (done or error). */
export function fromDisplay(messages: DisplayMessage[]): ChatMessage[] {
  return messages.map((m) =>
    m.role === 'user'
      ? { role: 'user', id: m.id, text: m.text, createdAt: m.createdAt }
      : {
          role: 'assistant',
          id: m.id,
          text: m.text,
          tools: (m.tools ?? []).map((t, i) => ({ id: `${m.id}-t${i}`, name: t.name, label: t.label, status: t.ok ? 'done' : 'error' })),
          cards: m.cards ?? [],
          streaming: false,
          stopped: false,
          error: null,
          createdAt: m.createdAt,
        },
  );
}

/** Applies a change to the reply being streamed (the last assistant message that is streaming). */
function patchStreaming(state: ChatState, patch: (m: AssistantMessage) => AssistantMessage): ChatState {
  const index = findLastIndex(state.messages, (m) => m.role === 'assistant' && m.streaming);
  if (index < 0) return state;
  const messages = state.messages.slice();
  messages[index] = patch(messages[index] as AssistantMessage);
  return { ...state, messages };
}

function findLastIndex<T>(list: T[], test: (item: T) => boolean) {
  for (let i = list.length - 1; i >= 0; i -= 1) if (test(list[i])) return i;
  return -1;
}

function upsert<T>(list: T[], item: T, same: (a: T) => boolean): T[] {
  const index = list.findIndex(same);
  if (index < 0) return [...list, item];
  const next = list.slice();
  next[index] = item;
  return next;
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'new':
      return { ...initialChat, usage: state.usage };

    case 'loading':
      return { ...initialChat, usage: state.usage, threadId: action.threadId, phase: 'loading', loadingId: action.threadId };

    case 'loaded': {
      if (state.loadingId !== action.detail.thread.id) return state;
      const t = action.detail.thread;
      return {
        ...state,
        threadId: t.id,
        title: t.title,
        provider: t.provider,
        model: t.model,
        messages: fromDisplay(action.detail.messages),
        phase: 'idle',
        loadingId: null,
        notice: null,
      };
    }

    case 'loadFailed':
      if (state.loadingId !== action.threadId) return state;
      return { ...initialChat, usage: state.usage, notice: action.error };

    case 'send':
      return {
        ...state,
        phase: 'sending',
        notice: null,
        messages: [
          ...state.messages,
          { role: 'user', id: action.userId, text: action.text, createdAt: action.at },
          { role: 'assistant', id: action.assistantId, text: '', tools: [], cards: [], streaming: true, stopped: false, error: null, createdAt: action.at },
        ],
      };

    case 'requestFailed': {
      // Take out the user message and the empty reply added by 'send'.
      const index = findLastIndex(state.messages, (m) => m.role === 'assistant' && m.streaming);
      const messages = index >= 1 ? [...state.messages.slice(0, index - 1), ...state.messages.slice(index + 1)] : state.messages;
      return { ...state, messages, phase: 'idle', notice: action.error };
    }

    case 'streamFailed':
      return { ...patchStreaming(state, (m) => ({ ...m, streaming: false, error: action.error })), phase: 'idle' };

    case 'stopped':
      return { ...patchStreaming(state, (m) => ({ ...m, streaming: false, stopped: true, tools: settleTools(m.tools) })), phase: 'idle' };

    case 'ended':
      if (!isBusy(state)) return state;
      return { ...patchStreaming(state, (m) => ({ ...m, streaming: false, tools: settleTools(m.tools) })), phase: 'idle' };

    case 'dismissNotice':
      return { ...state, notice: null };

    case 'event':
      return applyEvent(state, action.event);

    default:
      return state;
  }
}

/** Tools still "running" when a reply ends did not finish. */
function settleTools(tools: ToolChip[]): ToolChip[] {
  return tools.some((t) => t.status === 'running') ? tools.map((t) => (t.status === 'running' ? { ...t, status: 'error' } : t)) : tools;
}

function applyEvent(state: ChatState, event: StreamEvent): ChatState {
  switch (event.type) {
    case 'thread':
      return { ...state, threadId: event.id, title: event.title || state.title, provider: event.provider, model: event.model, phase: 'streaming' };
    case 'text':
      return patchStreaming(state, (m) => ({ ...m, text: m.text + event.delta }));
    case 'tool':
      return patchStreaming(state, (m) => ({
        ...m,
        tools: upsert(m.tools, { id: event.id, name: event.name, label: event.label, status: event.status }, (t) => t.id === event.id),
      }));
    case 'card':
      return patchStreaming(state, (m) => ({
        ...m,
        cards: upsert(m.cards, event.card, (c) => c.document.id === event.card.document.id),
      }));
    case 'done': {
      const next = patchStreaming(state, (m) => ({ ...m, streaming: false, tools: settleTools(m.tools) }));
      return { ...next, phase: 'idle', usage: event.usage.used >= 0 ? event.usage : state.usage };
    }
    case 'error': {
      const next = patchStreaming(state, (m) => ({ ...m, streaming: false, tools: settleTools(m.tools), error: { code: event.code, message: event.message } }));
      return { ...next, phase: 'idle' };
    }
    default:
      return state;
  }
}
