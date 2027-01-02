import { isPaid, planAllows } from '../../plan';
import { ApiClient } from './api';
import { AuthClient } from './auth-client';
import { AuthError, ApiError, authErrorFrom, NetworkError, OfflineModeError } from './errors';
import { CollectionAdapter, SyncEngine } from './engine';
import { createGate } from './gate';
import { indianMobile, maskEmail, maskPhone, normalizeEmail, normalizePhone } from './identity';
import type { BlobPort, Clock, CryptoPort, FetchLike, KeyValue, LockRunner, SecureStorage, SocketFactory } from './ports';
import { AuthSession, DEV_REFRESH } from './session';
import { countPdfPages, MAX_PRINT_PDF_BYTES, type PrintJob, type PrintJobHint, type PrintJobStatus, uuidV4 } from './print-jobs';
import { bytesToHex } from './base64';
import { defaultScheduler, type Scheduler, StreamClient, streamUrl } from './stream';
import type { AccountActivity, BillingInfo, BillingOrder, BillingPeriod, AuthCapabilities, AuthSessionTokens, AuthUser, ConflictInfo, DeviceInfo, DevicePrinter, Item, MeResponse, OwnerProof, SyncMode, SyncSnapshot } from './types';

/** Build-time settings. None of it is secret. */
export type CloudConfig = {
  /** https://api.example.com (http only for a local development server). */
  apiUrl: string;
  /** Development only: sign in as this user against the local dev server (backend `npm run dev:server`). */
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
  /** 'android' | 'ios' | 'web': sent with every sign-in so the device list is readable. */
  platform: 'android' | 'ios' | 'web';
  deviceName?: () => string | undefined;
  appVersion?: string;
  /** WebSocket factory. Without one there is no realtime channel and the app just polls. */
  socket?: SocketFactory;
  /** Cross-tab lock for token refreshes (browser only). */
  lock?: LockRunner;
  schedule?: Scheduler;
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
  /** A saved sign-in exists. True without internet and with an expired access token; false only after a sign-out. */
  signedIn: boolean;
  /** Some of the work on this device was made with a different account and is not uploaded until claimed. */
  otherData: boolean;
  sync: SyncSnapshot;
  /** The realtime socket is open: changes elsewhere arrive within a second or two. */
  live: boolean;
  /** The person turned sync off on this device: nothing is sent or brought in until they turn it on again. */
  syncOff: boolean;
};

export type AuthNext =
  /** `otherAccount`: what is on this device was last used with a different account. */
  | { next: 'done'; localCount: number; otherAccount?: boolean }
  /** An email code is needed (sign-up, or an account that was never verified). */
  | { next: 'confirm'; destination?: string }
  /** An SMS code is needed. */
  | { next: 'code'; destination?: string };

const MODE_KEY = 'a4.sync.mode.v1';
/** "off": this device keeps its work to itself although the plan has sync. */
const CHOICE_KEY = 'a4.sync.choice.v1';
const CAPS_TTL_MS = 5 * 60_000;
/** Polling while the socket is down; a long safety poll while it is up. */
const POLL_DOWN_MS = 45_000;
const POLL_LIVE_MS = 5 * 60_000;
const REGISTER_EVERY_MS = 10 * 60_000;
/** A free account only asks now and then whether it has Plus. */
const PLAN_CHECK_MS = 60 * 60_000;

type Flow =
  | { kind: 'verify'; email: string; password?: string }
  | { kind: 'phone'; phone: string }
  /** Create account, step 2: the email is confirmed, the mobile number is not. */
  | { kind: 'signupPhone'; email: string; password: string; to?: string; problem?: string }
  | { kind: 'reset'; email: string };

/**
 * The single owner of "where does my data live". It creates the gated network clients, the sign-in session,
 * the sync engine and the realtime channel, and exposes plain actions for the screens.
 */
export class SyncController {
  readonly session: AuthSession;
  readonly engine: SyncEngine;
  private readonly auth: AuthClient;
  private readonly api: ApiClient;
  private readonly gate: ReturnType<typeof createGate>;
  private mode: SyncMode = 'offline';
  private chosen = false;
  private flow: Flow | null = null;
  private snapshot: ControllerSnapshot;
  private readonly listeners = new Set<() => void>();
  private readonly deviceListeners = new Set<() => void>();
  private printerNow: { printer: DevicePrinter | null; auto: boolean } | null = null;
  private printerSent = '';
  private readonly printListeners = new Set<(hint: PrintJobHint) => void>();
  private caps: { at: number; value: AuthCapabilities } | null = null;
  private live = false;
  private syncOff = false;
  private stream: StreamClient | null = null;
  private realtimeOn = false;
  private cancelPoll: (() => void) | null = null;
  private lastRegisterAt = 0;
  private lastPlanCheckAt = 0;
  private lastPollAt = 0;
  private lastRegisterSeq = -1;
  private readonly schedule: Scheduler;
  private readonly now: Clock;

