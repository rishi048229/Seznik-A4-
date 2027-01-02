import type { AppIconName } from '@/components/app-icon';
import { CLOUD_MB, FAR_PRINTS_PER_MONTH, TOOL_LIMITS, type PlanFeature } from '@/lib/plan';

/** The plans page in the app and on the website: the scenes, the two cards and the comparison. One text for both. */
export const PLUS_TOUR: readonly { id: PlanFeature; tab: string; icon: AppIconName }[] = [
  { id: 'cloud_sync', tab: 'Cloud', icon: 'cloud-done' },
  { id: 'print_anywhere', tab: 'Far print', icon: 'print' },
  { id: 'high_limits', tab: 'Convert', icon: 'swap-horizontal' },
  { id: 'premium_templates', tab: 'Templates', icon: 'color-palette' },
  { id: 'connect_ai', tab: 'Your AI', icon: 'sparkles' },
];

const pages = FAR_PRINTS_PER_MONTH.plus.toLocaleString('en-US'); // 3,000

export const STARTER_POINTS: readonly string[] = [
  'Print on your own printer, no limit',
  'Documents, bills, study and kids tools',
  'Free templates in every section',
  'Scan papers and sign them',
  `${TOOL_LIMITS.free.convert} conversions and ${TOOL_LIMITS.free.pdf_save} edited PDF saves a day`,
  'Works fully offline, on this device',
  'One free account for the phone and the website',
];

/** Said on the Starter card itself, so nobody finds out later. */
export const STARTER_NOT: readonly string[] = ['Far print', 'Cloud files and sync', 'Premium templates', 'Claude, ChatGPT or Gemini', 'Priority support'];

/** The three numbers that stand large on the Professional card. */
export const PRO_NUMBERS: readonly { big: string; text: string }[] = [
  { big: pages, text: 'far prints a month' },
  { big: `${TOOL_LIMITS.plus.convert}`, text: 'files a day, every converter' },
  { big: `${CLOUD_MB.plus} MB`, text: 'cloud for your files' },
];

/** `soon`: said openly on the card, because it cannot be used yet. */
export const PRO_POINTS: readonly { text: string; soon?: boolean }[] = [
  { text: 'Everything in Starter' },
  { text: 'Live sync on all devices, or stay offline: you choose' },
  { text: 'All premium templates' },
  { text: `${TOOL_LIMITS.plus.pdf_save} edited PDF saves a day` },
  { text: 'Priority support: we answer you first' },
  { text: 'HD PDF', soon: true },
];

export type PlanCell = string | boolean;

/** `true` and `false` are drawn as a tick and a dash. */
export const PLAN_GROUPS: readonly { title: string; text: string; rows: readonly { label: string; free: PlanCell; plus: PlanCell }[] }[] = [
  {
    title: 'Core features',
    text: 'Free for everyone, for always.',
    rows: [
      { label: 'Your own printer', free: true, plus: true },
      { label: 'All sections and tools', free: true, plus: true },
      { label: 'Free templates', free: true, plus: true },
      { label: 'Works without internet', free: true, plus: true },
    ],
  },
  {
    title: 'Professional features',
    text: 'For work that happens every day.',
    rows: [
      { label: 'File converters', free: `${TOOL_LIMITS.free.convert} a day in all`, plus: `${TOOL_LIMITS.plus.convert} a day each` },
      { label: 'Edited PDF saves', free: `${TOOL_LIMITS.free.pdf_save} a day`, plus: `${TOOL_LIMITS.plus.pdf_save} a day` },
      { label: 'Far print', free: false, plus: `${pages} a month` },
      { label: 'Cloud files', free: false, plus: `${CLOUD_MB.plus} MB` },
      { label: 'Live sync', free: false, plus: 'On or off' },
      { label: 'Premium templates', free: false, plus: true },
      { label: 'Connect your AI', free: false, plus: true },
      { label: 'Pages without the Seznik mark', free: false, plus: true },
      { label: 'Priority support', free: false, plus: true },
      { label: 'HD PDF', free: false, plus: 'Coming soon' },
    ],
  },
];
