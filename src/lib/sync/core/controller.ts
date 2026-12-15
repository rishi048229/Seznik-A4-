import { ApiClient } from './api';
import { type AuthStep, CognitoClient, normalizeEmail, normalizePhone, type RawTokens } from './cognito';
import { bytesToBase64Url, utf8Bytes } from './base64';
import { AuthError, NetworkError, OfflineModeError } from './errors';
import { CollectionAdapter, SyncEngine } from './engine';
import { createGate } from './gate';
import { buildAuthorizeUrl, createPkce, exchangeCode, parseCallback } from './pkce';
import type { BlobPort, Clock, CryptoPort, FetchLike, KeyValue, SecureStorage } from './ports';
import { AuthSession } from './session';
import type { AuthUser, ConflictInfo, Item, MeResponse, SyncMode, SyncSnapshot } from './types';

/** Build-time settings. None of it is secret (the app client is public and uses PKCE). */
export type CloudConfig = {
  apiUrl: string;
  region: string;
  clientId: string;
  /** Hosted UI domain (for Google), without https://. */
  domain?: string;
  /** a4app://auth/callback on the phone; the page URL on the web. */
  redirectUri?: string;
  /** Development only: sign in as this user against the local dev server (backend/dev-server.ts). */
  devUser?: string;
};

export type ControllerDeps = {
  kv: KeyValue;
  secure: SecureStorage;
  crypto: CryptoPort;
  blobPort: BlobPort;
  fetch: FetchLike;
  adapters: CollectionAdapter[];
  /** null when the build has no cloud settings: the app then stays offline only. */
  config: CloudConfig | null;
  now?: Clock;
  random?: () => number;
  sleep?: (ms: number) => Promise<void>;
  onConflicts?: (conflicts: ConflictInfo[]) => void;
};

export type ControllerSnapshot = {
  mode: SyncMode;
  /** The person has made the Offline/Cloud choice (so the welcome screen is not shown again). */
  chosen: boolean;
  configured: boolean;
  user: AuthUser | null;
  sync: SyncSnapshot;
};

export type AuthNext =
  | { next: 'done'; localCount: number }
  | { next: 'confirm'; destination?: string }
  | { next: 'code'; destination?: string };

const MODE_KEY = 'a4.sync.mode.v1';

type Flow =
  | { kind: 'confirm'; username: string; password?: string }
  | { kind: 'phone-otp'; username: string; session: string }
  | { kind: 'phone-signup'; username: string }
  | { kind: 'reset'; username: string };

/**
 * The single owner of "where does my data live". It creates the gated network clients, the
 * sign-in session and the sync engine, and exposes plain actions for the screens.
 */
