import { Morph, AlertTriangle, Bot, Check, Copy, KeyRound, LoaderCircle, Plug, RefreshCw, ScrollText, ShieldCheck, Sparkles, Unplug, X } from '~/components/icons/glyph';
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router';

import { AI_GUIDE_APPS } from '@/lib/ai-guide';
import { ApiError } from '@/lib/sync/core/errors';
import { AiPrompts, AiSteps } from '~/components/plans/AiGuide';
import { Rise } from '~/components/studio/SectionCard';
import { PageHead } from '~/components/ui';
import { confirm, toast } from '~/lib/dialog';
import { signInHref, useMcpAccount } from '~/lib/mcp/account';
import { useFreePlan } from '~/lib/sync/status';
import { createKey, listActivity, listConnections, mcpErrorText, revokeConnection } from '~/lib/mcp/api';
import { MCP_SCOPES, SCOPE_TEXT, timeAgo, type McpActivityItem, type McpConnection, type McpNewKey, type McpScope } from '~/lib/mcp/types';
import { NotSetUp } from './authUi';
import './connected-ais.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

type AppId = 'claude' | 'chatgpt' | 'cursor' | 'claude-code' | 'gemini';

const APPS: { id: AppId; name: string }[] = [
  { id: 'claude', name: 'Claude' },
  { id: 'chatgpt', name: 'ChatGPT' },
  { id: 'cursor', name: 'Cursor' },
  { id: 'claude-code', name: 'Claude Code' },
  { id: 'gemini', name: 'Gemini CLI' },
];

const CHATGPT = AI_GUIDE_APPS.find((a) => a.id === 'chatgpt')!;

const KEY_PLACEHOLDER = '<your Seznik key>';

/** The page any AI agent can read and follow to connect itself (served from public/mcp.md). */
const SETUP_DOC = `${typeof window === 'undefined' ? 'https://seznik-a4-web-zeta.vercel.app' : window.location.origin}/mcp.md`;
const SETUP_PROMPT = `Connect Seznik A4 to this AI. Fetch ${SETUP_DOC} and follow it.`;

/** Cursor's one-click install link: base64 of the mcp.json entry. */
function cursorInstallLink(url: string) {
  return `cursor://anysphere.cursor-deeplink/mcp/install?name=seznik&config=${encodeURIComponent(btoa(JSON.stringify({ url })))}`;
}

/** Setup per app. Every app signs in through the Seznik page (OAuth); a key is the fallback for apps that cannot open a browser. */
function setupFor(app: AppId, url: string, key: string | null) {
  const k = key ?? KEY_PLACEHOLDER;
  switch (app) {
    case 'claude':
      return {
        file: 'Claude · claude.ai/customize/connectors',
        steps: ['Open claude.ai/customize/connectors (web or desktop; works on the Free plan)', 'Add → Add custom connector, paste the server URL, Continue → Add', 'Click Connect, sign in to Seznik and press Allow'],
        snippet: url,
        keySnippet: null,
      };
    case 'chatgpt':
      return {
        file: 'ChatGPT · chatgpt.com/plugins',
        steps: CHATGPT.steps,
        note: CHATGPT.where,
        snippet: url,
        keySnippet: null,
      };
    case 'cursor':
      return {
        file: '~/.cursor/mcp.json',
        steps: ['Press “Add to Cursor” above, or add this to ~/.cursor/mcp.json', 'In Cursor Settings → MCP, click Connect next to seznik', 'Sign in to Seznik in the browser and press Allow'],
        snippet: JSON.stringify({ mcpServers: { seznik: { url } } }, null, 2),
        keySnippet: JSON.stringify({ mcpServers: { seznik: { url, headers: { Authorization: `Bearer ${k}` } } } }, null, 2),
      };
    case 'claude-code':
      return {
        file: 'Terminal',
        steps: ['Run this in a terminal', 'In Claude Code type /mcp, choose seznik → Authenticate', 'Sign in to Seznik in the browser and press Allow'],
        snippet: `claude mcp add --transport http --scope user seznik ${url}`,
        keySnippet: `claude mcp add --transport http --scope user seznik ${url} --header "Authorization: Bearer ${k}"`,
      };
    case 'gemini':
      return {
        file: 'Terminal',
        steps: ['Run this in a terminal', 'Restart Gemini CLI and run /mcp auth seznik', 'Sign in to Seznik in the browser and press Allow'],
        snippet: `gemini mcp add --transport http --scope user seznik ${url}`,
        keySnippet: JSON.stringify({ mcpServers: { seznik: { httpUrl: url, headers: { Authorization: `Bearer ${k}` } } } }, null, 2),
      };
  }
}

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = useCallback(async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 1600);
    } catch {
      toast({ message: 'Could not copy. Select the text and copy it yourself.', tone: 'danger' });
    }
  }, []);
  return { copied, copy };
}

