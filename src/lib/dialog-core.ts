import type {
  AlertButton,
  AlertLayout,
  AlertOptions,
  AlertRequest,
  ButtonEmphasis,
  ChooseOptions,
  ConfirmOptions,
  DialogButton,
  DialogRequest,
  DialogResult,
  DialogSnapshot,
  DialogTone,
  LoadingHandle,
  LoadingOptions,
  LoadingState,
  PromptOptions,
  PromptRequest,
  SheetRequest,
  ToastItem,
  ToastOptions,
} from './dialog-types';

/**
 * The dialog engine, shared by the phone (src/components/dialog) and the website
 * (A4 web/src/components/dialog). It owns the queue and all the rules; the hosts only draw what is in
 * `getSnapshot()` and call `resolve()`. Pure TypeScript with an injectable timer, so it is tested in
 * scripts/dialog/check.ts.
 *
 * - Calls made before a host has mounted are kept (dialogs wait in the queue, toasts start when a host
 *   attaches), so nothing is lost at start-up and it works from non-React code.
 * - One dialog at a time: the rest wait, with a short gap so the closing animation can finish.
 */

const FAILURE = /^(could not|couldn['’]t|unable to|something went wrong|failed|error)\b/i;
const SUCCESS = /^(saved|done|printed|test page printed|plan printed|ready|copied|up to date|exported|sent|connected|all set)\b/i;
const WARNING = /^(add|give|pick|choose|select|enter|type|name|missing|some details|nothing|no .* yet|fix|install)\b/i;
const TECHNICAL = /\n\s+at\s|exception|java\.|android\.|undefined is not|cannot read|null is not|typeerror|referenceerror|enoent|eacces|econn|err_|\bhttp\s?\d{3}\b/i;
const NETWORK = /network request failed|failed to fetch|timed? ?out|offline|enotfound|no internet/i;

export function isFailureTitle(title: string): boolean {
  return FAILURE.test(title.trim());
}

/** Pick the icon/colour from what the dialog says, so callers do not have to. */
export function inferTone(title: string, buttons: { style: string }[]): DialogTone {
  if (buttons.some((b) => b.style === 'destructive')) return 'danger';
  const t = title.trim();
  if (FAILURE.test(t)) return 'danger';
  if (SUCCESS.test(t)) return 'success';
  if (WARNING.test(t)) return 'warning';
  if (buttons.length >= 2 && buttons.some((b) => b.style === 'cancel')) return 'question';
  return 'info';
}

/** A plain message for the user plus the raw reason (if it would only confuse), for "Show details". */
export function friendlyError(error: unknown, fallback = 'Please try again.'): { message: string; details?: string } {
  const raw = (error instanceof Error ? error.message : typeof error === 'string' ? error : '').trim();
  if (!raw) return { message: fallback };
  // Technical text first: a Bluetooth "socket … timeout" is not an internet problem.
  if (TECHNICAL.test(raw)) return { message: fallback, details: raw };
  if (NETWORK.test(raw)) return { message: 'Check your internet connection and try again.', details: raw };
  if (raw.length > 160) return { message: fallback, details: raw };
  return { message: raw };
}

type Normal = { index: number; text: string; style: DialogButton['style']; preferred: boolean };

/** Turn the caller's buttons into display order, layout and emphasis. Exported for the tests. */
export function buildButtons(input?: AlertButton[]): { layout: AlertLayout; buttons: DialogButton[] } {
  const given = input && input.length > 0 ? input : [{ text: 'OK' } as AlertButton];
  const all: Normal[] = given.map((b, index) => ({
    index,
    text: (b.text ?? '').trim() || (b.style === 'cancel' ? 'Cancel' : 'OK'),
    style: b.style ?? 'default',
    preferred: Boolean(b.isPreferred),
  }));
  const actions = all.filter((b) => b.style !== 'cancel');
  const cancels = all.filter((b) => b.style === 'cancel');
  const chars = all.reduce((sum, b) => sum + b.text.length, 0);

  const layout: AlertLayout = actions.length >= 3 ? 'list' : all.length >= 3 || chars > 28 ? 'stack' : 'row';

  const emphasis = new Map<number, ButtonEmphasis>();
  for (const b of cancels) emphasis.set(b.index, 'quiet');
  if (actions.length === 0) {
    // Only a cancel-style button (a plain "Close"): make it the one obvious action.
    for (const b of cancels) emphasis.set(b.index, 'secondary');
  } else if (layout === 'list') {
    for (const b of actions) emphasis.set(b.index, 'secondary');
  } else {
    let primary = actions.find((b) => b.preferred)?.index;
    if (primary === undefined) {
      if (actions.length === 1) primary = actions[0].index;
      else {
        const safe = actions.filter((b) => b.style !== 'destructive');
        primary = safe.length > 0 && safe.length < actions.length ? safe[0].index : actions[actions.length - 1].index;
      }
    }
    for (const b of actions) emphasis.set(b.index, b.index === primary ? 'primary' : 'secondary');
  }

  const toButton = (b: Normal): DialogButton => ({
    index: b.index,
    text: b.text,
    style: b.style,
    emphasis: emphasis.get(b.index) ?? 'secondary',
  });

  let ordered: Normal[];
  if (layout === 'stack') {
    const primary = actions.find((b) => emphasis.get(b.index) === 'primary');
    ordered = [...(primary ? [primary] : []), ...actions.filter((b) => b !== primary), ...cancels];
  } else if (layout === 'list') {
    ordered = [...actions, ...cancels];
  } else {
    ordered = [...cancels, ...actions];
  }
  return { layout, buttons: ordered.map(toButton) };
}

export type DialogCoreOptions = {
  schedule?: (fn: () => void, ms: number) => unknown;
  cancel?: (handle: unknown) => void;
  /** Quiet time between two dialogs, so the first can animate out. */
  gapMs?: number;
};

type Entry = { req: DialogRequest; finish: (result: DialogResult) => void; key?: string };

type LoadingItem = {
  id: number;
  message: string;
  cancellable: boolean;
  onCancel?: () => void;
  shown: boolean;
  timer?: unknown;
};

export function createDialogs(options: DialogCoreOptions = {}) {
  const schedule = options.schedule ?? ((fn: () => void, ms: number) => setTimeout(fn, ms));
  const unschedule = options.cancel ?? ((handle: unknown) => clearTimeout(handle as ReturnType<typeof setTimeout>));
  const gapMs = options.gapMs ?? 170;

  let nextId = 1;
  let snapshot: DialogSnapshot = { dialog: null, toast: null, loading: null };
  const listeners = new Set<() => void>();

  function emit(patch: Partial<DialogSnapshot>) {
    snapshot = { ...snapshot, ...patch };
    for (const listener of [...listeners]) listener();
  }

  // ---- dialogs -------------------------------------------------------------------------------

  const queue: Entry[] = [];
  let active: Entry | null = null;
  let cooling = false;

  function pump() {
    if (active || cooling) return;
    const next = queue.shift();
    if (!next) return;
    active = next;
    emit({ dialog: next.req });
  }

  function enqueue(entry: Entry): boolean {
    if (entry.key && (active?.key === entry.key || queue.some((q) => q.key === entry.key))) return false;
    queue.push(entry);
    pump();
    return true;
  }

  function resolve(id: number, result: DialogResult) {
    if (!active || active.req.id !== id) return;
    const done = active;
    active = null;
    cooling = true;
    emit({ dialog: null });
    try {
      done.finish(result);
    } finally {
      schedule(() => {
        cooling = false;
        pump();
      }, gapMs);
    }
  }

  function pushAlert(
    title: string,
    message: string | undefined,
    buttons: AlertButton[] | undefined,
    opts: AlertOptions | undefined,
    dedupe: boolean
  ): boolean {
    const built = buildButtons(buttons);
    const tone = opts?.tone ?? inferTone(title, built.buttons);
    const req: AlertRequest = {
      kind: 'alert',
      id: nextId++,
      title,
      message: message || undefined,
      tone,
      failure: isFailureTitle(title) || Boolean(opts?.details),
      details: opts?.details,
      layout: built.layout,
      buttons: built.buttons,
      cancelable: opts?.cancelable ?? true,
    };
    const given = buttons && buttons.length > 0 ? buttons : [{ text: 'OK' } as AlertButton];
    return enqueue({
      req,
      key: dedupe ? `${title}\u0000${message ?? ''}` : undefined,
      finish: (result) => {
        if (result.type === 'button') given[result.index]?.onPress?.();
        else opts?.onDismiss?.();
      },
    });
  }

  /** Drop-in for React Native's `Alert.alert`. */
  function alert(title: string, message?: string, buttons?: AlertButton[], opts?: AlertOptions) {
    // An identical plain notice already on screen or waiting is not shown twice.
    const plain = !buttons || buttons.every((b) => !b.onPress);
    pushAlert(title, message, buttons, opts, plain && !opts?.onDismiss);
  }

  function confirm(o: ConfirmOptions): Promise<boolean> {
    return new Promise<boolean>((resolvePromise) => {
      pushAlert(
        o.title,
        o.message,
        [
          { text: o.cancelLabel ?? 'Cancel', style: 'cancel', onPress: () => resolvePromise(false) },
          { text: o.confirmLabel ?? 'OK', style: o.tone === 'danger' ? 'destructive' : 'default', onPress: () => resolvePromise(true) },
        ],
        { cancelable: o.cancelable ?? true, onDismiss: () => resolvePromise(false), tone: o.tone === 'danger' ? 'danger' : 'question' },
        false
      );
    });
  }

  function choose<T>(o: ChooseOptions<T>): Promise<T | null> {
    return new Promise<T | null>((resolvePromise) => {
      const req: SheetRequest = {
        kind: 'sheet',
        id: nextId++,
        title: o.title,
        message: o.message,
        choices: o.options.map((option, index) => ({
          index,
          label: option.label,
          hint: option.hint,
          icon: option.icon,
          destructive: Boolean(option.destructive),
        })),
        cancelLabel: o.cancelLabel ?? 'Cancel',
        columns: Math.max(1, Math.floor(o.columns ?? 1)),
        cancelable: true,
      };
      enqueue({
        req,
        finish: (result) => resolvePromise(result.type === 'choice' ? (o.options[result.index]?.value ?? null) : null),
      });
    });
  }

  function prompt(o: PromptOptions): Promise<string | null> {
    return new Promise<string | null>((resolvePromise) => {
      const req: PromptRequest = {
        kind: 'prompt',
        id: nextId++,
        title: o.title,
        message: o.message,
        placeholder: o.placeholder,
        initialValue: o.initialValue ?? '',
        keyboardType: o.keyboardType ?? 'default',
        secure: Boolean(o.secure),
        multiline: Boolean(o.multiline),
        maxLength: o.maxLength,
        confirmLabel: o.confirmLabel ?? 'OK',
        cancelLabel: o.cancelLabel ?? 'Cancel',
        validate: o.validate,
        cancelable: true,
      };
      enqueue({
        req,
        finish: (result) => resolvePromise(result.type === 'text' ? result.value : null),
      });
    });
  }

  /** A failure with a plain message and the technical reason behind "Show details". */
  function showError(title: string, error: unknown, fallback?: string, buttons?: AlertButton[]) {
    const { message, details } = friendlyError(error, fallback);
    pushAlert(title, message, buttons, { tone: 'danger', details }, !buttons);
  }

  function closeAll() {
    const waiting = queue.splice(0);
    for (const entry of waiting) entry.finish({ type: 'dismiss' });
    if (active) resolve(active.req.id, { type: 'dismiss' });
  }

  // ---- toasts --------------------------------------------------------------------------------

  const toasts: ToastItem[] = [];
  let visible: ToastItem | null = null;
  let toastTimer: unknown;
  let toastCooling = false;
  let hosts = 0;

  function showNextToast() {
    if (visible || toastCooling || hosts === 0) return;
    const next = toasts.shift();
    if (!next) return;
    visible = next;
    emit({ toast: next });
    toastTimer = schedule(() => dismissToast(next.id), next.durationMs);
  }

  function dismissToast(id: number) {
    const queued = toasts.findIndex((t) => t.id === id);
    if (queued >= 0) toasts.splice(queued, 1);
    if (!visible || visible.id !== id) return;
    if (toastTimer !== undefined) unschedule(toastTimer);
    toastTimer = undefined;
    visible = null;
    toastCooling = true;
    emit({ toast: null });
    schedule(() => {
      toastCooling = false;
      showNextToast();
    }, 220);
  }

  /** A short message that does not block anything. */
  function toast(o: ToastOptions): { dismiss: () => void } {
    const tone = o.tone ?? 'info';
    const same = (t: ToastItem | null) => t !== null && t.message === o.message && t.tone === tone;
    const existing = same(visible) ? visible : toasts.find((t) => same(t)) ?? null;
    if (existing) return { dismiss: () => dismissToast(existing.id) };
    const item: ToastItem = {
      id: nextId++,
      message: o.message,
      tone,
      action: o.action,
      durationMs: o.durationMs ?? (o.action || tone === 'danger' ? 5000 : 3200),
    };
    toasts.push(item);
    while (toasts.length > 4) toasts.shift();
    showNextToast();
    return { dismiss: () => dismissToast(item.id) };
  }

  // ---- loading overlay -----------------------------------------------------------------------

  const loadings: LoadingItem[] = [];

  function loadingState(): LoadingState | null {
    for (let i = loadings.length - 1; i >= 0; i -= 1) {
      const item = loadings[i];
      if (item.shown) return { id: item.id, message: item.message, cancellable: Boolean(item.onCancel) };
    }
    return null;
  }

  function refreshLoading() {
    const next = loadingState();
    const prev = snapshot.loading;
    if (next?.id === prev?.id && next?.message === prev?.message && next?.cancellable === prev?.cancellable) return;
    emit({ loading: next });
  }

  function loading(message: string, o: LoadingOptions = {}): LoadingHandle {
    const item: LoadingItem = { id: nextId++, message, cancellable: Boolean(o.onCancel), onCancel: o.onCancel, shown: false };
    loadings.push(item);
    const delay = o.delayMs ?? 250;
    if (delay <= 0) {
      item.shown = true;
      refreshLoading();
    } else {
      item.timer = schedule(() => {
        item.timer = undefined;
        if (!loadings.includes(item)) return;
        item.shown = true;
        refreshLoading();
      }, delay);
    }
    return {
      update: (next) => {
        item.message = next;
        if (item.shown) refreshLoading();
      },
      close: () => closeLoading(item.id),
    };
  }

  function closeLoading(id: number) {
    const at = loadings.findIndex((l) => l.id === id);
    if (at < 0) return;
    const [item] = loadings.splice(at, 1);
    if (item.timer !== undefined) unschedule(item.timer);
    refreshLoading();
  }

  /** The overlay's Cancel button. */
  function cancelLoading(id: number) {
    const item = loadings.find((l) => l.id === id);
    if (!item) return;
    closeLoading(id);
    item.onCancel?.();
  }

  /** Runs `task` behind the overlay and always removes it, even when the task throws. */
  async function withLoading<T>(message: string, task: (handle: LoadingHandle) => Promise<T>, o?: LoadingOptions): Promise<T> {
    const handle = loading(message, o);
    try {
      return await task(handle);
    } finally {
      handle.close();
    }
  }

  // ---- hosts ---------------------------------------------------------------------------------

  /** A host calls this on mount; toasts only start their timers while one is attached. */
  function attachHost(): () => void {
    hosts += 1;
    showNextToast();
    let attached = true;
    return () => {
      if (!attached) return;
      attached = false;
      hosts -= 1;
    };
  }

  return {
    alert,
    confirm,
    choose,
    prompt,
    showError,
    toast,
    loading,
    withLoading,
    closeAll,
    // for the hosts
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    resolve,
    dismissToast,
    cancelLoading,
    attachHost,
  };
}

export type Dialogs = ReturnType<typeof createDialogs>;
