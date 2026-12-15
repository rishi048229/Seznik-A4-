import { createDialogs } from '@/lib/dialog-core';

export type {
  AlertButton,
  AlertOptions,
  ChooseOption,
  ChooseOptions,
  ConfirmOptions,
  DialogTone,
  LoadingHandle,
  LoadingOptions,
  PromptOptions,
  ToastOptions,
} from '@/lib/dialog-types';
export { friendlyError } from '@/lib/dialog-core';

/**
 * Our own pop-ups for the website: the same engine and the same calls as the phone app.
 * The visual host is mounted once in components/Layout.tsx (components/dialog/DialogHost.tsx).
 *
 *   if (await confirm({ title: 'Delete bill?', confirmLabel: 'Delete bill', tone: 'danger' })) { ... }
 *   const name = await prompt({ title: 'Rename', initialValue: current });
 *   toast({ message: 'Copied', tone: 'success' });
 */
export const dialogs = createDialogs();

export const Alert = { alert: dialogs.alert } as const;
export const confirm = dialogs.confirm;
export const choose = dialogs.choose;
export const prompt = dialogs.prompt;
export const toast = dialogs.toast;
export const loading = dialogs.loading;
export const withLoading = dialogs.withLoading;
export const showError = dialogs.showError;
