import type { AppIconName } from '@/components/app-icon';
import { FREE_LIMITS, PLUS_LIMITS } from '@/lib/convert/usage';

/**
 * Seznik Plus, as explained on the Plus screen (src/app/plus.tsx). Every "Upgrade" / "See Plus" in the app
 * opens that one screen.
 *
 * BILLING: there is no purchase flow yet, so the screen shows "Coming soon" with a "Notify me" switch.
 * When Google Play Billing is added (react-native-iap or RevenueCat, with a server-side entitlement check),
 * set PLUS_ON_SALE to true and fill in `buyPlus` in src/app/plus.tsx; nothing else needs to change. Digital
 * features sold inside the Play app must go through Play Billing (do not link to a web checkout).
 */
export const PLUS_ON_SALE = false;

export const PLUS_PERKS: { icon: AppIconName; title: string; text: string }[] = [
  { icon: 'cloud-done', title: 'Cloud sync', text: 'Bills, designs and documents saved to your account, on the website and every phone.' },
  {
    icon: 'swap-horizontal',
    title: `${PLUS_LIMITS.convert} conversions a day`,
    text: `PDF & Convert tools: ${PLUS_LIMITS.convert} conversions and ${PLUS_LIMITS.pdf_save} edited PDF saves a day (Free: ${FREE_LIMITS.convert} and ${FREE_LIMITS.pdf_save}).`,
  },
  { icon: 'color-palette', title: 'Plus designs', text: 'Premium templates for bills, resumes, biodata, cards and the canvas.' },
  { icon: 'sparkles', title: 'AI connections', text: 'Let your own AI app make, edit and print documents through your account.' },
  { icon: 'print', title: 'Print from anywhere', text: 'Send a page from the website or another phone straight to your printer.' },
];
