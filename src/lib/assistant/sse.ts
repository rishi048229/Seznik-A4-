/**
 * A dependency-free Server-Sent Events parser plus the assistant's typed event reader.
 * Pure TypeScript (no react-native, no DOM): the phone and the website both feed it decoded text chunks.
 *
 *   const parser = createSseParser((event, data) => { ... });
 *   parser.push(decoder.decode(bytes, { stream: true }));
 *   parser.end();
 */
import { type Card, isProviderId, type ProviderId, type StreamEvent, type ToolStatus } from './types';

export type SseHandler = (event: string, data: string, id?: string) => void;

export type SseParser = {
  /** Feed the next decoded text chunk. Chunks may split lines, fields or even "\r\n" anywhere. */
  push: (chunk: string) => void;
  /** The stream ended: dispatch a final event that had no blank line after it. */
  end: () => void;
};

/** The SSE wire format (WHATWG HTML "event stream interpretation"), event by event. */
export function createSseParser(onEvent: SseHandler): SseParser {
  let buffer = '';
  /** The previous chunk ended in "\r": a "\n" at the start of the next one belongs to it. */
  let pendingCR = false;
  let eventName = '';
  let data: string[] = [];
  let hasData = false;
  let lastId: string | undefined;

  function dispatch() {
    if (hasData) {
      onEvent(eventName || 'message', data.join('\n'), lastId);
    }
    eventName = '';
    data = [];
    hasData = false;
  }

  function line(text: string) {
    if (text === '') {
      dispatch();
      return;
    }
    if (text.startsWith(':')) return; // comment / keep-alive
    const colon = text.indexOf(':');
    const field = colon < 0 ? text : text.slice(0, colon);
    let value = colon < 0 ? '' : text.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    switch (field) {
      case 'event':
        eventName = value;
        break;
      case 'data':
        data.push(value);
        hasData = true;
        break;
      case 'id':
        if (!value.includes('\0')) lastId = value;
        break;
      default:
        // retry and unknown fields are ignored.
        break;
    }
  }

  return {
    push(chunk: string) {
      if (!chunk) return;
      let text = chunk;
      if (pendingCR) {
        pendingCR = false;
        if (text.startsWith('\n')) text = text.slice(1);
      }
      buffer += text;
      let start = 0;
      for (let i = 0; i < buffer.length; i += 1) {
        const ch = buffer[i];
        if (ch !== '\n' && ch !== '\r') continue;
        line(buffer.slice(start, i));
        if (ch === '\r') {
          if (i + 1 < buffer.length) {
            if (buffer[i + 1] === '\n') i += 1;
          } else {
            pendingCR = true;
          }
        }
        start = i + 1;
      }
      buffer = buffer.slice(start);
    },
    end() {
      if (buffer) line(buffer);
      buffer = '';
      pendingCR = false;
      dispatch();
    },
  };
}

// ---- the assistant's events (backend/ASSISTANT.md "Chat (streaming)") ----------------------------

const str = (v: unknown): v is string => typeof v === 'string';
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const TOOL_STATUS: readonly ToolStatus[] = ['running', 'done', 'error'];

/** A card is only shown when it carries a bill we can draw and print. */
export function parseCard(value: unknown): Card | null {
  if (!obj(value) || value.kind !== 'bill') return null;
  const doc = value.document;
  if (!obj(doc) || !str(doc.id) || !obj(doc.bill)) return null;
  const bill = doc.bill;
  if (!str(bill.id) || !str(bill.number) || !Array.isArray(bill.lines) || !obj(bill.customer)) return null;
  if (!obj(value.profile) || !obj(value.totals) || !num(value.totals.total)) return null;
  const links = obj(value.links) && str(value.links.studio) ? { studio: value.links.studio } : { studio: '' };
  return { ...(value as unknown as Card), links };
}

/** One SSE event as a typed assistant event, or null for anything unknown or malformed (skipped). */
export function parseStreamEvent(event: string, data: string): StreamEvent | null {
  let json: unknown;
  try {
    json = JSON.parse(data);
  } catch {
    return null;
  }
  if (!obj(json)) return null;
  switch (event) {
    case 'thread':
      // The thread id matters most (the next message continues it), so an unknown provider is kept as sent.
      return str(json.id)
        ? {
            type: 'thread',
            id: json.id,
            title: str(json.title) ? json.title : '',
            provider: (isProviderId(json.provider) ? json.provider : String(json.provider ?? '')) as ProviderId,
            model: str(json.model) ? json.model : '',
          }
        : null;
    case 'text':
      return str(json.delta) ? { type: 'text', delta: json.delta } : null;
    case 'tool': {
      const status = json.status as ToolStatus;
      if (!str(json.id) || !TOOL_STATUS.includes(status)) return null;
      const name = str(json.name) ? json.name : 'tool';
      return { type: 'tool', id: json.id, name, label: str(json.label) && json.label ? json.label : name, status };
    }
    case 'card': {
      const card = parseCard(json);
      return card ? { type: 'card', card } : null;
    }
    case 'done': {
      const usage = obj(json.usage) && num(json.usage.used) && num(json.usage.limit) ? { used: json.usage.used, limit: json.usage.limit } : { used: -1, limit: -1 };
      return { type: 'done', messageId: str(json.messageId) ? json.messageId : '', usage };
    }
    case 'error':
      return { type: 'error', code: str(json.code) ? json.code : 'server_error', message: str(json.message) ? json.message : '' };
    default:
      return null;
  }
}