  constructor(private readonly deps: ControllerDeps) {
    this.schedule = deps.schedule ?? defaultScheduler;
    this.now = deps.now ?? Date.now;
    this.gate = createGate(() => this.mode, deps.fetch);
    const base = deps.config?.apiUrl ?? 'https://unset.invalid';
    this.auth = new AuthClient({
      baseUrl: base,
      fetch: this.gate.auth,
      deviceId: () => this.engine.deviceId(),
      platform: deps.platform,
      deviceName: deps.deviceName,
    });
    this.session = new AuthSession(deps.secure, this.auth, deps.now, deps.lock);
    this.api = new ApiClient({
      baseUrl: base,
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

  /** Set while load() runs, so a sign-in step started meanwhile waits for the saved mode instead of racing it. */
  private loading: Promise<void> | null = null;

  load(): Promise<void> {
    this.loading = this.loadState();
    return this.loading;
  }

  private async loadState(): Promise<void> {
    try {
      const raw = await this.deps.kv.get(MODE_KEY);
      const parsed = raw ? (JSON.parse(raw) as { mode?: unknown; chosen?: unknown }) : null;
      this.chosen = parsed?.chosen === true;
      this.mode = parsed?.mode === 'cloud' ? 'cloud' : 'offline';
    } catch {
      this.mode = 'offline';
      this.chosen = false;
    }
    try {
      this.syncOff = (await this.deps.kv.get(CHOICE_KEY)) === 'off';
    } catch {
      this.syncOff = false;
    }
    try {
      await this.session.load();
    } catch {
      // A broken saved session must not stop the local engine from starting.
    }
    // Cloud mode needs a configured build; without one the app is offline.
    if (this.mode === 'cloud' && !this.isConfigured()) this.mode = 'offline';
    // A saved sign-in is a signed-in person, even if saving the mode failed last time.
    else if (this.session.isSignedIn() && this.isConfigured()) this.mode = 'cloud';
    await this.engine.init();
    const user = this.session.user();
    if (user) await this.engine.useAccount(user.sub).catch(() => undefined);
    // The free plan works on this device only: never start by asking the cloud and being refused.
    if (user && !isPaid(user.plan)) this.engine.markPlanRequired();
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
      signedIn: this.session.isSignedIn(),
      otherData: this.engine.hasOtherData(),
      sync: this.engine.getSnapshot(),
      live: this.live && this.mode === 'cloud',
      syncOff: this.syncOff,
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
      next.signedIn === prev.signedIn &&
      next.otherData === prev.otherData &&
      next.sync === prev.sync &&
      next.live === prev.live &&
      next.syncOff === prev.syncOff
    )
      return;
    this.snapshot = next;
    for (const listener of this.listeners) listener();
  }

  private async setMode(mode: SyncMode, chosen = this.chosen) {
    this.mode = mode;
    this.chosen = chosen;
    if (mode !== 'cloud') this.stopRealtime();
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
    // A sign-in screen opened directly (or a page refresh) can ask before load() has read the saved mode; load()
    // would then reset 'connecting' back to 'offline' and the gate would refuse the request.
    if (this.loading) await this.loading.catch(() => undefined);
    if (this.mode === 'offline') await this.setMode('connecting');
  }

  /**
   * Which sign-in methods this server has set up. Asks the server (this is the first request of a sign-in, so
   * it moves the app to 'connecting'; leaving the screen cancels that). Never throws: when the server cannot be
   * reached only email sign-in is offered.
   */
  async capabilities(): Promise<AuthCapabilities> {
    if (this.caps && this.now() - this.caps.at < CAPS_TTL_MS) return this.caps.value;
    await this.enterConnecting();
    try {
      const value = await this.auth.capabilities();
      this.caps = { at: this.now(), value };
      return value;
    } catch {
      return { email: true, google: false, phone: false };
    }
  }

  // ---- sign in / up ---------------------------------------------------------------------

  async signIn(identifier: string, password: string): Promise<AuthNext> {
    await this.enterConnecting();
    const email = normalizeEmail(identifier);
    const phone = email ? null : normalizePhone(identifier);
    if (!email && !phone) throw new AuthError('other', 'Enter a valid email address or mobile number.');
    try {
      return await this.finish(await this.auth.login((email ?? phone) as string, password));
    } catch (error) {
      if (error instanceof AuthError && error.code === 'not_confirmed' && email) {
        // The password was right but the email was never confirmed: send a code and carry on to the code screen.
        await this.auth.resendVerification(email).catch(() => undefined);
        this.flow = { kind: 'verify', email, password };
        return { next: 'confirm', destination: maskEmail(email) };
      }
      // Left Create account before the SMS code: carry on there.
      if (error instanceof AuthError && error.code === 'phone_not_confirmed' && email) return this.askSignupPhone(email, password);
      throw error;
    }
  }

  /** Email, password and mobile number. Both get a code: the email first, then the number. */
  async signUpEmail(email: string, password: string, mobile?: string): Promise<AuthNext> {
    await this.enterConnecting();
    const address = normalizeEmail(email);
    if (!address) throw new AuthError('other', 'Enter a valid email address.');
    const phone = mobile === undefined ? undefined : indianMobile(mobile);
    if (phone === null) throw new AuthError('other', 'Enter a valid Indian mobile number.');
    await this.auth.signup({ email: address, password, ...(phone ? { phone } : {}) });
    this.flow = { kind: 'verify', email: address, password };
    return { next: 'confirm', destination: maskEmail(address) };
  }

  /** Whether the code screen must ask for the password (the app was closed between sign-up and the code). */
  verifyNeedsPassword(): boolean {
    return !this.flow || this.flow.kind !== 'verify' || !this.flow.password;
  }

  /** The email a pending code was sent to. */
  pendingEmail(): string | null {
    return this.flow && (this.flow.kind === 'verify' || this.flow.kind === 'reset') ? this.flow.email : null;
  }

  /** Start the code screen for an email that already has a code (no sign-up in this session). */
  async beginVerify(email: string): Promise<void> {
    await this.enterConnecting();
    const address = normalizeEmail(email);
    if (!address) throw new AuthError('other', 'Enter a valid email address.');
    this.flow = { kind: 'verify', email: address };
  }

  /** The 6-digit code from the confirmation email. `password` is only needed when the flow lost it. */
  async confirmCode(code: string, password?: string): Promise<AuthNext> {
    await this.enterConnecting();
    const flow = this.flow;
    if (!flow || flow.kind !== 'verify') throw new AuthError('other', 'Start again from the sign-in screen.');
    const pw = flow.password ?? password;
    if (!pw) throw new AuthError('other', 'Type your password to finish.');
    const out = await this.auth.verifyEmail({ email: flow.email, code: code.trim(), password: pw });
    return out === 'phone_required' ? this.askSignupPhone(flow.email, pw) : this.finish(out);
  }

  /**
   * Sends the SMS of Create account and moves on to its code screen. The email code is used up by now, so a refusal
   * (too many messages, no internet) is shown on that screen, where the code can be asked for again.
   */
  private async askSignupPhone(email: string, password: string): Promise<AuthNext> {
    const flow: Flow = { kind: 'signupPhone', email, password };
    this.flow = flow;
    try {
      flow.to = await this.sendSignupPhone(flow);
    } catch (error) {
      flow.problem = error instanceof AuthError ? error.message : 'The SMS could not be sent. Check your internet and ask for the code again.';
    }
    return { next: 'code', destination: flow.to };
  }

  private async sendSignupPhone(flow: { email: string; password: string }, phone?: string): Promise<string | undefined> {
    try {
      return await this.auth.signupPhoneStart({ email: flow.email, password: flow.password, ...(phone ? { phone } : {}) });
    } catch (error) {
      if (error instanceof AuthError && error.code === 'sms_not_configured') throw new AuthError('other', 'SMS codes are paused for a while. Your account is saved: sign in again later to finish.');
      throw error;
    }
  }

  /** Set while the code screen belongs to Create account: where the SMS went, and why it did not go out. */
  signupPhone(): { to?: string; problem?: string } | null {
    return this.flow?.kind === 'signupPhone' ? { to: this.flow.to, problem: this.flow.problem } : null;
  }

  /** Create account: another mobile number (a typing mistake, or the number already has an account). */
  async changeSignupPhone(input: string): Promise<{ destination?: string }> {
    await this.enterConnecting();
    const flow = this.flow;
    if (!flow || flow.kind !== 'signupPhone') throw new AuthError('other', 'Start again from the sign-in screen.');
    const phone = indianMobile(input);
    if (!phone) throw new AuthError('other', 'Enter a valid Indian mobile number.');
    flow.to = await this.sendSignupPhone(flow, phone);
    flow.problem = undefined;
    return { destination: flow.to };
  }

  async resendCode(): Promise<{ destination?: string }> {
    await this.enterConnecting();
    const flow = this.flow;
    if (!flow) throw new AuthError('other', 'Start again from the sign-in screen.');
    if (flow.kind === 'phone') {
      await this.auth.phoneStart(flow.phone);
      return { destination: maskPhone(flow.phone) };
    }
    if (flow.kind === 'signupPhone') {
      flow.to = await this.sendSignupPhone(flow);
      flow.problem = undefined;
      return { destination: flow.to };
    }
    if (flow.kind === 'reset') await this.auth.forgotPassword(flow.email);
    else await this.auth.resendVerification(flow.email);
    return { destination: maskEmail(flow.email) };
  }

  /** Phone number: signs in with an SMS code, creating the account on first use. */
  async startPhone(input: string): Promise<AuthNext> {
    await this.enterConnecting();
    const phone = normalizePhone(input);
    if (!phone) throw new AuthError('other', 'Enter a valid mobile number.');
    await this.auth.phoneStart(phone);
    this.flow = { kind: 'phone', phone };
    return { next: 'code', destination: maskPhone(phone) };
  }

  async verifyPhoneCode(code: string): Promise<AuthNext> {
    await this.enterConnecting();
    const flow = this.flow;
    if (flow?.kind === 'signupPhone') return this.finish(await this.auth.signupPhoneVerify({ email: flow.email, password: flow.password, code: code.trim() }));
    if (!flow || flow.kind !== 'phone') throw new AuthError('other', 'Start again from the sign-in screen.');
    return this.finish(await this.auth.phoneVerify(flow.phone, code.trim()));
  }

  async forgotPassword(email: string): Promise<AuthNext> {
    await this.enterConnecting();
    const address = normalizeEmail(email);
    if (!address) throw new AuthError('other', 'Enter the email address of your account.');
    await this.auth.forgotPassword(address);
    this.flow = { kind: 'reset', email: address };
    return { next: 'code', destination: maskEmail(address) };
  }

  /** Sets the new password with the emailed code, then signs in with it. */
  async confirmReset(code: string, newPassword: string): Promise<AuthNext> {
    await this.enterConnecting();
    const flow = this.flow;
    if (!flow || flow.kind !== 'reset') throw new AuthError('other', 'Start again from the sign-in screen.');
    await this.auth.resetPassword({ email: flow.email, code: code.trim(), newPassword });
    return this.finish(await this.auth.login(flow.email, newPassword));
  }

  /**
   * Google. `getIdToken` shows Google's sign-in (a browser tab on the phone, Google Identity Services on the
   * web) and resolves with the ID token, or null when the person closes it.
   */
  async signInWithGoogle(getIdToken: () => Promise<string | null>): Promise<AuthNext> {
    await this.enterConnecting();
    const idToken = await getIdToken();
    if (!idToken) throw new AuthError('cancelled', 'Sign-in was cancelled.');
    return this.finish(await this.auth.google(idToken));
  }

  private async finish(tokens: AuthSessionTokens): Promise<AuthNext> {
    // The saved sync position belongs to one account. Signing in as someone else (the old sign-in expired, so there
    // was no sign-out) must start from the beginning, or this device would miss everything older in the new account.
    await this.engine.useAccount(tokens.user.sub);
    await this.session.setTokens(tokens);
    const otherAccount = this.engine.hasOtherData();
    this.flow = null;
    // The free plan has no cloud sync: show the plan card right away (no refused request first) and offer no upload.
    if (!isPaid(tokens.user.plan)) this.engine.markPlanRequired();
    await this.setMode('cloud', true);
    this.lastPlanCheckAt = this.now();
    const localCount = !isPaid(tokens.user.plan) ? 0 : await this.engine.countLocal();
    return otherAccount ? { next: 'done', localCount, otherAccount } : { next: 'done', localCount };
  }

  /** Development only: `Authorization: Bearer dev-<name>` against the local dev server. */
  async signInDevelopment(): Promise<AuthNext> {
    const name = this.deps.config?.devUser;
    if (!name) throw new AuthError('not_configured', 'Developer sign-in is not enabled.');
    await this.enterConnecting();
    return this.finish({
      accessToken: `dev-${name}`,
      refreshToken: DEV_REFRESH,
      expiresInSec: 10 * 365 * 24 * 3600,
      user: { sub: `dev-${name}`, email: `${name}@dev.local`, plan: 'plus' },
    });
  }

  // ---- after signing in -----------------------------------------------------------------

  /** Put what is already on this device into the account as well (another account's leftovers included). */
  async uploadLocalAndSync(): Promise<void> {
    this.engine.claimAll();
    this.refresh();
    await this.engine.enqueueAll();
    if (!this.syncOff) await this.engine.sync({ manual: true });
  }

  /** Sync on this device, on or off. Work made while it is off waits here and is sent when it is turned on. */
  async setSyncOn(on: boolean, now = on): Promise<void> {
    this.syncOff = !on;
    this.refresh();
    try {
      await this.deps.kv.set(CHOICE_KEY, on ? 'on' : 'off');
    } catch {
      // Kept until the app is closed.
    }
    if (now) await this.syncNow({ manual: true });
  }

  async syncNow(opts: { manual?: boolean } = { manual: true }): Promise<void> {
    // The free plan neither sends nor reads anything. All it does is notice, now and then, that Plus has started.
    if (this.mode === 'cloud' && this.onFreePlan()) {
      if (!opts.manual && this.now() - this.lastPlanCheckAt < PLAN_CHECK_MS) return;
      this.lastPlanCheckAt = this.now();
      await this.me().catch(() => undefined);
      return;
    }
    if (this.syncOff) return;
    await this.engine.sync(opts);
    void this.reportProgress();
  }

  /** Signed in again after the session expired. */
  needsSignIn(): boolean {
    return this.mode === 'cloud' && !this.session.isSignedIn();
  }

  /** The server refused this sign-in: forget it here so the sign-in screen shows. Unsent work stays queued. */
  async signInAgain(): Promise<void> {
    this.stopRealtime();
    await this.session.clear();
  }

  /** Signed in without a paid plan (a plan that ended counts as Free). */
  private onFreePlan(): boolean {
    const user = this.session.user();
    return !!user && !isPaid(user.plan);
  }

  private requireCloud() {
    if (this.mode !== 'cloud') throw new OfflineModeError();
  }

  /** The account as the server sees it. Also keeps the saved plan current, and unblocks syncing after an upgrade. */
  async me(): Promise<MeResponse> {
    this.requireCloud();
    const me = await this.api.me();
    const user = this.session.user();
    if (user && user.plan !== me.plan) {
      await this.session.setUser({ ...user, plan: me.plan });
      if (isPaid(me.plan)) {
        this.engine.clearPlanBlock();
        void this.syncNow({ manual: true }).catch(() => undefined);
      }
    } else if (isPaid(me.plan) && me.planStatus === 'active' && this.engine.planBlock() !== 'none') {
      this.engine.clearPlanBlock();
    }
    // Free, or Plus has ended: this device goes on by itself. Its work stays and is sent if Plus comes back.
    if (!isPaid(me.plan)) {
      this.engine.markPlanRequired();
      this.stream?.stop();
      this.stream = null;
      this.setLive(false);
    }
    return me;
  }

  /** Cloud files (lib/cloud-files.ts): uploads once per content and returns the key to keep in the record. */
  async uploadFile(bytes: Uint8Array, contentType: string): Promise<string> {
    this.requireCloud();
    const sha256 = bytesToHex(await this.deps.crypto.sha256(bytes));
    const res = await this.api.uploadUrl({ sha256, size: bytes.length, contentType });
    if (!res.exists) {
      if (!res.url) throw new Error('No upload address');
      await this.api.putBlob(res.url, res.headers ?? {}, bytes);
    }
    return res.key;
  }

  async downloadFile(key: string): Promise<Uint8Array> {
    this.requireCloud();
    return this.api.getBlob(await this.api.printPdfUrl(key));
  }

  async exportAll(): Promise<Item[]> {
    this.requireCloud();
    return this.api.exportAll();
  }

  /** Cloud -> Offline. Local data stays. `deleteCloud` also erases the cloud copy and the account. */
  async signOut(options: { deleteCloud?: OwnerProof } = {}): Promise<void> {
    if (options.deleteCloud) {
      this.requireCloud();
      try {
        await this.api.deleteAccount(options.deleteCloud);
      } catch (error) {
        throw mapAuthError(error);
      }
    }
    this.stopRealtime();
    await this.session.signOut();
    await this.engine.reset();
    await this.setMode('offline', true);
  }

  /** Documents and designs on this device that are not in the account. Ask before removing local data. */
  countUnsent(): Promise<number> {
    return this.engine.countUnsent();
  }

  /** Call after the signed-out account's data was removed from this device. */
  forgetLastAccount(): Promise<void> {
    return this.engine.forgetLastAccount();
  }

  /** Signs out every device at once, then this one. */
  async signOutEverywhere(): Promise<void> {
    this.requireCloud();
    try {
      await this.api.logoutAll();
    } catch (error) {
      // Not being able to reach the server must not keep someone signed in here; but say so.
      if (!(error instanceof NetworkError)) throw mapAuthError(error);
    }
    this.stopRealtime();
    await this.session.clear();
    await this.engine.reset();
    await this.setMode('offline', true);
  }

  /** Sends a code to the account's own email or phone, for deleting the account or setting a first password. */
  async sendConfirmCode(): Promise<{ channel: 'email' | 'sms'; to: string }> {
    this.requireCloud();
    try {
      return await this.api.sendConfirmCode();
    } catch (error) {
      throw mapAuthError(error);
    }
  }

  /** `code` instead of the current password when the account has none yet. */
  async changePassword(currentPassword: string | undefined, newPassword: string, code?: string): Promise<void> {
    this.requireCloud();
    try {
      const tokens = await this.api.changePassword({
        ...(currentPassword ? { currentPassword } : {}),
        ...(code ? { code } : {}),
        newPassword,
        deviceId: this.engine.deviceId(),
        platform: this.deps.platform,
      });
      await this.session.setTokens(tokens);
    } catch (error) {
      throw mapAuthError(error);
    }
  }

  async devices(): Promise<DeviceInfo[]> {
    this.requireCloud();
    try {
      return await this.api.devices();
    } catch (error) {
      throw mapAuthError(error);
    }
  }

  async revokeDevice(deviceId: string): Promise<void> {
    this.requireCloud();
    try {
      await this.api.revokeDevice(deviceId);
    } catch (error) {
      throw mapAuthError(error);
    }
  }

  /** This install's id, as shown in the device list. */
  deviceId(): string {
    return this.engine.deviceId();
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

  // ---- realtime -------------------------------------------------------------------------

  /** Whether the realtime channel is open right now. */
  isLive(): boolean {
    return this.live && this.mode === 'cloud';
  }

  /**
   * Cloud on and the app visible: open the socket (pull on every nudge) and keep a polling timer as the
   * fallback. Safe to call repeatedly. Does nothing in Offline mode.
   */
  startRealtime(): void {
    if (this.mode !== 'cloud' || !this.session.isSignedIn() || !this.deps.config) return;
    if (this.realtimeOn) return;
    this.realtimeOn = true;
    this.lastPollAt = this.now();
    if (this.deps.socket && this.engine.planBlock() !== 'required') this.openStream();
    this.armPoll();
  }

  /** The app went to the background or the tab is hidden: close the socket and stop polling. */
  stopRealtime(): void {
    this.realtimeOn = false;
    this.cancelPoll?.();
    this.cancelPoll = null;
    this.stream?.stop();
    this.stream = null;
    this.setLive(false);
  }

  private openStream() {
    const config = this.deps.config;
    const socket = this.deps.socket;
    if (!config || !socket) return;
    this.stream?.stop();
    this.stream = new StreamClient({
      getTicket: () => this.api.streamTicket(this.engine.deviceId()),
      url: streamUrl(config.apiUrl),
      // The socket is part of "the cloud": it may only open in Cloud mode.
      socket: (url) => {
        if (this.mode !== 'cloud') throw new OfflineModeError();
        return socket(url);
      },
      deviceId: () => this.engine.deviceId(),
      onChanged: () => {
        void this.syncNow({ manual: false }).catch(() => undefined);
      },
      onLive: (live) => this.setLive(live),
      onPrintJob: (hint) => this.emitPrintHint(hint as PrintJobHint),
      onDevices: () => this.emitDevices(),
      schedule: this.schedule,
      random: this.deps.random,
    });
    this.stream.start();
  }

  private setLive(live: boolean) {
    if (this.live === live) return;
    this.live = live;
    // Jobs may have arrived while the socket was down.
    if (live) {
      this.emitPrintHint({});
      this.emitDevices();
      void this.sendPrinter(true);
    }
    // The polling interval depends on whether the socket is up.
    if (this.realtimeOn) this.armPoll();
    this.refresh();
  }

  private armPoll() {
    this.cancelPoll?.();
    this.cancelPoll = null;
    if (!this.realtimeOn) return;
    // A flapping socket must not keep postponing the poll: count the time since the last one.
    const interval = this.live ? POLL_LIVE_MS : POLL_DOWN_MS;
    const wait = Math.max(1_000, interval - (this.now() - this.lastPollAt));
    this.cancelPoll = this.schedule(wait, () => {
      this.cancelPoll = null;
      this.lastPollAt = this.now();
      if (!this.realtimeOn || this.mode !== 'cloud') return;
      void this.syncNow({ manual: false }).catch(() => undefined);
      this.emitPrintHint({});
      // A socket that gave up (e.g. after a sign-in problem) is tried again at every poll.
      if (this.deps.socket && this.engine.planBlock() !== 'required') {
        // No socket yet: the account was on the free plan when realtime started and has been upgraded since.
        if (!this.stream) this.openStream();
        else if (!this.stream.isRunning()) this.stream.start();
      }
      this.armPoll();
    });
  }

  // ---- print from anywhere ----------------------------------------------------------------

  /** Cloud on, signed in, and the plan includes the cloud: print jobs can be sent and received. */
  canPrintRemotely(): boolean {
    return this.mode === 'cloud' && Boolean(this.deps.config) && this.session.isSignedIn() && planAllows(this.session.user()?.plan, 'print_anywhere') && this.engine.planBlock() === 'none';
  }

  /** Called on a print-job socket message (with the job id), when the socket comes up and at each poll. */
  onPrintJob(listener: (hint: PrintJobHint) => void): () => void {
    this.printListeners.add(listener);
    return () => {
      this.printListeners.delete(listener);
    };
  }

  /** Called when another device came online, went away or changed its printer. */
  onDevices(listener: () => void): () => void {
    this.deviceListeners.add(listener);
    return () => {
      this.deviceListeners.delete(listener);
    };
  }

  /** Also called by a browser tab that hears it from the tab holding the socket. */
  emitDevices() {
    for (const listener of [...this.deviceListeners]) listener();
  }

  /** The printer this device has connected now: the account's other devices see it and can send pages to it. */
  reportPrinter(printer: DevicePrinter | null, auto: boolean): Promise<void> {
    this.printerNow = { printer, auto };
    return this.sendPrinter(false);
  }

  private async sendPrinter(again: boolean): Promise<void> {
    const now = this.printerNow;
    if (!now || !this.canPrintRemotely()) return;
    const key = JSON.stringify([this.session.user()?.sub, now]);
    if (key === this.printerSent && !again) return;
    this.printerSent = key;
    try {
      await this.api.reportPrinter({ deviceId: this.engine.deviceId(), printer: now.printer && { name: now.printer.name.trim().slice(0, 60) || 'Printer', state: now.printer.state }, auto: now.auto });
    } catch {
      this.printerSent = ''; // Offline, or a server without far print: told again when the connection is back.
    }
  }

  async billing(): Promise<BillingInfo> {
    this.requireCloud();
    return this.api.billing();
  }

  async billingOrder(period: BillingPeriod): Promise<BillingOrder> {
    this.requireCloud();
    return this.api.billingOrder(period);
  }

  async billingConfirm(body: { subscriptionId: string; paymentId: string; signature: string }): Promise<{ status: 'active' | 'pending' }> {
    this.requireCloud();
    return this.api.billingConfirm(body);
  }

  async billingCancel(): Promise<{ until: number | null }> {
    this.requireCloud();
    return this.api.billingCancel();
  }

  async accountActivity(): Promise<AccountActivity[]> {
    this.requireCloud();
    return this.api.activity();
  }

  /** Every other phone and browser is signed out now; this one stays signed in. */
  async signOutOthers(): Promise<void> {
    this.requireCloud();
    const name = this.deps.deviceName?.()?.trim().slice(0, 60);
    try {
      await this.session.setTokens(await this.api.signOutOthers({ deviceId: this.engine.deviceId(), platform: this.deps.platform, ...(name ? { deviceName: name } : {}) }));
    } catch (error) {
      throw mapAuthError(error);
    }
  }

  emitPrintHint(hint: PrintJobHint) {
    for (const listener of [...this.printListeners]) {
      try {
        listener(hint);
      } catch {
        // A screen's listener must not break the socket.
      }
    }
  }

  /**
   * Sends a rendered PDF to this account's phones: uploads it (content addressed, so a resend uploads nothing)
   * and creates the job. Throws ApiError (plan_required, quota, too_large, ...) or NetworkError.
   */
  async sendPrintJob(input: { pdf: Uint8Array; title: string; pageCount?: number; copies?: number; targetDevice?: string }): Promise<PrintJob> {
    if (this.mode !== 'cloud') throw new OfflineModeError();
    if (input.pdf.length > MAX_PRINT_PDF_BYTES) throw new ApiError(413, 'too_large', 'This document is too large to send (16 MB at most)');
    const sha256 = bytesToHex(await this.deps.crypto.sha256(input.pdf));
    const up = await this.api.uploadUrl({ sha256, size: input.pdf.length, contentType: 'application/pdf' });
    if (!up.exists && up.url) {
      await this.api.putBlob(up.url, up.headers ?? { 'Content-Type': 'application/pdf' }, input.pdf);
      await this.api.confirmBlob(up.key);
    }
    const name = this.deps.deviceName?.()?.trim().slice(0, 60);
    return this.api.createPrintJob({
      id: uuidV4(this.deps.crypto),
      deviceId: this.engine.deviceId(),
      ...(name ? { deviceName: name } : {}),
      ...(input.targetDevice ? { targetDevice: input.targetDevice } : {}),
      title: input.title.trim().slice(0, 120) || 'Document',
      pageCount: input.pageCount ?? countPdfPages(input.pdf),
      ...(input.copies ? { copies: input.copies } : {}),
      pdf: up.key,
    });
  }

  /** Jobs waiting for this phone (open, from other devices, not taken by another phone). */
  incomingPrintJobs(): Promise<PrintJob[]> {
    if (this.onFreePlan()) return Promise.resolve([]);
    return this.api.listPrintJobs({ status: 'open', forDevice: this.engine.deviceId() });
  }

  /** The last day's jobs, every status (the sender's view). */
  recentPrintJobs(): Promise<PrintJob[]> {
    if (this.onFreePlan()) return Promise.resolve([]);
    return this.api.listPrintJobs({ status: 'recent' });
  }

  printJob(id: string): Promise<PrintJob> {
    return this.api.getPrintJob(id);
  }

  setPrintJobStatus(id: string, status: PrintJobStatus, error?: string): Promise<PrintJob> {
    return this.api.updatePrintJob(id, { deviceId: this.engine.deviceId(), status, ...(error ? { error: error.slice(0, 200) } : {}) });
  }

  /** The job's PDF bytes. A job that points at a synced item (`source`, no PDF) is rendered by the phone instead. */
  async printJobPdf(job: Pick<PrintJob, 'pdf'>): Promise<Uint8Array> {
    if (!job.pdf) throw new ApiError(400, 'bad_request', 'This print job has no PDF to download');
    const url = await this.api.printPdfUrl(job.pdf);
    return this.api.getBlob(url);
  }

  /** Tells the server how far this install has read. Rare, quiet and never fatal. */
  private async reportProgress() {
    if (this.mode !== 'cloud' || !this.deps.config) return;
    const seq = this.engine.lastSeq();
    if (seq === this.lastRegisterSeq && this.now() - this.lastRegisterAt < REGISTER_EVERY_MS) return;
    if (this.engine.getSnapshot().status === 'plan-required') return;
    this.lastRegisterSeq = seq;
    this.lastRegisterAt = this.now();
    try {
      await this.api.registerDevice({
        deviceId: this.engine.deviceId(),
        platform: this.deps.platform,
        ...(this.deps.deviceName?.() ? { name: this.deps.deviceName()?.slice(0, 60) } : {}),
        ...(this.deps.appVersion ? { appVersion: this.deps.appVersion } : {}),
        lastPulledSeq: seq,
      });
    } catch {
      this.lastRegisterAt = 0; // try again next time
    }
  }
}

/** Errors from signed-in account calls, in the same words as the sign-in screens use. */
export function mapAuthError(error: unknown): unknown {
  if (error instanceof ApiError) return authErrorFrom(error.status, error.code, error.message, error.retryAfterSec);
  return error;
}
