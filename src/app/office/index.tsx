import type { AppIconName } from '@/components/app-icon';
import { SectionTemplates } from '@/components/section-templates';
import { ToolPicker } from '@/components/tool-picker';

type Tool = { icon: AppIconName; title: string; hint: string; href: string };

const GROUPS: { title: string; tools: Tool[] }[] = [
  {
    title: 'Money & staff',
    tools: [
      { icon: 'rent', title: 'Rent receipts', hint: 'One per month, 2 or 3 to a page, for HRA', href: '/office/rent-receipt' },
      { icon: 'docRupee', title: 'Salary slip', hint: 'Earnings, deductions and net pay in words', href: '/office/salary-slip' },
      { icon: 'document-text', title: 'Quotation / estimate', hint: 'Uses your bill book items and business details', href: '/bills/edit?type=estimate' },
    ],
  },
  {
    title: 'Print and hand out',
    tools: [
      { icon: 'ribbon', title: 'Certificate', hint: 'Appreciation, participation, completion', href: '/office/certificate' },
      { icon: 'visitingCard', title: 'Visiting cards', hint: '10 cards on one A4, with crop marks and UPI QR', href: '/office/visiting-card' },
    ],
  },
  {
    title: 'For you',
    tools: [
      { icon: 'docType', title: 'Resume', hint: 'One clean page, six designs', href: '/resume' },
      { icon: 'heartCare', title: 'Marriage biodata', hint: 'English, Hindi or both, with photo', href: '/biodata' },
    ],
  },
];

const ITEMS = GROUPS.flatMap((g) => g.tools.map((t) => ({ ...t, group: 'forms' })));

export default function OfficeFormsScreen() {
  return (
    <ToolPicker
      title="Office forms"
      eyebrow="Work"
      tabs={[
        { id: 'forms', title: 'Fill a form' },
        { id: 'templates', title: 'Templates', render: () => <SectionTemplates categories={['Certificates', 'Letterheads & office', 'Forms & registers', 'Notices & orders']} title="Office templates" /> },
      ]}
      items={ITEMS}
      picks={['/office/certificate', '/office/salary-slip', '/office/rent-receipt', '/resume']}
      searchHint="Search office forms"
    />
  );
}
