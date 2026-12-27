/*
 * Which AI apps the consent page may call "verified", judged ONLY by where the authorization code is sent back
 * (the redirect URI). Dynamic client registration lets anyone pick any client_name and client_uri, so those two
 * are never trusted for anything; the redirect host is what decides who receives access to the account.
 *
 *   verified    https redirect on a known AI app's own domain (Claude, ChatGPT, ...)
 *   local       http://localhost / 127.0.0.1 / [::1]: an app on the person's own computer (Claude Code, MCP Inspector)
 *   app         a private-use scheme (cursor://, vscode://): an app installed on the person's own device
 *   unverified  any other https site: the consent page warns loudly and asks for an explicit confirmation
 */

export interface KnownApp { name: string; hosts: string[]; schemes?: string[]; brand: RegExp }

export const KNOWN_APPS: KnownApp[] = [
  { name: 'Claude', hosts: ['claude.ai', 'claude.com'], schemes: ['claude'], brand: /claude|anthropic/ },
  { name: 'ChatGPT', hosts: ['chatgpt.com', 'chat.openai.com', 'platform.openai.com'], brand: /chatgpt|openai|gpt/ },
  { name: 'Gemini', hosts: ['gemini.google.com', 'aistudio.google.com'], brand: /gemini|google|bard/ },
  { name: 'Microsoft Copilot', hosts: ['copilotstudio.microsoft.com', 'global.consent.azure-apim.net', 'copilot.microsoft.com'], brand: /copilot|microsoft|azure/ },
  { name: 'Visual Studio Code', hosts: ['vscode.dev', 'insiders.vscode.dev'], schemes: ['vscode', 'vscode-insiders'], brand: /vscode|visualstudio/ },
  { name: 'Cursor', hosts: ['cursor.com'], schemes: ['cursor'], brand: /cursor/ },
  { name: 'Windsurf', hosts: [], schemes: ['windsurf'], brand: /windsurf|codeium/ },
  { name: 'Perplexity', hosts: ['www.perplexity.ai', 'perplexity.ai'], brand: /perplexity/ },
  { name: 'Le Chat (Mistral)', hosts: ['chat.mistral.ai'], brand: /mistral|lechat/ },
];

/** Names nobody else may use over the web: Seznik itself. */
const RESERVED = /seznik|a4print/;

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

export type RedirectKind = 'verified' | 'local' | 'app' | 'unverified';
export interface RedirectInfo { kind: RedirectKind; host: string; app?: string }

const onHost = (host: string, hosts: string[]) => hosts.some((h) => host === h || host.endsWith('.' + h));

export function classifyRedirect(uri: string): RedirectInfo {
  let u: URL;
  try {
    u = new URL(uri);
  } catch {
    return { kind: 'unverified', host: '' };
  }
  const scheme = u.protocol.slice(0, -1).toLowerCase();
  if (scheme === 'http' || scheme === 'https') {
    const host = u.hostname.toLowerCase();
    if (LOOPBACK.has(host)) return { kind: 'local', host: u.host };
    if (scheme === 'https') {
      const app = KNOWN_APPS.find((a) => onHost(host, a.hosts));
      if (app) return { kind: 'verified', host: u.host, app: app.name };
    }
    return { kind: 'unverified', host: u.host };
  }
  const app = KNOWN_APPS.find((a) => a.schemes?.includes(scheme));
  return { kind: 'app', host: `${scheme}://`, ...(app ? { app: app.name } : {}) };
}

/**
 * Registration check: a client whose NAME looks like a known AI app (or Seznik) may only send codes to that app's
 * own domains, the person's own computer, or an app scheme. "Claude" returning to https://evil.example is refused.
 * Returns a reason, or null when the registration is fine.
 */
export function impersonationProblem(clientName: string, clientUri: string | null, redirectUris: string[]): string | null {
  const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const name = squash(clientName) + ' ' + squash(clientUri ? safeHost(clientUri) : '');
  const reserved = RESERVED.test(name);
  const brands = KNOWN_APPS.filter((a) => a.brand.test(name));
  if (!reserved && !brands.length) return null;
  for (const raw of redirectUris) {
    const info = classifyRedirect(raw);
    if (info.kind === 'local' || info.kind === 'app') continue;
    if (!reserved && info.kind === 'verified' && brands.some((b) => b.name === info.app)) continue;
    return reserved
      ? 'client_name must not use the Seznik name'
      : `A client named like ${brands[0].name} must redirect to ${brands[0].name}'s own domain, localhost or an app scheme`;
  }
  return null;
}

function safeHost(uri: string): string {
  try {
    return new URL(uri).hostname;
  } catch {
    return '';
  }
}
