/**
 * Premium (Plus) templates. The plan comes from the signed-in account (the sync session's user,
 * refreshed from GET /v1/me): Plus and Business open premium templates, Free can preview them.
 */
export type PlanName = 'free' | 'plus' | 'business' | string | undefined | null;

export function canUsePremium(plan: PlanName) {
  return plan === 'plus' || plan === 'business';
}

/** What the upgrade panel promises, shared by the app and the website. */
export const PREMIUM_PERKS = [
  'Every premium template: certificates, legal covers, government formats, planners and more',
  'New premium templates added every month',
  'Cloud sync: your designs on the phone and the website',
  'Print from anywhere to your Seznik printer',
] as const;
