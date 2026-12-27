import type { TemplateOption, ThumbSpec } from '@/components/template-picker';
import type { BillTemplate } from '@/lib/bills/types';
import type { BiodataTemplate } from '@/lib/printables/biodata';
import { CARD_STYLES, type CardFormat, type CardStyle } from '@/lib/printables/cards';
import type { CardLayout, CertificateTemplate, RentTemplate, SlipTemplate } from '@/lib/printables/office';
import type { ResumeTemplate } from '@/lib/printables/resume';

/*
 * Every design picker's entries (name, hint, Plus flag and a drawn fallback thumbnail), shared by
 * the phone app and the website. The real preview of each entry is rendered from the document
 * itself with sample data (see template-previews.ts); `thumb` is only a fallback.
 * `premium: true` marks a Plus design: anyone can preview it, Plus and Business can choose it.
 */

export type { TemplateOption } from '@/components/template-picker';

export const RENT_OPTIONS: TemplateOption<RentTemplate>[] = [
  { value: 'classic', label: 'Classic', hint: 'Plain and clear', thumb: { header: 'left', layout: 'single', border: 'thin' } },
  { value: 'modern', label: 'Modern', hint: 'Black header', thumb: { header: 'bar', layout: 'two-col', border: 'thin' } },
  { value: 'boxed', label: 'Form', hint: 'Filled-in boxes', thumb: { header: 'center', layout: 'table', border: 'thick' } },
  { value: 'counterfoil', label: 'Counterfoil', hint: 'Stub to keep', thumb: { header: 'left', layout: 'sidebar-left', border: 'thin' } },
  { value: 'elegant', label: 'Elegant', hint: 'Serif, framed', thumb: { header: 'center', layout: 'single', border: 'double' } },
  { value: 'minimal', label: 'Minimal', hint: 'Light lines', thumb: { header: 'left', layout: 'single', rules: true } },
  { value: 'heritage', label: 'Heritage', hint: 'Serif, corner marks', premium: true, thumb: { header: 'center', layout: 'single', border: 'ornate' } },
  { value: 'banknote', label: 'Banknote', hint: 'Guilloche seal', premium: true, thumb: { header: 'band', layout: 'sidebar-left', border: 'thin' } },
];

export const SLIP_OPTIONS: TemplateOption<SlipTemplate>[] = [
  { value: 'classic', label: 'Classic', hint: 'Black title bar', thumb: { header: 'center', layout: 'table', border: 'thin' } },
  { value: 'modern', label: 'Modern', hint: 'Two columns', thumb: { header: 'left', layout: 'two-col', rules: true } },
  { value: 'boxed', label: 'Register', hint: 'Every cell ruled', thumb: { header: 'band', layout: 'table', border: 'thick' } },
  { value: 'elegant', label: 'Elegant', hint: 'Serif, framed', thumb: { header: 'center', layout: 'table', border: 'double' } },
  { value: 'minimal', label: 'Minimal', hint: 'No frame', thumb: { header: 'center', layout: 'table' } },
  { value: 'twin', label: '2 copies', hint: 'Employee + office', tag: 'Saves paper', thumb: { header: 'center', layout: 'fold', border: 'thin' } },
  { value: 'corporate', label: 'Corporate', hint: 'Monogram, key figures', premium: true, thumb: { header: 'bar', layout: 'two-col', border: 'thin' } },
  { value: 'crest', label: 'Crest', hint: 'Wreathed monogram', premium: true, thumb: { header: 'center', layout: 'table', border: 'ornate', photo: 'center' } },
];

export const CERTIFICATE_OPTIONS: TemplateOption<CertificateTemplate>[] = [
  { value: 'classic', label: 'Classic', hint: 'Double border', thumb: { landscape: true, layout: 'card', header: 'none', border: 'double' } },
  { value: 'ornate', label: 'Ornate', hint: 'Diamond border', thumb: { landscape: true, layout: 'card', header: 'none', border: 'ornate' } },
  { value: 'royal', label: 'Royal', hint: 'Ribbon seal', thumb: { landscape: true, layout: 'card', header: 'center', border: 'thick' } },
  { value: 'modern', label: 'Modern', hint: 'Black side band', thumb: { landscape: true, layout: 'sidebar-left', header: 'none' } },
  { value: 'corners', label: 'Corners', hint: 'Bold triangles', thumb: { landscape: true, layout: 'card', header: 'bar', border: 'thin' } },
  { value: 'minimal', label: 'Minimal', hint: 'Lots of white', thumb: { landscape: true, layout: 'letter', header: 'none', border: 'thin' } },
  { value: 'guilloche', label: 'Guilloche', hint: 'Banknote border', premium: true, thumb: { landscape: true, layout: 'card', header: 'none', border: 'ornate' } },
  { value: 'laurel', label: 'Laurel', hint: 'Wreath seal', premium: true, thumb: { landscape: true, layout: 'card', header: 'center', border: 'double', photo: 'center' } },
];