function CopyButton({ text, id, copy, copied, dark }: { text: string; id: string; copy: (t: string, id: string) => void; copied: string | null; dark?: boolean }) {
  return (
    <button type="button" className={`ai-mini${dark ? ' ai-mini-dark' : ''}`} onClick={() => void copy(text, id)}>
      <Morph when={copied === id} on={Check} off={Copy} size={14} /> {copied === id ? 'Copied' : 'Copy'}
    </button>
  );
}

function Mono({ name }: { name: string }) {
  const letters = name.replace(/[^a-z0-9 ]/gi, '').split(/\s+/).filter(Boolean);
  const text = letters.length > 1 ? letters[0][0] + letters[1][0] : (letters[0] ?? 'AI').slice(0, 2);
  return <span className="ai-mono">{text.slice(0, 1).toUpperCase() + text.slice(1, 2).toLowerCase()}</span>;
}

function fmtDate(at: string | number) {
  const t = typeof at === 'number' ? at : Date.parse(at);
  return Number.isFinite(t) ? new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';
}

function fmtTime(at: string | number) {
  const t = typeof at === 'number' ? at : Date.parse(at);
  if (!Number.isFinite(t)) return '';
  const d = new Date(t);
  const today = new Date();
  return d.toDateString() === today.toDateString() ? d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** /account/ai: which AI apps can use this account through the Seznik MCP, keys for CLI/editor AIs, and their log. */
export function ConnectedAis() {
  const account = useMcpAccount();
  const ready = account.state === 'ready';
  const [serverUrl, setServerUrl] = useState('');
  const [connections, setConnections] = useState<McpConnection[] | null>(null);
  const [activity, setActivity] = useState<McpActivityItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const free = useFreePlan();
  const [refused, setPlan] = useState(false);
  const plan = free || refused;
  const [busy, setBusy] = useState(false);
  const [app, setApp] = useState<AppId>('claude');
  const [newKey, setNewKey] = useState<McpNewKey | null>(null);
  const { copied, copy } = useCopy();

  const load = useCallback(async () => {
    setError(null);
    try {
      const [c, a] = await Promise.all([listConnections(), listActivity(50)]);
      setServerUrl(c.serverUrl);
      setConnections(c.connections);
      setActivity(a);
      setPlan(false);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'plan_required') setPlan(true);
      else setError(mcpErrorText(e));
      setConnections((c) => c ?? []);
      setActivity((a) => a ?? []);
    }
  }, []);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  if (account.state === 'signed-out') return <Navigate to={signInHref()} replace />;

  const revoke = async (c: McpConnection) => {
    const yes = await confirm({
      title: `Remove ${c.name}?`,
      message:
        c.kind === 'key'
          ? `The key ${c.keyPreview ? `${c.keyPreview}… ` : ''}stops working at once. Anything set up with it (Cursor, Claude Code, Gemini CLI) can no longer use your Seznik account.`
          : `${c.name} can no longer use your Seznik account. You can connect it again any time from its connector settings.`,
      confirmLabel: c.kind === 'key' ? 'Delete key' : 'Remove access',
      cancelLabel: 'Keep it',
      tone: 'danger',
    });
    if (!yes) return;
    setBusy(true);
    try {
      await revokeConnection(c.id);
      setConnections((list) => (list ?? []).filter((x) => x.id !== c.id));
      if (newKey?.id === c.id) setNewKey(null);
      toast({ message: `${c.name} removed`, tone: 'success' });
    } catch (e) {
      toast({ message: mcpErrorText(e), tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  /** After an upgrade: ask the server for the plan, then load the page again. */
  const checkPlan = async () => {
    const { syncController } = await import('~/lib/sync/manager');
    await syncController().me().catch(() => undefined);
    await load();
  };

  const setup = setupFor(app, serverUrl || 'https://…/mcp', newKey?.key ?? null);

  const connectedCard = connections ? (
    <Rise delay={0.04}>
        <section className="ai-card" aria-labelledby="ai-conns">
          <h2 id="ai-conns">
            <Bot size={17} /> Connected apps and keys <span className="ai-count">{connections.length}</span>
          </h2>
          {connections.length === 0 ? (
            <div className="ai-empty">
              <Unplug size={22} />
              <b>No AI is connected yet</b>
              <span>Copy the prompt into your AI agent, or add Seznik as a connector in Claude or ChatGPT.</span>
            </div>
          ) : (
            <ul className="ai-conns">
              {connections.map((c) => (
                <li key={c.id}>
                  <Mono name={c.name} />
                  <div className="ai-conn-t">
                    <b>
                      {c.name}
                      <em data-kind={c.kind}>{c.kind === 'key' ? <><KeyRound size={11} /> {c.keyPreview ? `${c.keyPreview}…` : 'Key'}</> : <><ShieldCheck size={11} /> Signed in</>}</em>
                    </b>
                    <span className="ai-scopes">
                      {MCP_SCOPES.filter((s) => c.scopes.includes(s)).map((s) => (
                        <i key={s} data-s={s}>
                          {SCOPE_TEXT[s].short}
                        </i>
                      ))}
                    </span>
                    <span className="ai-when">
                      {c.lastUsedAt ? `Last used ${timeAgo(c.lastUsedAt)}` : 'Not used yet'} · added {fmtDate(c.createdAt)}
                    </span>
                  </div>
                  <button type="button" className="ai-btn ai-btn-danger" disabled={busy} onClick={() => void revoke(c)}>
                    <Unplug size={14} /> {c.kind === 'key' ? 'Delete' : 'Revoke'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </Rise>
  ) : null;

  return (
    <div className="ai-page">
      <PageHead title="Connect an AI app" caption="An AI app you already use can make notices, letters, worksheets and bills in your account, ready to print." back="/profile" eyebrow="Me" />

      {account.state === 'not-configured' ? (
        <div className="glass-card auth-card">
          <NotSetUp />
        </div>
      ) : account.state === 'loading' || connections === null ? (
        <div className="ai-loading" role="status">
          <LoaderCircle size={22} className="ai-spin" /> Loading…
        </div>
      ) : (
        <>
          {plan ? (
            <Rise>
              <div className="ai-card ai-notice">
                <StoryBox className="ai-ico ai-ico-sun">
                  <Sparkles size={20} />
                </StoryBox>
                <div>
                  <b>Connecting an AI app is a Professional feature</b>
                  <p>Your account is on Starter. With Seznik Professional you can connect Claude, ChatGPT, Cursor or Gemini.</p>
                  <Link to="/account/plus" className="ai-btn ai-btn-primary">
                    See Professional
                  </Link>{' '}
                  <button type="button" className="ai-btn" onClick={() => void checkPlan()}>
                    <RefreshCw size={14} /> Check again
                  </button>
                </div>
              </div>
            </Rise>
          ) : null}
          {error && !plan ? (
            <div className="ai-card ai-notice ai-notice-bad" role="alert">
              <StoryBox className="ai-ico ai-ico-bad">
                <AlertTriangle size={20} />
              </StoryBox>
              <div>
                <b>Could not load your connections</b>
                <p>{error}</p>
                <button type="button" className="ai-btn" onClick={() => void load()}>
                  <RefreshCw size={14} /> Try again
                </button>
              </div>
            </div>
          ) : null}

          {/* A free account that connected something earlier (on Plus) can still remove it. */}
          {plan && connections.length ? connectedCard : null}
          {plan || connections.length ? null : (
            <Rise>
              <section className="ai-card" aria-labelledby="ai-first">
                <h2 id="ai-first">
                  <Plug size={17} /> Connect your AI once
                </h2>
                <AiSteps />
              </section>
            </Rise>
          )}
          <Rise delay={0.02}>
            <section className="ai-card" aria-labelledby="ai-ask">
              <h2 id="ai-ask">
                <Sparkles size={17} /> What to ask your AI
              </h2>
              <p className="ai-lead">{plan ? 'With Professional you connect your AI once, then copy a request like these into it.' : 'Copy a request into your AI. The page shows up in your account, ready to print.'}</p>
              <AiPrompts />
            </section>
          </Rise>
          {plan ? null : (
          <>
          <div className="ai-grid">
            <div className="ai-col">
              <Rise>
                <section className="ai-card" aria-labelledby="ai-server">
                  <h2 id="ai-server">
                    <Plug size={17} /> Seznik MCP server
                  </h2>
                  <p className="ai-lead">Paste this address into your AI app's connector settings. Apps that sign in (Claude, ChatGPT) ask you to approve on a Seznik page.</p>
                  <div className="ai-url">
                    <code>{serverUrl || '…'}</code>
                    <CopyButton text={serverUrl} id="url" copy={copy} copied={copied} />
                  </div>
                </section>
              </Rise>

              {connectedCard}

              <Rise delay={0.08}>
                <ActivityCard activity={activity ?? []} onRefresh={() => void load()} />
              </Rise>
            </div>

            <div className="ai-col">
              <Rise delay={0.03}>
                <section className="ai-card ai-quick" aria-labelledby="ai-quick">
                  <h2 id="ai-quick">
                    <Sparkles size={17} /> Connect with one prompt
                  </h2>
                  <p className="ai-lead">Paste this into Claude Code, Cursor, Gemini CLI or any AI agent. It sets Seznik up by itself; you only press Allow on the Seznik page.</p>
                  <div className="ai-snip">
                    <div className="ai-snip-h">
                      <span>Prompt</span>
                      <CopyButton text={SETUP_PROMPT} id="prompt" copy={copy} copied={copied} dark />
                    </div>
                    <pre className="ai-prompt">{SETUP_PROMPT}</pre>
                  </div>
                  <div className="ai-quick-row">
                    <a className="ai-btn ai-btn-primary" href={cursorInstallLink(serverUrl || 'https://seznik-a4-api-d2d6s.ondigitalocean.app/mcp')}>
                      <Plug size={14} /> Add to Cursor
                    </a>
                    <a className="ai-btn" href={SETUP_DOC} target="_blank" rel="noreferrer">
                      <ScrollText size={14} /> Setup guide
                    </a>
                  </div>
                </section>
              </Rise>

              <Rise delay={0.06}>
                <section className="ai-card" aria-labelledby="ai-setup">
                  <h2 id="ai-setup">Set up an app</h2>
                  <div className="ai-tabs" role="tablist" aria-label="AI app">
                    {APPS.map((a) => (
                      <button key={a.id} type="button" role="tab" aria-selected={app === a.id} onClick={() => setApp(a.id)}>
                        {a.name}
                      </button>
                    ))}
                  </div>
                  {'note' in setup ? <p className="ai-lead">{setup.note}</p> : null}
                  <ol className="ai-steps">
                    {setup.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                  <div className="ai-snip">
                    <div className="ai-snip-h">
                      <span>{setup.file}</span>
                      <CopyButton text={setup.snippet} id={`snip-${app}`} copy={copy} copied={copied} dark />
                    </div>
                    <pre>{setup.snippet}</pre>
                  </div>
                  {setup.keySnippet ? (
                    <details className="ai-keyalt">
                      <summary>Can't sign in from this app? Use a key instead</summary>
                      <div className="ai-snip">
                        <div className="ai-snip-h">
                          <span>With a personal key</span>
                          <CopyButton text={setup.keySnippet} id={`key-${app}`} copy={copy} copied={copied} dark />
                        </div>
                        <pre>{setup.keySnippet}</pre>
                      </div>
                      {!newKey ? <p className="ai-caption">Replace {KEY_PLACEHOLDER} with a key you create below. A new key fills in here by itself.</p> : null}
                    </details>
                  ) : null}
                </section>
              </Rise>

              {!plan ? (
                <Rise delay={0.1}>
                  <KeyCard
                    newKey={newKey}
                    onCreated={(k) => {
                      setNewKey(k);
                      setApp((a) => (a === 'claude' || a === 'chatgpt' ? 'cursor' : a));
                      void listConnections().then((c) => setConnections(c.connections), () => undefined);
                    }}
                    onDone={() => setNewKey(null)}
                    copy={copy}
                    copied={copied}
                    onPlan={() => setPlan(true)}
                  />
                </Rise>
              ) : null}
            </div>
          </div>
          <p className="ai-foot">
            <ShieldCheck size={14} /> You tap Print on the device with the printer, unless you switched on printing by itself. Keys and sign-ins can only reach this account. <Link to="/account">Account</Link>
          </p>
          </>
          )}
        </>
      )}
    </div>
  );
}

function KeyCard({ newKey, onCreated, onDone, copy, copied, onPlan }: { newKey: McpNewKey | null; onCreated: (k: McpNewKey) => void; onDone: () => void; copy: (t: string, id: string) => void; copied: string | null; onPlan: () => void }) {
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<McpScope[]>(['documents.read', 'documents.write', 'print']);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (newKey) {
    return (
      <section className="ai-card ai-keyshow" aria-labelledby="ai-newkey">
        <h2 id="ai-newkey">
          <KeyRound size={17} /> Your new key · {newKey.name}
        </h2>
        <div className="ai-keybox">
          <code>{newKey.key}</code>
          <CopyButton text={newKey.key} id="key" copy={copy} copied={copied} />
        </div>
        <p className="ai-warn">
          <AlertTriangle size={15} /> Copy it now. Seznik shows this key only once. Anyone with it can use your account within the permissions below, so keep it out of shared files and screenshots.
        </p>
        <span className="ai-scopes">
          {MCP_SCOPES.filter((s) => newKey.scopes.includes(s)).map((s) => (
            <i key={s} data-s={s}>
              {SCOPE_TEXT[s].short}
            </i>
          ))}
        </span>
        <div className="ai-row">
          <button type="button" className="ai-btn ai-btn-primary" onClick={onDone}>
            <Check size={14} /> I've saved it
          </button>
        </div>
      </section>
    );
  }

  const submit = async () => {
    if (busy || !name.trim() || scopes.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const k = await createKey(name.trim(), scopes);
      setName('');
      onCreated(k);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'plan_required') onPlan();
      else setError(mcpErrorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="ai-card" aria-labelledby="ai-key">
      <h2 id="ai-key">
        <KeyRound size={17} /> Create a key
      </h2>
      <p className="ai-lead">Only for apps that cannot sign in through a browser (servers, scripts, headless setups). Most apps should use the prompt or sign in.</p>
      <form
        className="ai-form"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}>
        <label className="ai-field">
          <span>Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cursor on my laptop" maxLength={60} />
        </label>
        <fieldset className="ai-checks">
          <legend>It may</legend>
          {MCP_SCOPES.map((s) => (
            <label key={s} className="ai-check" data-on={scopes.includes(s)}>
              <input type="checkbox" checked={scopes.includes(s)} onChange={() => setScopes((l) => (l.includes(s) ? l.filter((x) => x !== s) : [...l, s]))} />
              <i aria-hidden="true">{scopes.includes(s) ? <Check size={12} strokeWidth={3} /> : null}</i>
              <span>
                <b>{SCOPE_TEXT[s].label}</b>
                <em>{SCOPE_TEXT[s].hint}</em>
              </span>
            </label>
          ))}
        </fieldset>
        {error ? (
          <p className="ai-error" role="alert">
            <X size={14} /> {error}
          </p>
        ) : null}
        <button type="submit" className="ai-btn ai-btn-primary" disabled={busy || !name.trim() || scopes.length === 0}>
          <Morph when={busy} on={LoaderCircle} off={KeyRound} size={14} /> Create key
        </button>
      </form>
    </section>
  );
}

function ActivityCard({ activity, onRefresh }: { activity: McpActivityItem[]; onRefresh: () => void }) {
  return (
    <section className="ai-card" aria-labelledby="ai-act">
      <h2 id="ai-act">
        <ScrollText size={17} /> What your AIs did
        <button type="button" className="ai-mini ai-refresh" onClick={onRefresh} aria-label="Refresh activity">
          <RefreshCw size={13} />
        </button>
      </h2>
      {activity.length === 0 ? (
        <p className="ai-caption">Nothing yet. Every tool an AI uses on your account shows up here.</p>
      ) : (
        <ul className="ai-act">
          {activity.map((a, i) => (
            <li key={`${a.at}-${a.connectionId}-${i}`}>
              <time>{fmtTime(a.at)}</time>
              <Mono name={a.connectionName} />
              <div>
                <span className="ai-act-who">
                  {a.connectionName} <code>{a.tool}</code>
                </span>
                <span className="ai-act-d">{a.summary}</span>
              </div>
              <em data-ok={a.ok}>{a.ok ? 'Done' : 'Failed'}</em>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
