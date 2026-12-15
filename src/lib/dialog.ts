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
 * Our own pop-ups. One engine for the whole app; the visual host is mounted once in app/_layout.tsx
 * (components/dialog/dialog-host.tsx). Safe to call from anywhere, also before the host has mounted.
 *
 *   import { Alert, confirm, choose, prompt, toast, loading, showError } from '@/lib/dialog';
 *
 *   Alert.alert('Saved', 'Sales register saved.');                       // same signature as React Native
 *   if (await confirm({ title: 'Delete bill?', confirmLabel: 'Delete bill', tone: 'danger' })) { ... }
 *   const size = await choose({ title: 'Paper size', options: [{ value: 'a4', label: 'A4' }, ...] });
 *   const name = await prompt({ title: 'Rename design', initialValue: current });
 *   toast({ message: 'Copied', tone: 'success' });
 *   await withLoading('Preparing pages…', async () => { ... });
 *   showError('Could not save', error, 'Try another folder.');
 */
export const dialogs = createDialogs();

/** Drop-in for React Native's `Alert`: change the import, nothing else. */
export const Alert = { alert: dialogs.alert } as const;

export const confirm = dialogs.confirm;
export const choose = dialogs.choose;
export const prompt = dialogs.prompt;
export const toast = dialogs.toast;
export const loading = dialogs.loading;
export const withLoading = dialogs.withLoading;
export const showError = dialogs.showError;
