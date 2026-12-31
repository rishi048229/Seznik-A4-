import { useState } from 'react';

import { type Href, router } from 'expo-router';

import { LABEL_PAPER } from '@/lib/paper-features';
import { showError } from '@/lib/dialog';
import type { AppIconName } from '@/components/app-icon';
import { pickDocument, pickPhoto } from '@/lib/documents/pick';
import { openPreview } from '@/lib/open-preview';

export type QuickAction = {
  key: string;
  label: string;
  hint: string;
  icon: AppIconName;
  run: () => void;
};

/** Everything the portable A4 printer can start from, in one list (the + menu and Home share it). */
export function useQuickActions() {
  const [busy, setBusy] = useState(false);

  async function guard(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await task();
    } catch (error) {
      showError('Could not continue', error, 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  const actions: QuickAction[] = [
    {
      key: 'document',
      label: 'PDF & Docs',
      hint: 'PDF, Word, Excel, PPT',
      icon: 'document-text',
      run: () =>
        void guard(async () => {
          const payload = await pickDocument();
          if (payload) openPreview(payload);
        }),
    },
    {
      key: 'photo',
      label: 'Photo',
      hint: 'From your gallery',
      icon: 'image',
      run: () =>
        void guard(async () => {
          const payload = await pickPhoto(false);
          if (payload) openPreview({ ...payload, preset: { content: 'photo' } });
        }),
    },
    { key: 'whatsapp', label: 'From WhatsApp', hint: 'Share any file to print', icon: 'logo-whatsapp', run: () => router.push('/share' as Href) },
    { key: 'bills', label: 'GST bills', hint: 'Invoices, UPI QR, WhatsApp', icon: 'receipt', run: () => router.push('/bills' as Href) },
    { key: 'shop', label: 'Shop kit', hint: 'Price tags, signs, UPI QR', icon: 'storefront', run: () => router.push('/shop' as Href) },
    { key: 'office', label: 'Office forms', hint: 'Rent, salary, certificates', icon: 'briefcase', run: () => router.push('/office' as Href) },
    { key: 'biodata', label: 'Biodata & resume', hint: 'Marriage biodata, CV', icon: 'idCard', run: () => router.push('/biodata' as Href) },
    { key: 'agreements', label: 'Agreements', hint: 'Rent, affidavit, NOC, letters', icon: 'docSign', run: () => router.push('/agreements' as Href) },
    { key: 'canvas', label: 'Canvas', hint: 'Design ads, posters, stickers', icon: 'color-palette', run: () => router.push('/canvas' as Href) },
    { key: 'cards', label: 'Cards & invites', hint: 'Birthday, puja, wedding', icon: 'mail-open', run: () => router.push('/cards' as Href) },
    { key: 'kids', label: 'Kids corner', hint: 'Colouring, stickers, charts', icon: 'happy', run: () => router.push('/kids' as Href) },
    { key: 'scan', label: 'Scan & sign', hint: 'Auto crop, multi-page', icon: 'scan', run: () => router.push('/scan' as Href) },
    { key: 'extract', label: 'Extract text', hint: 'OCR to text & Excel', icon: 'extractText', run: () => router.push('/extract' as Href) },
    { key: 'id', label: 'ID & passport', hint: 'Photos & card copies', icon: 'idPhoto', run: () => router.push('/id-photos' as Href) },
    { key: 'paper', label: 'Paper & sheets', hint: 'Ruled, grid, tracing', icon: 'reader', run: () => router.push('/paper' as Href) },
    { key: 'text', label: 'Notes & QR', hint: 'Text, QR, barcodes', icon: 'notebookPen', run: () => router.push('/create' as Href) },
    {
      key: 'map',
      label: 'Site plans',
      hint: 'Construction maps',
      icon: 'map',
      run: () => router.push('/construction' as Href),
    },
    {
      key: 'tattoo',
      label: 'Tattoo studio',
      hint: 'Stencils & flash',
      icon: 'tattoo',
      run: () => router.push('/tattoos' as Href),
    },
    { key: 'collage', label: 'Collage', hint: 'Up to 9 photos', icon: 'collage', run: () => router.push('/collage' as Href) },
    { key: 'poster', label: 'Poster', hint: 'Big, across sheets', icon: 'poster', run: () => router.push('/poster' as Href) },
    ...(LABEL_PAPER ? [{ key: 'label', label: 'Label', hint: 'Shipping & stickers', icon: 'pricetag' as const, run: () => router.push('/labels' as Href) }] : []),
    { key: 'web', label: 'Webpage', hint: 'Any link', icon: 'globe', run: () => router.push('/browser' as Href) },
    { key: 'store', label: 'Shop from us', hint: 'Paper, rolls, printers', icon: 'bag-handle', run: () => router.push('/store' as Href) },
  ];

  return { actions, busy };
}
