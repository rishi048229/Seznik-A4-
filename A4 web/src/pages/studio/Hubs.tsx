import { FileText, Heart, Megaphone, QrCode, Receipt, Ribbon, Store, Tags, User, type LucideIcon, RentReceipt, DocRupee, VisitingCard } from '~/components/icons/glyph';

import { SectionTemplates } from '~/components/SectionTemplates';
import { ToolPicker } from '~/components/ToolPicker';

type HubTool = { icon: LucideIcon; title: string; hint: string; to: string };

const OFFICE_GROUPS: { title: string; tools: HubTool[] }[] = [
  {
    title: 'Money & staff',
    tools: [
      { icon: RentReceipt, title: 'Rent receipts', hint: 'One per month, 2 or 3 to a page, for HRA', to: '/office/rent-receipt' },
      { icon: DocRupee, title: 'Salary slip', hint: 'Earnings, deductions and net pay in words', to: '/office/salary-slip' },
      { icon: FileText, title: 'Quotation / estimate', hint: 'Uses your bill book and business details', to: '/bills?type=estimate' },
    ],
  },
  {
    title: 'Print and hand out',
    tools: [
      { icon: Ribbon, title: 'Certificate', hint: 'Appreciation, participation, completion', to: '/office/certificate' },
      { icon: VisitingCard, title: 'Visiting cards', hint: '10 cards on one A4, with crop marks and UPI QR', to: '/office/visiting-card' },
    ],
  },
  {
    title: 'For you',
    tools: [
      { icon: User, title: 'Resume', hint: 'One clean page, six designs', to: '/resume' },
      { icon: Heart, title: 'Marriage biodata', hint: 'English, Hindi or both, with photo', to: '/biodata' },
    ],
  },
];

const OFFICE = OFFICE_GROUPS.flatMap((g) => g.tools.map(({ to, ...t }) => ({ ...t, href: to, group: 'forms' })));

/** The app's Office forms screen (src/app/office/index.tsx). */
export function OfficeHub() {
  return (
    <ToolPicker
      eyebrow="Work"
      title="Office forms"
      tabs={[
        { id: 'forms', title: 'Fill a form' },
        { id: 'templates', title: 'Templates', render: () => <SectionTemplates categories={['Certificates', 'Letterheads & office', 'Forms & registers', 'Notices & orders']} title="Office templates" /> },
      ]}
      items={OFFICE}
      picks={['/office/certificate', '/office/salary-slip', '/office/rent-receipt', '/resume']}
      searchHint="Search office forms"
    />
  );
}

const SHOP_TOOLS: HubTool[] = [
  { icon: Tags, title: 'Price tags', hint: 'Shelf tags with MRP, % off and barcode', to: '/shop/price-tags' },
  { icon: Megaphone, title: 'Offer poster', hint: 'SALE, 50% OFF, Buy 1 Get 1', to: '/shop/signs?mode=offer' },
  { icon: Store, title: 'Shop signs', hint: 'Open, closed, no credit, in English and Hindi', to: '/shop/signs' },
  { icon: QrCode, title: 'UPI pay standee', hint: 'Your QR for the counter, any UPI app', to: '/shop/upi' },
  { icon: Receipt, title: 'GST bills', hint: 'Tax invoices with your UPI QR', to: '/bills' },
];
const SHOP = SHOP_TOOLS.map(({ to, ...t }) => ({ ...t, href: to, group: 'tools' }));

/** The app's Shop kit screen (src/app/shop/index.tsx). Also answers the old /shop-kit link. */
export function ShopHub() {
  return (
    <ToolPicker
      eyebrow="For your counter"
      title="Shop kit"
      tabs={[
        { id: 'tools', title: 'Make and print' },
        { id: 'templates', title: 'Offers & menus', render: () => <SectionTemplates categories={['Shop & offers']} title="Offer & menu templates" /> },
      ]}
      items={SHOP}
      picks={['/shop/price-tags', '/bills', '/shop/upi', '/shop/signs?mode=offer']}
      searchHint="Search shop tools"
    />
  );
}
