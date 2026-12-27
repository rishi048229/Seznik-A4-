import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';

import { PrimaryButton } from '@/components/primary-button';
import { websiteUrl } from '@/lib/sync/config';

/** The website's PDF tools (EXPO_PUBLIC_WEBSITE_URL + path), for the tools that are web-only for now. */
export function pdfWebsiteUrl(path = '/pdf') {
  const site = websiteUrl();
  return site ? `${site}${path}` : null;
}

export function openPdfWebsite(path = '/pdf') {
  const url = pdfWebsiteUrl(path);
  if (url) void openBrowserAsync(url, { presentationStyle: WebBrowserPresentationStyle.AUTOMATIC }).catch(() => undefined);
}

/** "Open on the website" button; hidden in a build without a website address. */
export function WebsiteButton({ path = '/pdf', label = 'Open on the website' }: { path?: string; label?: string }) {
  if (!pdfWebsiteUrl(path)) return null;
  return <PrimaryButton label={label} icon="globe-outline" variant="secondary" onPress={() => openPdfWebsite(path)} />;
}
