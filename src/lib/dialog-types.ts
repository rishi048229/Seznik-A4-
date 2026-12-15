/**
 * Types shared by the phone dialog host (src/components/dialog) and the website one
 * (A4 web/src/components/dialog). Pure TypeScript: no react-native, no DOM.
 */

export type DialogTone = 'info' | 'success' | 'warning' | 'danger' | 'question';

export type AlertButtonStyle = 'default' | 'cancel' | 'destructive';

/** Same shape as React Native's `AlertButton`, so `Alert.alert(...)` call sites keep working. */
export type AlertButton = {
  text?: string;
  onPress?: (value?: string) => void;
  style?: AlertButtonStyle;
  isPreferred?: boolean;
};

export type AlertOptions = {
  /** Tap outside / Back closes it. Default true. */
  cancelable?: boolean;
  onDismiss?: () => void;
  /** Overrides the tone worked out from the title and buttons. */
  tone?: DialogTone;
  /** Technical reason shown behind a "Show details" link (errors). */
  details?: string;
};

export type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** 'danger' makes the confirm button red. */
  tone?: 'default' | 'danger';
  /** Close on a tap outside / Back. Default true (counts as "no"). */
  cancelable?: boolean;
};

export type ChooseOption<T> = {
  value: T;
  label: string;
  hint?: string;
  /** An Ionicons name (phone) or an emoji / short text (both). */
  icon?: string;
  destructive?: boolean;
};

export type ChooseOptions<T> = {
  title?: string;
  message?: string;
  options: ChooseOption<T>[];
  cancelLabel?: string;
  /** More than 1 lays the options out as a grid of chips (stickers, emoji). */
  columns?: number;
};

export type PromptKeyboard = 'default' | 'number-pad' | 'decimal-pad' | 'email-address' | 'phone-pad' | 'url';

export type PromptOptions = {
  title: string;
  message?: string;
  placeholder?: string;
  initialValue?: string;
  keyboardType?: PromptKeyboard;
  secure?: boolean;
  multiline?: boolean;
  maxLength?: number;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Return an error message to block the answer, nothing (or null) to accept it. */
  validate?: (value: string) => string | null | undefined;
};

export type ToastOptions = {
  message: string;
  tone?: DialogTone;
  action?: { label: string; onPress: () => void };
  durationMs?: number;
};

export type LoadingOptions = {
  /** Shows a Cancel button; called when it is pressed (the overlay closes itself). */
  onCancel?: () => void;
  /** Wait this long before showing, so quick jobs do not flash an overlay. Default 250. */
  delayMs?: number;
};

export type LoadingHandle = {
  update: (message: string) => void;
  close: () => void;
};

// ---- what a host renders ---------------------------------------------------------------------

export type ButtonEmphasis = 'primary' | 'secondary' | 'quiet';

export type DialogButton = {
  /** Index in the buttons the caller passed (what `resolve` answers with). */
  index: number;
  text: string;
  style: AlertButtonStyle;
  emphasis: ButtonEmphasis;
};

export type AlertLayout = 'row' | 'stack' | 'list';

export type AlertRequest = {
  kind: 'alert';
  id: number;
  title: string;
  message?: string;
  tone: DialogTone;
  /** Looks like a failure: red alert icon instead of the tone's default. */
  failure: boolean;
  details?: string;
  layout: AlertLayout;
  /** Already in display order for the layout. */
  buttons: DialogButton[];
  cancelable: boolean;
};

export type SheetChoice = {
  index: number;
  label: string;
  hint?: string;
  icon?: string;
  destructive: boolean;
};

export type SheetRequest = {
  kind: 'sheet';
  id: number;
  title?: string;
  message?: string;
  choices: SheetChoice[];
  cancelLabel: string;
  columns: number;
  cancelable: true;
};

export type PromptRequest = {
  kind: 'prompt';
  id: number;
  title: string;
  message?: string;
  placeholder?: string;
  initialValue: string;
  keyboardType: PromptKeyboard;
  secure: boolean;
  multiline: boolean;
  maxLength?: number;
  confirmLabel: string;
  cancelLabel: string;
  validate?: (value: string) => string | null | undefined;
  cancelable: true;
};

export type DialogRequest = AlertRequest | SheetRequest | PromptRequest;

export type DialogResult =
  | { type: 'button'; index: number }
  | { type: 'choice'; index: number }
  | { type: 'text'; value: string }
  | { type: 'dismiss' };

export type ToastItem = {
  id: number;
  message: string;
  tone: DialogTone;
  action?: { label: string; onPress: () => void };
  durationMs: number;
};

export type LoadingState = {
  id: number;
  message: string;
  cancellable: boolean;
};

export type DialogSnapshot = {
  dialog: DialogRequest | null;
  toast: ToastItem | null;
  loading: LoadingState | null;
};
