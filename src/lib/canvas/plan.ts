import { FEATURE_ORDER, PLAN_FEATURES, planAllows, type Plan } from '@/lib/plan';

/**
 * Premium (Plus) templates. The plan comes from the signed-in account (the sync session's user,
 * refreshed from GET /v1/me): Plus and Business open premium templates, Free can preview them.
 * The rule itself is in lib/plan.ts. A design already made from a premium template always opens.
 */
export function canUsePremium(plan: Plan | null | undefined) {
  return planAllows(plan, 'premium_templates');
}

/**
 * The design a form should start with when it remembers the last one picked: after Plus ends, a remembered Plus
 * design falls back to the free one (the choice itself is kept, for when Plus is back).
 */
export function rememberedDesign<T extends string>(options: readonly { value: T; premium?: boolean }[], value: T, fallback: T, plan: Plan | null | undefined): T {
  if (canUsePremium(plan)) return value;
  return options.some((option) => option.value === value && option.premium) ? fallback : value;
}

/** What the upgrade panel promises, shared by the app and the website. */
export const PREMIUM_PERKS = [
  'Every premium template: certificates, legal covers, government formats, planners and more',
  ...FEATURE_ORDER.filter((feature) => feature !== 'premium_templates').map((feature) => PLAN_FEATURES[feature].title),
];