export class SyncController {
  readonly session: AuthSession;
  readonly engine: SyncEngine;
  private readonly cognito: CognitoClient;
  private readonly api: ApiClient;
  private readonly gate: ReturnType<typeof createGate>;
  private mode: SyncMode = 'offline';
  private chosen = false;
  private flow: Flow | null = null;
  private snapshot: ControllerSnapshot;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly deps: ControllerDeps) {
    this.gate = createGate(() => this.mode, deps.fetch);
    this.cognito = new CognitoClient({
      region: deps.config?.region ?? 'unset',
      clientId: deps.config?.clientId ?? 'unset',
      fetch: this.gate.auth,
    });
    this.session = new AuthSession(deps.secure, this.cognito, deps.now);
    this.api = new ApiClient({
      baseUrl: deps.config?.apiUrl ?? 'https://unset.invalid',
      fetch: this.gate.api,
      getToken: (force) => this.session.accessToken(force),
      sleep: deps.sleep,
      random: deps.random,
      now: deps.now,
    });
    this.engine = new SyncEngine({
      kv: deps.kv,
      api: this.api,
      adapters: deps.adapters,
      blobPort: deps.blobPort,
      crypto: deps.crypto,
      getMode: () => this.mode,
      now: deps.now,
      random: deps.random,
      onConflicts: deps.onConflicts,
    });
    this.snapshot = this.compute();
    this.engine.subscribe(() => this.refresh());
    this.session.subscribe(() => this.refresh());
  }

  /** Network requests tried/sent so far (tests prove Offline mode sends none). */
  requestStats() {
    return this.gate.stats();
  }

  isConfigured(): boolean {
    return this.deps.config !== null;
  }

  // ---- state ----------------------------------------------------------------------------

  async load(): Promise<void> {
    try {
      const raw = await this.deps.kv.get(MODE_KEY);
      const parsed = raw ? (JSON.parse(raw) as { mode?: unknown; chosen?: unknown }) : null;
      this.chosen = parsed?.chosen === true;
      this.mode = parsed?.mode === 'cloud' ? 'cloud' : 'offline';
    } catch {
      this.mode = 'offline';
      this.chosen = false;
    }
    await this.session.load();
    // Cloud mode needs a configured build; without one the app is offline.
    if (this.mode === 'cloud' && !this.isConfigured()) this.mode = 'offline';
    await this.engine.init();
    this.refresh();
  }

  getSnapshot(): ControllerSnapshot {
    return this.snapshot;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private compute(): ControllerSnapshot {
    return {
      mode: this.mode,
      chosen: this.chosen,
      configured: this.isConfigured(),
      user: this.session.user(),
      sync: this.engine.getSnapshot(),
    };
  }

  private refresh() {
    const next = this.compute();
    const prev = this.snapshot;
    if (
      next.mode === prev.mode &&
      next.chosen === prev.chosen &&
      next.configured === prev.configured &&
      next.user === prev.user &&
      next.sync === prev.sync
    )
      return;
    this.snapshot = next;
    for (const listener of this.listeners) listener();
  }

  private async setMode(mode: SyncMode, chosen = this.chosen) {
    this.mode = mode;
    this.chosen = chosen;
    this.engine.refresh();
    this.refresh();
    try {
      await this.deps.kv.set(MODE_KEY, JSON.stringify({ mode: mode === 'cloud' ? 'cloud' : 'offline', chosen }));
    } catch {
      // The choice is kept for this session; it is saved next time.
    }
  }

  // ---- choosing -------------------------------------------------------------------------

  /** "Keep everything on this phone". Nothing leaves the device. */
  async chooseOffline(): Promise<void> {
    this.flow = null;
    await this.setMode('offline', true);
  }

  /** Leaving a sign-in screen without finishing: back to Offline. */
  async cancelAuth(): Promise<void> {
    this.flow = null;
    if (this.mode === 'connecting') await this.setMode('offline');
  }

  private async enterConnecting() {
    if (!this.deps.config) throw new AuthError('not_configured', 'Cloud sync is not set up yet.');
    if (this.mode === 'offline') await this.setMode('connecting');
  }

  // ---- sign in / up ---------------------------------------------------------------------

  private identify(input: string): string {
    const email = normalizeEmail(input);
    if (email) return email;
    const phone = normalizePhone(input);
    if (phone) return phone;
    throw new AuthError('other', 'Enter a valid email address or mobile number.');
  }

  async signIn(identifier: string, password: string): Promise<AuthNext> {
    await this.enterConnecting();
    const username = this.identify(identifier);
    try {
      return await this.finishStep(await this.cognito.passwordSignIn(username, password));
    } catch (error) {
      if (error instanceof AuthError && error.code === 'not_confirmed') {
        const sent = await this.cognito.resendCode(username).catch(() => ({ destination: undefined }));
        this.flow = { kind: 'confirm', username, password };
        return { next: 'confirm', destination: sent.destination };
      }
      throw error;
    }
  }

  async signUpEmail(email: string, password: string): Promise<AuthNext> {
    await this.enterConnecting();
    const username = normalizeEmail(email);
    if (!username) throw new AuthError('other', 'Enter a valid email address.');
    const out = await this.cognito.signUp({ username, password, email: username });
    if (out.confirmed) return this.finishStep(await this.cognito.passwordSignIn(username, password));
    this.flow = { kind: 'confirm', username, password };
    return { next: 'confirm', destination: out.destination };
  }

  /** The code from the confirmation email. */
  async confirmCode(code: string): Promise<AuthNext> {
    await this.enterConnecting();
    const flow = this.flow;
    if (!flow || flow.kind !== 'confirm') throw new AuthError('other', 'Start again from the sign-in screen.');
    await this.cognito.confirmSignUp({ username: flow.username, code });
    if (!flow.password) throw new AuthError('other', 'Confirmed. Please sign in.');
    return this.finishStep(await this.cognito.passwordSignIn(flow.username, flow.password));
  }

  async resendCode(): Promise<CodeDestination> {
    await this.enterConnecting();
    const flow = this.flow;
    if (!flow) throw new AuthError('other', 'Start again from the sign-in screen.');
    if (flow.kind === 'phone-otp') {
      const step = await this.cognito.startOtp(flow.username);
      if (step.type === 'challenge') this.flow = { kind: 'phone-otp', username: flow.username, session: step.challenge.session };
      return {};
    }
    if (flow.kind === 'reset') return this.cognito.forgotPassword(flow.username);
    return this.cognito.resendCode(flow.username);
  }

  /** Phone number: signs in with an SMS code, creating the account on first use. */
  async startPhone(input: string): Promise<AuthNext> {
    await this.enterConnecting();
    const username = normalizePhone(input);
    if (!username) throw new AuthError('other', 'Enter a valid mobile number.');
    try {
      const step = await this.cognito.startOtp(username);
      if (step.type !== 'challenge') return this.finishStep(step);
      this.flow = { kind: 'phone-otp', username, session: step.challenge.session };
      return { next: 'code', destination: maskPhone(username) };
    } catch (error) {
      if (error instanceof AuthError && error.code === 'user_not_found') {
        const out = await this.cognito.signUp({ username, phone: username });
        this.flow = { kind: 'phone-signup', username };
        return { next: 'code', destination: out.destination ?? maskPhone(username) };
      }
      throw error;
    }
  }

  async verifyPhoneCode(code: string): Promise<AuthNext> {
    await this.enterConnecting();
    const flow = this.flow;
    if (!flow || (flow.kind !== 'phone-otp' && flow.kind !== 'phone-signup')) throw new AuthError('other', 'Start again from the sign-in screen.');
    if (flow.kind === 'phone-otp') {
      return this.finishStep(await this.cognito.verifyOtp({ username: flow.username, session: flow.session, code }));
    }
    const confirmed = await this.cognito.confirmSignUp({ username: flow.username, code });
    const step = confirmed.session
      ? await this.cognito.signInWithSession(flow.username, confirmed.session)
      : await this.cognito.startOtp(flow.username);
    if (step.type === 'challenge') {
      this.flow = { kind: 'phone-otp', username: flow.username, session: step.challenge.session };
      return { next: 'code', destination: maskPhone(flow.username) };
    }
    return this.finishStep(step);
  }

  async forgotPassword(identifier: string): Promise<AuthNext> {
    await this.enterConnecting();
    const username = this.identify(identifier);
    const out = await this.cognito.forgotPassword(username);
    this.flow = { kind: 'reset', username };
    return { next: 'code', destination: out.destination };
  }

  async confirmReset(code: string, newPassword: string): Promise<AuthNext> {
    await this.enterConnecting();
    const flow = this.flow;
    if (!flow || flow.kind !== 'reset') throw new AuthError('other', 'Start again from the sign-in screen.');
    await this.cognito.confirmForgotPassword({ username: flow.username, code, newPassword });
    return this.finishStep(await this.cognito.passwordSignIn(flow.username, newPassword));
  }

  /**
   * Google through the hosted UI. `open` shows the page (a browser tab) and resolves with the final
   * redirect URL, or null when the person closes it.
   */
  async signInWithGoogle(open: (authorizeUrl: string, redirectUri: string) => Promise<string | null>): Promise<AuthNext> {
    await this.enterConnecting();
    const cfg = this.deps.config;
    if (!cfg || !cfg.domain || !cfg.redirectUri) throw new AuthError('not_configured', 'Google sign-in is not available in this build.');
    const host = { domain: cfg.domain, clientId: cfg.clientId, redirectUri: cfg.redirectUri };
    const pkce = await createPkce(this.deps.crypto);
    const result = await open(buildAuthorizeUrl(host, pkce), cfg.redirectUri);
    if (!result) throw new AuthError('cancelled', 'Sign-in was cancelled.');
    const reply = parseCallback(result);
    if (reply.error && !reply.code) throw new AuthError('other', 'Google sign-in did not finish. Please try again.');
    if (!reply.code || reply.state !== pkce.state) throw new AuthError('other', 'Google sign-in did not finish. Please try again.');
    let tokens: RawTokens;
    try {
      tokens = await exchangeCode(host, this.gate.auth, reply.code, pkce.verifier);
    } catch (error) {
      if (error instanceof AuthError) throw error;
      throw new NetworkError();
    }
    return this.finishStep({ type: 'tokens', tokens });
  }

  private async finishStep(step: AuthStep): Promise<AuthNext> {
    if (step.type !== 'tokens') throw new AuthError('unsupported', 'This account needs a sign-in step the app does not support yet.');
    await this.session.setTokens(step.tokens);
    this.flow = null;
    await this.setMode('cloud', true);
    const localCount = await this.engine.countLocal();
    return { next: 'done', localCount };
  }

  // ---- after signing in -----------------------------------------------------------------

  /** Offline -> Cloud: put what is already on this phone into the cloud as well. */
  async uploadLocalAndSync(): Promise<void> {
    await this.engine.enqueueAll();
    await this.engine.sync({ manual: true });
  }

  async syncNow(opts: { manual?: boolean } = { manual: true }): Promise<void> {
    await this.engine.sync(opts);
  }

  /** Signed in again after the session expired. */
  needsSignIn(): boolean {
    return this.mode === 'cloud' && !this.session.isSignedIn();
  }

  private requireCloud() {
    if (this.mode !== 'cloud') throw new OfflineModeError();
  }

  async me(): Promise<MeResponse> {
    this.requireCloud();
    return this.api.me();
  }

  /** Development only: `Authorization: Bearer dev-<name>` against the local dev server. */
  async signInDevelopment(): Promise<AuthNext> {
    const name = this.deps.config?.devUser;
    if (!name) throw new AuthError('not_configured', 'Developer sign-in is not enabled.');
    await this.enterConnecting();
    const enc = (o: unknown) => bytesToBase64Url(utf8Bytes(JSON.stringify(o)));
    const idToken = `${enc({ alg: 'none' })}.${enc({ sub: `dev-${name}`, email: `${name}@dev.local` })}.dev`;
    return this.finishStep({
      type: 'tokens',
      tokens: { accessToken: `dev-${name}`, idToken, refreshToken: 'dev', expiresInSec: 10 * 365 * 24 * 3600 },
    });
  }

  async exportAll(): Promise<Item[]> {
    this.requireCloud();
    return this.api.exportAll();
  }

  /** Cloud -> Offline. Local data stays. `deleteCloud` also erases the cloud copy and the account. */
  async signOut(options: { deleteCloud?: boolean } = {}): Promise<void> {
    if (options.deleteCloud) {
      this.requireCloud();
      await this.api.deleteAccount();
    }
    await this.session.signOut(!options.deleteCloud);
    await this.engine.reset();
    await this.setMode('offline', true);
  }

  /** Items that could not be synced, with a plain reason each. */
  failures() {
    return this.engine.failures();
  }

  /** Called by stores when a record is saved/deleted on this device. */
  localChanged(collection: Parameters<SyncEngine['markChanged']>[0], id: string) {
    this.engine.markChanged(collection, id);
  }

  localDeleted(collection: Parameters<SyncEngine['markDeleted']>[0], id: string) {
    this.engine.markDeleted(collection, id);
  }
}

type CodeDestination = { destination?: string; medium?: string };

function maskPhone(phone: string) {
  return phone.length > 6 ? `${phone.slice(0, 3)}••••${phone.slice(-3)}` : phone;
}
