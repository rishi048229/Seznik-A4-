import { ChevronRight, CreditCard, FileText, Heart, House, Megaphone, QrCode, Receipt, Ribbon, Store, Tags, User, Wallet, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

import { PageHead } from '~/components/ui';
import { SectionTemplates } from '~/components/SectionTemplates';
import { Rise } from '~/components/studio/SectionCard';

type HubTool = { icon: LucideIcon; title: string; hint: string; to: string };

function HubTile({ tool }: { tool: HubTool }) {
  return (
    <Link to={tool.to} className="hub-tile" aria-label={`${tool.title}. ${tool.hint}`}>
      <span className="hub-tile-icon">
        <tool.icon size={26} strokeWidth={1.9} />
      </span>
      <span className="grow">
        <b>{tool.title}</b>
        <span className="small muted">{tool.hint}</span>
      </span>
      <ChevronRight size={20} />
    </Link>
  );
}

const OFFICE_GROUPS: { title: string; tools: HubTool[] }[] = [
  {
    title: 'Money & staff',
    tools: [
      { icon: House, title: 'Rent receipts', hint: 'One per month, 2 or 3 to a page, for HRA', to: '/office/rent-receipt' },
      { icon: Wallet, title: 'Salary slip', hint: 'Earnings, deductions and net pay in words', to: '/office/salary-slip' },
      { icon: FileText, title: 'Quotation / estimate', hint: 'Uses your bill book and business details', to: '/bills?type=estimate' },
    ],
  },
  {
    title: 'Print and hand out',
    tools: [
      { icon: Ribbon, title: 'Certificate', hint: 'Appreciation, participation, completion', to: '/office/certificate' },
      { icon: CreditCard, title: 'Visiting cards', hint: '10 cards on one A4, with crop marks and UPI QR', to: '/office/visiting-card' },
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

/** The app's Office forms screen (src/app/office/index.tsx). */
export function OfficeHub() {
  return (
    <>
      <PageHead eyebrow="Work" title="Office forms" caption="Everyday office paperwork, filled in here and printed in black and white." />
      <div className="hub">
        {OFFICE_GROUPS.map((group, index) => (
          <Rise key={group.title} delay={index * 0.06} className="hub-group">
            <p className="me-section-label">{group.title}</p>
            {group.tools.map((tool) => (
              <HubTile key={tool.title} tool={tool} />
            ))}
          </Rise>
        ))}
      </div>
      <SectionTemplates categories={['Certificates', 'Letterheads & office', 'Forms & registers', 'Notices & orders']} title="Office templates" />
    </>
  );
}

const SHOP_TOOLS: HubTool[] = [
  { icon: Tags, title: 'Price tags', hint: 'Shelf tags with MRP, % off and barcode', to: '/shop/price-tags' },
  { icon: Megaphone, title: 'Offer poster', hint: 'SALE, 50% OFF, Buy 1 Get 1', to: '/shop/signs?mode=offer' },
  { icon: Store, title: 'Shop signs', hint: 'Open, closed, no credit, in English and Hindi', to: '/shop/signs' },
  { icon: QrCode, title: 'UPI pay standee', hint: 'Your QR for the counter, any UPI app', to: '/shop/upi' },
];

/** The app's Shop kit screen (src/app/shop/index.tsx). Also answers the old /shop-kit link. */
export function ShopHub() {
  return (
    <>
      <PageHead eyebrow="For your counter" title="Shop kit" caption="Price tags, signs, offers and a UPI QR, printed in a minute." />
      <div className="hub">
        <Rise className="hub-group">
          {SHOP_TOOLS.map((tool) => (
            <HubTile key={tool.title} tool={tool} />
          ))}
        </Rise>
        <Rise delay={0.08}>
          <HubTile tool={{ icon: Receipt, title: 'Need a bill?', hint: 'The GST bill maker makes tax invoices with your UPI QR.', to: '/bills' }} />
        </Rise>
      </div>
      <SectionTemplates categories={['Shop & offers']} title="Offer & menu templates" />
    </>
  );
}
