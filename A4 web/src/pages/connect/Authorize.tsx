import { ArrowLeftRight, BadgeCheck, Check, Clock3, FilePlus2, FileSearch, Image as ImageIcon, LoaderCircle, Monitor, Printer, ShieldAlert, ShieldCheck, Sparkles, WifiOff, X, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';

import { ApiError } from '@/lib/sync/core/errors';
import { initialsOf, signInHref, useMcpAccount } from '~/lib/mcp/account';
import { approveOAuthRequest, denyOAuthRequest, getOAuthRequest, mcpErrorText } from '~/lib/mcp/api';
import { DEFAULT_SCOPES, MCP_SCOPES, SCOPE_TEXT, type McpScope, type OAuthRequest } from '~/lib/mcp/types';
import { syncController } from '~/lib/sync/manager';
import './authorize.css';

const SCOPE_ICON: Record<McpScope, LucideIcon> = { 'documents.read': FileSearch, 'documents.write': FilePlus2, print: Printer, photos: ImageIcon };

type Problem = { kind: 'gone' | 'plan' | 'network' | 'signin' | 'other'; text: string };

function problemOf(error: unknown): Problem {
  const text = mcpErrorText(error);
  if (error instanceof ApiError) {
    if (error.code === 'expired' || error.code === 'not_found') return { kind: 'gone', text };
    if (error.code === 'plan_required') return { kind: 'plan', text };
    if (error.code === 'unauthorized') return { kind: 'signin', text };
    return { kind: 'other', text };
  }
  if (error instanceof Error && error.name === 'AuthError') return { kind: 'signin', text };
  if (error instanceof Error && error.name === 'NetworkError') return { kind: 'network', text };
  return { kind: 'other', text };
}

/**
 * /connect/authorize?request=<id>: an AI app (Claude, ChatGPT, Cursor, …) asks to use this Seznik account through
 * the MCP server. The app opened this page in a browser window; Allow or Cancel sends the person back to it.
 * Not signed in: sign in first, then this exact page again.
 */
export function Authorize() {
  const [params] = useSearchParams();
  const requestId = params.get('request') ?? '';
  const account = useMcpAccount();
  const navigate = useNavigate();
  const [request, setRequest] = useState<OAuthRequest | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [chosen, setChosen] = useState<McpScope[]>(DEFAULT_SCOPES);
  const [busy, setBusy] = useState<'allow' | 'deny' | null>(null);
  const [actionProblem, setActionProblem] = useState<Problem | null>(null);
  const [nonce, setNonce] = useState(0);
  const [trusted, setTrusted] = useState(false);
  const ready = account.state === 'ready';

  useEffect(() => {
    if (!ready || !requestId) return;
    let alive = true;
    setProblem(null);
    setRequest(null);
    getOAuthRequest(requestId).then(
      (value) => {
        if (!alive) return;
        setRequest(value);
        setTrusted(false);
        const asked = value.scopes.length ? value.scopes : MCP_SCOPES;
        setChosen(DEFAULT_SCOPES.filter((s) => asked.includes(s)));
      },
      (error) => alive && setProblem(problemOf(error)),
    );
    return () => {
      alive = false;
    };
  }, [ready, requestId, nonce]);

  const offered = useMemo<McpScope[]>(() => (request?.scopes.length ? MCP_SCOPES.filter((s) => request.scopes.includes(s)) : MCP_SCOPES), [request]);

  if (account.state === 'signed-out') return <Navigate to={signInHref()} replace />;

  const decide = async (allow: boolean) => {
    if (busy || !request) return;
    setBusy(allow ? 'allow' : 'deny');
    setActionProblem(null);
    try {
      const redirect = allow ? await approveOAuthRequest(request.id, chosen, { confirmUnverified: unverified && trusted }) : await denyOAuthRequest(request.id);
      window.location.href = redirect;
      // Keep the button busy: the browser is on its way back to the AI app.
    } catch (error) {
      setBusy(null);
      const p = problemOf(error);
      if (p.kind === 'gone') setProblem(p);
      else setActionProblem(p);
    }
  };

  const switchAccount = async () => {
    if (account.state === 'ready' && !account.mock) await syncController().signOut();
    navigate(signInHref(), { replace: true });
  };

  // The name is whatever the app registered itself as; only the return address says who really gets access.
  const kind = request?.client.redirectKind ?? 'unverified';
  const unverified = kind === 'unverified';
  const returnHost = request?.client.redirectHost || 'an unknown address';
  const client = kind === 'verified' && request?.client.knownApp ? request.client.knownApp : (request?.client.name ?? 'An AI app');
  const toggle = (scope: McpScope) => setChosen((list) => (list.includes(scope) ? list.filter((s) => s !== scope) : [...list, scope]));

  return (
    <div className="cz-page">
      <main className="cz-card" aria-busy={!request && !problem}>
        <header className="cz-top">
          <span className="cz-logo" aria-hidden="true">
            S
          </span>
          <b>Seznik</b>
          <span>A4 Print</span>
        </header>

        {account.state === 'not-configured' ? (
          <Notice icon={WifiOff} title="Accounts are not set up on this site" text="This copy of the Seznik website has no cloud account server, so AI apps cannot connect here." />
        ) : !requestId ? (
          <Notice icon={X} title="Nothing to approve" text="This page opens from an AI app when you connect Seznik. Start again from the app's connector settings." />
        ) : problem ? (
          <ProblemView problem={problem} onRetry={() => setNonce((n) => n + 1)} />
        ) : !request || account.state !== 'ready' ? (
          <Loading />
        ) : (
          <>
            <div className="cz-pair" aria-hidden="true">
              <span className="cz-app">{client.slice(0, 2)}</span>
              <span className="cz-link">
                <ArrowLeftRight size={16} />
              </span>
              <span className="cz-sz">S</span>
            </div>

            <h1>
              {unverified ? (
                <>
                  An app calling itself <b>“{client}”</b> wants to access your Seznik account
                </>
              ) : (
                <>
                  <b>{client}</b> wants to access your Seznik account
                </>
              )}
            </h1>
            <p className="cz-sub">
              It can use Seznik tools for you in chats. Its print jobs go to the print inbox in the Seznik app on your phone: you tap Print, unless you
              turned on auto-print there, which prints them without asking.
            </p>

            <ReturnAddress kind={kind} host={returnHost} app={request.client.knownApp} name={client} />

            <div className="cz-acct">
              <span className="cz-ava">{initialsOf(account.user)}</span>
              <span className="cz-acct-t">
                <b>{account.user.name || account.user.email || account.user.phone || 'Your account'}</b>
                <em>{account.user.name ? account.user.email || account.user.phone : 'Signed in'}</em>
              </span>
              <button type="button" className="cz-btn cz-btn-ghost cz-switch" onClick={() => void switchAccount()} disabled={!!busy}>
                Switch
              </button>
            </div>

            <fieldset className="cz-perms" disabled={!!busy}>
              <legend>Allow {client} to</legend>
              {offered.map((scope) => {
                const Icon = SCOPE_ICON[scope];
                const on = chosen.includes(scope);
                return (
                  <label key={scope} className="cz-perm" data-on={on}>
                    <span className="cz-pi">
                      <Icon size={16} />
                    </span>
                    <span className="cz-pt">
                      <b>{SCOPE_TEXT[scope].label}</b>
                      <em>{SCOPE_TEXT[scope].hint}</em>
                    </span>
                    <input type="checkbox" checked={on} onChange={() => toggle(scope)} />
                    <i className="cz-box" aria-hidden="true">
                      {on ? <Check size={13} strokeWidth={3} /> : null}
                    </i>
                  </label>
                );
              })}
            </fieldset>

            {unverified ? (
              <label className="cz-trust">
                <input type="checkbox" checked={trusted} onChange={(e) => setTrusted(e.target.checked)} disabled={!!busy} />
                <span>
                  I started this from <b>{returnHost}</b> myself and I trust it with my Seznik documents.
                </span>
              </label>
            ) : null}

            {actionProblem ? <ActionProblem problem={actionProblem} /> : null}

            <p className="cz-note">
              <ShieldCheck size={14} />
              <span>
                {client} never sees your password or OTP. Remove access any time in <Link to="/account/ai">Seznik → Connected AIs</Link>.
              </span>
            </p>

            <div className="cz-actions">
              <button type="button" className="cz-btn" onClick={() => void decide(false)} disabled={!!busy}>
                {busy === 'deny' ? <LoaderCircle size={15} className="cz-spin" /> : null} Cancel
              </button>
              <button type="button" className="cz-btn cz-btn-primary" onClick={() => void decide(true)} disabled={!!busy || chosen.length === 0 || (unverified && !trusted)}>
                {busy === 'allow' ? (
                  <>
                    <LoaderCircle size={15} className="cz-spin" /> Connecting…
                  </>
                ) : (
                  <>
                    <Check size={15} /> Allow
                  </>
                )}
              </button>
            </div>
            {chosen.length === 0 ? <p className="cz-hint">Choose at least one thing {client} may do.</p> : null}
          </>
        )}

        <footer className="cz-foot">
          <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link> · <Link to="/support">Help</Link>
        </footer>
      </main>
    </div>
  );
}

/**
 * Where the browser goes after Allow (and who receives access). Shown big, because a phishing app can register any
 * name it likes, but it cannot fake this address.
 */
function ReturnAddress({ kind, host, app, name }: { kind: NonNullable<OAuthRequest['client']['redirectKind']>; host: string; app?: string; name: string }) {
  if (kind === 'verified') {
    return (
      <div className="cz-return" data-kind="verified">
        <BadgeCheck size={18} />
        <span>
          <b>Verified: {app ?? name}</b>
          <em>
            Allow sends you back to <code>{host}</code>
          </em>
        </span>
      </div>
    );
  }
  if (kind === 'local' || kind === 'app') {
    return (
      <div className="cz-return" data-kind="local">
        <Monitor size={18} />
        <span>
          <b>{kind === 'local' ? 'An app on this computer' : `${app ?? 'An app'} on this device`}</b>
          <em>
            Allow returns to <code>{host}</code>. Continue only if you just connected Seznik in {app ?? 'that app'} yourself.
          </em>
        </span>
      </div>
    );
  }
  return (
    <div className="cz-return" data-kind="unverified" role="alert">
      <ShieldAlert size={18} />
      <span>
        <b>Unverified app</b>
        <em>
          Allow sends you, and access to your account, to <code>{host}</code>. This is not a known AI app. Its name “{name}” is chosen by the
          app itself and proves nothing. If you did not start this from {host}, press Cancel.
        </em>
      </span>
    </div>
  );
}

function Loading() {
  return (
    <div className="cz-loading" role="status">
      <LoaderCircle size={22} className="cz-spin" />
      <span>Checking the request…</span>
    </div>
  );
}

function Notice({ icon: Icon, title, text, tone, children }: { icon: LucideIcon; title: string; text: string; tone?: 'warn' | 'bad'; children?: ReactNode }) {
  return (
    <div className="cz-notice" data-tone={tone}>
      <span className="cz-notice-i">
        <Icon size={22} />
      </span>
      <h1>{title}</h1>
      <p>{text}</p>
      {children}
    </div>
  );
}

function ProblemView({ problem, onRetry }: { problem: Problem; onRetry: () => void }) {
  switch (problem.kind) {
    case 'gone':
      return <Notice icon={Clock3} tone="warn" title="This link has expired" text={`${problem.text} You can close this window.`} />;
    case 'plan':
      return <PlanNotice />;
    case 'signin':
      return (
        <Notice icon={ShieldCheck} title="Sign in again" text={problem.text}>
          <a className="cz-btn cz-btn-primary" href={signInHref()}>
            Sign in
          </a>
        </Notice>
      );
    default:
      return (
        <Notice icon={WifiOff} tone="bad" title={problem.kind === 'network' ? 'No connection' : 'Something went wrong'} text={problem.text}>
          <button type="button" className="cz-btn cz-btn-primary" onClick={onRetry}>
            Try again
          </button>
        </Notice>
      );
  }
}

function PlanNotice() {
  return (
    <Notice icon={Sparkles} tone="warn" title="AI apps are a Plus feature" text="Your account is on the free plan. Upgrade to Seznik Plus in the phone app (Me → Plan), then connect again from your AI app.">
      <Link className="cz-btn" to="/account">
        See my account
      </Link>
    </Notice>
  );
}

function ActionProblem({ problem }: { problem: Problem }) {
  if (problem.kind === 'plan') {
    return (
      <div className="cz-alert" data-tone="warn" role="alert">
        <Sparkles size={16} />
        <span>
          <b>Connecting AI apps is part of Seznik Plus.</b> Upgrade in the phone app (Me → Plan), then press Allow again.
        </span>
      </div>
    );
  }
  return (
    <div className="cz-alert" data-tone="bad" role="alert">
      <X size={16} />
      <span>
        {problem.text}
        {problem.kind === 'signin' ? (
          <>
            {' '}
            <a href={signInHref()}>Sign in</a>
          </>
        ) : null}
      </span>
    </div>
  );
}
