/**
 * Starter (free), Professional and Business: the one table of who gets what. The phone app and the website import this file; the
 * server uses a generated copy (backend/server/shared/plan.ts, made by backend/scripts/sync-shared.mjs) and is the
 * one that enforces it. Ask `planAllows(plan, feature)` or `isPaid(plan)`; never compare plan names by hand.
 *
 * People see "Starter" and "Professional". The ids stay 'free' and 'plus': accounts and saved sign-ins hold them.
 *
 * Pure TypeScript with no imports, so every side can load it.
 */

export type Plan = 'free' | 'plus' | 'business';

/** Smallest to largest: a plan has everything the plans before it have. */
export const PLANS: readonly Plan[] = ['free', 'plus', 'business'];

export const PLAN_NAMES: Record<Plan, string> = { free: 'Starter', plus: 'Professional', business: 'Business' };

/** Anything unknown (an old saved session, a plan this version does not know, nothing at all) is Free. */
export function asPlan(value: unknown): Plan {
  return value === 'plus' || value === 'business' ? value : 'free';
}

/** Professional or Business. */
export function isPaid(plan: unknown): boolean {
  return asPlan(plan) !== 'free';
}

export type PlanFeature = 'cloud_sync' | 'high_limits' | 'premium_templates' | 'connect_ai' | 'print_anywhere';

/** No daily limit. */
export const UNLIMITED = 1_000_000;

/** A number nobody reaches in a day: shown as "no daily limit", never as a count. */
export function isUnlimited(limit: number): boolean {
  return limit >= UNLIMITED;
}

/**
 * Uses a day of the PDF & Convert tools. Starter: `convert` is for all converters together. Paid plans: it is for each
 * converter on its own (`convertPerTool`). The `plans` table on the server has the same numbers (a test checks).
 */
export const TOOL_LIMITS: Record<Plan, { convert: number; pdf_save: number }> = {
  free: { convert: 5, pdf_save: 5 },
  plus: { convert: 500, pdf_save: 500 },
  business: { convert: UNLIMITED, pdf_save: UNLIMITED },
};

export function convertPerTool(plan: unknown): boolean {
  return isPaid(plan);
}

/** Pages sent to a printer on another device, for one calendar month (India time). A file counts once, whatever its length. */
export const FAR_PRINTS_PER_MONTH: Record<Plan, number> = { free: 0, plus: 3000, business: UNLIMITED };

export const CLOUD_MB: Record<Plan, number> = { free: 0, plus: 300, business: 10240 };

/** Professional, in rupees before tax. The server charges exactly this plus GST; the pages show the same numbers. */
export const PRICE_INR = { month: 199, year: 999 } as const;
export const GST_PERCENT = 18;

/** One payment in paise: the price, the GST on it and what is charged. */
export function priceOf(period: 'month' | 'year'): { base: number; gst: number; total: number } {
  const base = PRICE_INR[period] * 100;
  const gst = Math.round((base * GST_PERCENT) / 100);
  return { base, gst, total: base + gst };
}

/** 23482 -> "₹234.82", 19900 -> "₹199" */
export function rupeesOf(paise: number): string {
  const whole = Math.floor(paise / 100);
  const rest = paise % 100;
  // Indian grouping by hand: the phone's JavaScript engine does not always have the en-IN rules.
  const s = String(whole);
  const head = s.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',');
  return `₹${head ? `${head},` : ''}${s.slice(-3)}${rest ? `.${String(rest).padStart(2, '0')}` : ''}`;
}

/** Each paid feature: the first plan that has it, and how the plans page explains it. Everything else is free. */
export const PLAN_FEATURES: Record<PlanFeature, { from: Plan; title: string; text: string }> = {
  cloud_sync: { from: 'plus', title: 'Cloud and live sync', text: `${CLOUD_MB.plus} MB for your documents, designs and files, on the website and every phone. You choose if this device syncs.` },
  high_limits: {
    from: 'plus',
    title: `${TOOL_LIMITS.plus.convert} a day for every converter`,
    text: `Each converter gives ${TOOL_LIMITS.plus.convert} files a day. Starter gives ${TOOL_LIMITS.free.convert} conversions and ${TOOL_LIMITS.free.pdf_save} edited PDF saves a day in all.`,
  },
  premium_templates: { from: 'plus', title: 'Premium templates', text: 'Premium designs for bills, resumes, biodata, cards and the canvas.' },
  connect_ai: { from: 'plus', title: 'Connect an AI', text: 'Claude, ChatGPT or Gemini can make and print documents through your account.' },
  print_anywhere: { from: 'plus', title: 'Far print', text: 'Print from any phone or browser on the printer connected to any other, 3,000 times a month.' },
};

/** The order the plans page lists them in. */
export const FEATURE_ORDER: readonly PlanFeature[] = ['cloud_sync', 'high_limits', 'premium_templates', 'connect_ai', 'print_anywhere'];

/** Does this plan have the feature? */
export function planAllows(plan: unknown, feature: PlanFeature): boolean {
  return PLANS.indexOf(asPlan(plan)) >= PLANS.indexOf(PLAN_FEATURES[feature].from);
}

/**
 * Professional in the phone app: it needs Google Play Billing (see src/app/plus.tsx). The website asks the server instead
 * (A4 web/src/lib/billing.ts).
 */
export const PLUS_ON_SALE: boolean = false;

/** Said wherever a locked feature is explained while Professional is not on sale. */
export const PLUS_SOON = 'Professional is not on sale yet. On Starter everything you make stays on this device and keeps working, with or without internet.';
