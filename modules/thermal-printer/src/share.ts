import { EventEmitter, requireOptionalNativeModule, type EventSubscription } from 'expo-modules-core';

export type SharedFile = {
  /** file:// copy in the app's cache. */
  uri: string;
  name: string;
  mimeType: string;
  size: number;
};

export type SharedPayload = {
  files: SharedFile[];
  text: string | null;
  subject: string | null;
  /** Package or host of the app that shared, when Android says. */
  source: string | null;
  /** Files left out because they were over 50 MB. */
  tooLarge?: number;
  /** Files that could not be read (permission gone, unsupported location). */
  failed?: number;
};

export type ShareOutOptions = {
  uri: string;
  mimeType?: string;
  text?: string;
  title?: string;
  /** 'whatsapp' opens WhatsApp directly when it is installed. */
  target?: 'whatsapp' | 'any';
  /** Digits with country code, e.g. 919812345678: opens that WhatsApp chat. */
  phone?: string;
};

type NativeShare = {
  takeShared(): Promise<SharedPayload | null>;
  shareFile(options: ShareOutOptions): Promise<'whatsapp' | 'chooser'>;
  isWhatsAppInstalled(): boolean;
  openWhatsApp(): boolean;
};

type ShareEvents = { onShare: (event: { action: string }) => void };

const native = requireOptionalNativeModule<NativeShare>('A4Share');
const emitter = native ? new EventEmitter<ShareEvents>(native as unknown as EventEmitter<ShareEvents>) : null;

export const shareBridge = {
  isAvailable() {
    return native != null;
  },
  /** Files or text another app (WhatsApp, Files, Gmail…) sent to A4 Print; each share once. */
  async takeShared(): Promise<SharedPayload | null> {
    if (!native) return null;
    return native.takeShared();
  },
  /** Fires when a share arrives while the app is open. */
  addShareListener(listener: () => void): EventSubscription {
    if (!emitter) return { remove() {} };
    return emitter.addListener('onShare', listener);
  },
  async shareFile(options: ShareOutOptions) {
    if (!native) throw new Error('Sharing needs the latest A4 Print app.');
    return native.shareFile({ mimeType: 'application/pdf', target: 'any', ...options });
  },
  isWhatsAppInstalled() {
    try {
      return native?.isWhatsAppInstalled() ?? false;
    } catch {
      return false;
    }
  },
  openWhatsApp() {
    try {
      return native?.openWhatsApp() ?? false;
    } catch {
      return false;
    }
  },
};
