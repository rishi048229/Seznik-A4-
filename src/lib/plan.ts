/**
 * Free, Plus and Business: the one table of who gets what. The phone app and the website import this file; the
 * server uses a generated copy (backend/server/shared/plan.ts, made by backend/scripts/sync-shared.mjs) and is the
 * one that enforces it. Ask `planAllows(plan, feature)` or `isPaid(plan)`; never compare plan names by hand.
 *
 * Pure TypeScript with no imports, so every side can load it.
 */

export type Plan = 'free' | 'plus' | 'business';

/** Smallest to largest: a plan has everything the plans before it have. */
export const PLANS: readonly Plan[] = ['free', 'plus', 'business'];

export const PLAN_NAMES: Record<Plan, string> = { free: 'Free plan', plus: 'Plus', business: 'Business' };

/** Anything unknown (an old saved session, a plan this version does not know, nothing at all) is Free. */
export function asPlan(value: unknown): Plan {
  return value === 'plus' || value === 'business' ? value : 'free';
}

/** Plus or Business. */
export function isPaid(plan: unknown): boolean {
  return asPlan(plan) !== 'free';
}

export type PlanFeature = 'cloud_sync' | 'high_limits' | 'premium_templates' | 'connect_ai' | 'print_anywhere';

/** Uses a day of the PDF & Convert tools. The `plans` table on the server has the same numbers (a test checks). */
export const TOOL_LIMITS: Record<Plan, { convert: number; pdf_save: number }> = {
  free: { convert: 10, pdf_save: 5 },
  plus: { convert: 500, pdf_save: 500 },
  business: { convert: 2000, pdf_save: 2000 },
};

/** Each paid feature: the first plan that has it, and how the Plus page explains it. Everything else is free. */
export const PLAN_FEATURES: Record<PlanFeature, { from: Plan; title: string; text: string }> = {
  cloud_sync: { from: 'plus', title: 'Cloud sync', text: 'Bills, designs, documents and your own files saved to your account, on the website and every phone.' },
  high_limits: {
    from: 'plus',
    title: `${TOOL_LIMITS.plus.convert} conversions a day`,
    text: `PDF & Convert tools: ${TOOL_LIMITS.plus.convert} conversions and ${TOOL_LIMITS.plus.pdf_save} edited PDF saves a day (Free: ${TOOL_LIMITS.free.convert} and ${TOOL_LIMITS.free.pdf_save}).`,
  },
  premium_templates: { from: 'plus', title: 'Plus designs', text: 'Premium templates for bills, resumes, biodata, cards and the canvas.' },
  connect_ai: { from: 'plus', title: 'Connect an AI', text: 'Claude or ChatGPT can make and print documents through your account.' },
  print_anywhere: { from: 'plus', title: 'Print from anywhere', text: 'Print from any phone or browser on the printer connected to any other.' },
};

/** The order the Plus page lists them in. */
export const FEATURE_ORDER: readonly PlanFeature[] = ['cloud_sync', 'high_limits', 'premium_templates', 'connect_ai', 'print_anywhere'];

/** Does this plan have the feature? */
export function planAllows(plan: unknown, feature: PlanFeature): boolean {
  return PLANS.indexOf(asPlan(plan)) >= PLANS.indexOf(PLAN_FEATURES[feature].from);
}

/**
 * There is no way to buy Plus yet, so every screen says "coming soon". See src/constants/plus.ts before turning
 * this on.
 */
export const PLUS_ON_SALE: boolean = false;

/** Said wherever a locked feature is explained while Plus is not on sale. */
export const PLUS_SOON = 'Plus is not on sale yet. On the Free plan everything you make stays on this device and keeps working, with or without internet.';