export const CARD_OPTIONS: TemplateOption<CardLayout>[] = [
  { value: 'classic', label: 'Classic', hint: 'Name on top', thumb: { landscape: true, layout: 'two-col', header: 'left' } },
  { value: 'centered', label: 'Centred', hint: 'No QR', thumb: { landscape: true, layout: 'card', header: 'none' } },
  { value: 'bold', label: 'Bold', hint: 'Black band', thumb: { landscape: true, layout: 'sidebar-left', header: 'none' } },
  { value: 'header', label: 'Header', hint: 'Black top strip', thumb: { landscape: true, layout: 'single', header: 'bar' } },
  { value: 'monogram', label: 'Monogram', hint: 'Initials ring', thumb: { landscape: true, layout: 'single', header: 'left', photo: 'left' } },
  { value: 'minimal', label: 'Minimal', hint: 'Light and airy', thumb: { landscape: true, layout: 'letter', header: 'none' } },
  { value: 'deco', label: 'Deco', hint: 'Sunray corners', premium: true, thumb: { landscape: true, layout: 'card', header: 'center', border: 'double' } },
  { value: 'prestige', label: 'Prestige', hint: 'Black panel, icons', premium: true, thumb: { landscape: true, layout: 'sidebar-left', header: 'none', photo: 'left' } },
];

export const BILL_OPTIONS: TemplateOption<BillTemplate>[] = [
  { value: 'classic', label: 'Classic', hint: 'Black title bar', thumb: { header: 'bar', layout: 'table', border: 'thin' } },
  { value: 'modern', label: 'Modern', hint: 'Bold, open', thumb: { header: 'left', layout: 'table', rules: true } },
  { value: 'billbook', label: 'Bill book', hint: 'Ruled grid', thumb: { header: 'center', layout: 'table', border: 'thick' } },
  { value: 'elegant', label: 'Elegant', hint: 'Serif, framed', thumb: { header: 'center', layout: 'table', border: 'double' } },
  { value: 'minimal', label: 'Minimal', hint: 'Light lines', thumb: { header: 'left', layout: 'table' } },
  { value: 'compact', label: 'Compact', hint: 'Fits more items', thumb: { header: 'band', layout: 'table', border: 'thin' } },
];

export const BIODATA_OPTIONS: TemplateOption<BiodataTemplate>[] = [
  { value: 'classic', label: 'Classic', hint: 'Double border', thumb: { header: 'center', border: 'double', photo: 'right', rules: true } },
  { value: 'royal', label: 'Royal', hint: 'Ornate corners', thumb: { header: 'center', border: 'ornate', photo: 'center' } },
  { value: 'modern', label: 'Modern', hint: 'Two columns', thumb: { header: 'band', layout: 'two-col', photo: 'right', rules: true } },
  { value: 'two-column', label: 'Side panel', hint: 'Photo on the side', thumb: { header: 'left', layout: 'sidebar-right', photo: 'center', rules: true } },
  { value: 'boxed', label: 'Boxed', hint: 'Each part framed', thumb: { header: 'left', layout: 'table', photo: 'right' } },
  { value: 'simple', label: 'Simple', hint: 'Plain', thumb: { header: 'left', photo: 'right', rules: true } },
  { value: 'mandap', label: 'Mandap', hint: 'Toran & kalash', premium: true, thumb: { header: 'center', border: 'ornate', photo: 'right', rules: true } },
  { value: 'lotus', label: 'Lotus', hint: 'Om medallion', premium: true, thumb: { header: 'center', border: 'double', photo: 'right', rules: true } },
];

export const RESUME_OPTIONS: TemplateOption<ResumeTemplate>[] = [
  { value: 'clean', label: 'Clean', hint: 'Classic', thumb: { header: 'left', photo: 'right', rules: true } },
  { value: 'executive', label: 'Executive', hint: 'Bold name bar', thumb: { header: 'bar', photo: 'right', rules: true } },
  { value: 'sidebar', label: 'Sidebar', hint: 'Two columns', thumb: { header: 'none', layout: 'sidebar-left', photo: 'center', rules: true } },
  { value: 'timeline', label: 'Timeline', hint: 'Dates on a line', thumb: { header: 'left', layout: 'sidebar-left', photo: 'left' } },
  { value: 'elegant', label: 'Elegant', hint: 'Centred serif', thumb: { header: 'center', photo: 'center', rules: true } },
  { value: 'compact', label: 'Compact', hint: 'Fits more', thumb: { header: 'left', layout: 'two-col', rules: true } },
  { value: 'monogram', label: 'Monogram', hint: 'Initials, side heads', premium: true, thumb: { header: 'left', layout: 'sidebar-left', photo: 'left', rules: true } },
  { value: 'metro', label: 'Metro', hint: 'Band, side rail', premium: true, thumb: { header: 'bar', layout: 'sidebar-right', rules: true } },
];

/** Drawn fallbacks for the greeting-card styles (the list itself is CARD_STYLES in cards.ts). */
const GREETING_THUMBS: Partial<Record<CardStyle, ThumbSpec>> = {
  classic: { layout: 'card', header: 'none', border: 'double' },
  royal: { layout: 'card', header: 'none', border: 'ornate' },
  modern: { layout: 'single', header: 'bar' },
  minimal: { layout: 'card', header: 'none', border: 'thin' },
  floral: { layout: 'card', header: 'center', border: 'double' },
  festive: { layout: 'card', header: 'band', border: 'thick' },
  lace: { layout: 'card', header: 'none', border: 'ornate' },
  jharokha: { layout: 'card', header: 'center', border: 'thick' },
};

export function greetingOptions(format: CardFormat): TemplateOption<CardStyle>[] {
  const landscape = format === 'folded' || format === 'two';
  return CARD_STYLES.map((item) => ({
    value: item.id,
    label: item.label,
    hint: item.hint,
    premium: item.premium,
    thumb: { ...(GREETING_THUMBS[item.id] ?? { layout: 'card', header: 'none', border: 'ornate' }), landscape },
  }));
}

/** True when a picked value is a Plus design in its list. */
export function isPremiumOption<T extends string>(options: readonly TemplateOption<T>[], value: T) {
  return options.some((option) => option.value === value && option.premium);
}
