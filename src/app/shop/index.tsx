import { LABEL_PAPER } from '@/lib/paper-features';
import type { AppIconName } from '@/components/app-icon';
import { SectionTemplates } from '@/components/section-templates';
import { ToolPicker } from '@/components/tool-picker';

type Tool = { icon: AppIconName; title: string; hint: string; href: string };

const TOOLS: Tool[] = [
  { icon: 'pricetags', title: 'Price tags', hint: 'Shelf tags with MRP, % off and barcode', href: '/shop/price-tags' },
  { icon: 'megaphone', title: 'Offer poster', hint: 'SALE, 50% OFF, Buy 1 Get 1', href: '/shop/signs?mode=offer' },
  { icon: 'storefront', title: 'Shop signs', hint: 'Open, closed, no credit, in English and Hindi', href: '/shop/signs' },
  { icon: 'qr-code', title: 'UPI pay standee', hint: 'Your QR for the counter, any UPI app', href: '/shop/upi' },
  { icon: 'receipt', title: 'GST bills', hint: 'Tax invoices with your UPI QR', href: '/bills' },
  ...(LABEL_PAPER ? [{ icon: 'pricetag' as const, title: 'Labels', hint: 'Product and address labels on A4', href: '/labels' }] : []),
];
const ITEMS = TOOLS.map((t) => ({ ...t, group: 'tools' }));

export default function ShopKitScreen() {
  return (
    <ToolPicker
      title="Shop kit"
      eyebrow="For your counter"
      tabs={[
        { id: 'tools', title: 'Make and print' },
        { id: 'templates', title: 'Offers & menus', render: () => <SectionTemplates categories={['Shop & offers']} title="Offer & menu templates" /> },
      ]}
      items={ITEMS}
      picks={['/shop/price-tags', '/bills', '/shop/upi', '/shop/signs?mode=offer']}
      searchHint="Search shop tools"
    />
  );
}
