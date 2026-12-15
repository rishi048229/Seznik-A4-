import type { TemplateOption } from '@/components/template-picker';
import type { BillTemplate } from '@/lib/bills/types';
import type { CardLayout, CertificateTemplate, RentTemplate, SlipTemplate } from '@/lib/printables/office';

/* Picker entries (name, hint and a drawn thumbnail) for office forms and bills. */

export const RENT_OPTIONS: TemplateOption<RentTemplate>[] = [
  { value: 'classic', label: 'Classic', hint: 'Plain and clear', thumb: { header: 'left', layout: 'single', border: 'thin' } },
  { value: 'modern', label: 'Modern', hint: 'Black header', thumb: { header: 'bar', layout: 'two-col', border: 'thin' } },
  { value: 'boxed', label: 'Form', hint: 'Filled-in boxes', thumb: { header: 'center', layout: 'table', border: 'thick' } },
  { value: 'counterfoil', label: 'Counterfoil', hint: 'Stub to keep', thumb: { header: 'left', layout: 'sidebar-left', border: 'thin' } },
  { value: 'elegant', label: 'Elegant', hint: 'Serif, framed', thumb: { header: 'center', layout: 'single', border: 'double' } },
  { value: 'minimal', label: 'Minimal', hint: 'Light lines', thumb: { header: 'left', layout: 'single', rules: true } },
];

export const SLIP_OPTIONS: TemplateOption<SlipTemplate>[] = [
  { value: 'classic', label: 'Classic', hint: 'Black title bar', thumb: { header: 'center', layout: 'table', border: 'thin' } },
  { value: 'modern', label: 'Modern', hint: 'Two columns', thumb: { header: 'left', layout: 'two-col', rules: true } },
  { value: 'boxed', label: 'Register', hint: 'Every cell ruled', thumb: { header: 'band', layout: 'table', border: 'thick' } },
  { value: 'elegant', label: 'Elegant', hint: 'Serif, framed', thumb: { header: 'center', layout: 'table', border: 'double' } },
  { value: 'minimal', label: 'Minimal', hint: 'No frame', thumb: { header: 'center', layout: 'table' } },
  { value: 'twin', label: '2 copies', hint: 'Employee + office', tag: 'Saves paper', thumb: { header: 'center', layout: 'fold', border: 'thin' } },
];

export const CERTIFICATE_OPTIONS: TemplateOption<CertificateTemplate>[] = [
  { value: 'classic', label: 'Classic', hint: 'Double border', thumb: { landscape: true, layout: 'card', header: 'none', border: 'double' } },
  { value: 'ornate', label: 'Ornate', hint: 'Diamond border', thumb: { landscape: true, layout: 'card', header: 'none', border: 'ornate' } },
  { value: 'royal', label: 'Royal', hint: 'Ribbon seal', thumb: { landscape: true, layout: 'card', header: 'center', border: 'thick' } },
  { value: 'modern', label: 'Modern', hint: 'Black side band', thumb: { landscape: true, layout: 'sidebar-left', header: 'none' } },
  { value: 'corners', label: 'Corners', hint: 'Bold triangles', thumb: { landscape: true, layout: 'card', header: 'bar', border: 'thin' } },
  { value: 'minimal', label: 'Minimal', hint: 'Lots of white', thumb: { landscape: true, layout: 'letter', header: 'none', border: 'thin' } },
];

export const CARD_OPTIONS: TemplateOption<CardLayout>[] = [
  { value: 'classic', label: 'Classic', hint: 'Name on top', thumb: { landscape: true, layout: 'two-col', header: 'left' } },
  { value: 'centered', label: 'Centred', hint: 'No QR', thumb: { landscape: true, layout: 'card', header: 'none' } },
  { value: 'bold', label: 'Bold', hint: 'Black band', thumb: { landscape: true, layout: 'sidebar-left', header: 'none' } },
  { value: 'header', label: 'Header', hint: 'Black top strip', thumb: { landscape: true, layout: 'single', header: 'bar' } },
  { value: 'monogram', label: 'Monogram', hint: 'Initials ring', thumb: { landscape: true, layout: 'single', header: 'left', photo: 'left' } },
  { value: 'minimal', label: 'Minimal', hint: 'Light and airy', thumb: { landscape: true, layout: 'letter', header: 'none' } },
];

export const BILL_OPTIONS: TemplateOption<BillTemplate>[] = [
  { value: 'classic', label: 'Classic', hint: 'Black title bar', thumb: { header: 'bar', layout: 'table', border: 'thin' } },
  { value: 'modern', label: 'Modern', hint: 'Bold, open', thumb: { header: 'left', layout: 'table', rules: true } },
  { value: 'billbook', label: 'Bill book', hint: 'Ruled grid', thumb: { header: 'center', layout: 'table', border: 'thick' } },
  { value: 'elegant', label: 'Elegant', hint: 'Serif, framed', thumb: { header: 'center', layout: 'table', border: 'double' } },
  { value: 'minimal', label: 'Minimal', hint: 'Light lines', thumb: { header: 'left', layout: 'table' } },
  { value: 'compact', label: 'Compact', hint: 'Fits more items', thumb: { header: 'band', layout: 'table', border: 'thin' } },
];
