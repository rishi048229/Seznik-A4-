import type { AppIconName } from '@/components/app-icon';
import { FEATURE_ORDER, PLAN_FEATURES, type PlanFeature } from '@/lib/plan';

/**
 * Seznik Plus, as explained on the Plus screen (src/app/plus.tsx). Every "Upgrade" / "See Plus" in the app
 * opens that one screen. What each plan has is in src/lib/plan.ts, shared with the website and the server.
 *
 * BILLING: there is no purchase flow yet, so the screen shows "Coming soon".
 * When Google Play Billing is added (react-native-iap or RevenueCat, with a server-side entitlement check),
 * set PLUS_ON_SALE in src/lib/plan.ts to true and fill in `buyPlus` in src/app/plus.tsx. Digital
 * features sold inside the Play app must go through Play Billing (do not link to a web checkout).
 */
export { PLUS_ON_SALE } from '@/lib/plan';

const ICONS: Record<PlanFeature, AppIconName> = {
  cloud_sync: 'cloud-done',
  high_limits: 'swap-horizontal',
  premium_templates: 'color-palette',
  connect_ai: 'sparkles',
  print_anywhere: 'print',
};

export const PLUS_PERKS: { icon: AppIconName; title: string; text: string }[] = FEATURE_ORDER.map((feature) => ({
  icon: ICONS[feature],
  title: PLAN_FEATURES[feature].title,
  text: PLAN_FEATURES[feature].text,
}));
