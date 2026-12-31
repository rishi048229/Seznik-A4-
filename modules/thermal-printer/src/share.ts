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
  /** Missing in builds older than 1.27. */
  saveToPhone?(options: { uri: string; name: string; mimeType: string }): Promise<string | null>;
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
  /** Files or text another app (WhatsApp, Files, Gmail…) sent to Seznik A4; each share once. */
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
    if (!native) throw new Error('Sharing needs the latest Seznik A4 app.');
    return native.shareFile({ mimeType: 'application/pdf', target: 'any', ...options });
  },
  /**
   * Copies one of the app's files to Download/A4 Seznik and returns that folder. null: this phone (Android 9 or
   * older, iPhone) cannot do it without asking for a folder first.
   */
  async saveToPhone(options: { uri: string; name: string; mimeType: string }): Promise<string | null> {
    return native?.saveToPhone ? native.saveToPhone(options) : null;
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
