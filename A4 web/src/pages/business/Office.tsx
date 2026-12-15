import { Plus, X } from 'lucide-react';

import { formatDate, isValidUpiId, rupees, today } from '@/lib/bills/gst';
import {
  CERTIFICATE_TITLES,
  DEFAULT_DEDUCTIONS,
  DEFAULT_EARNINGS,
  cardLayoutHasQr,
  certificateHtml,
  currentMonth,
  monthRange,
  rentReceiptHtml,
  salarySlipHtml,
  shiftMonth,
  visitingCardsHtml,
  type CertificateTemplate,
  type RentReceiptInput,
  type RentTemplate,
  type SlipTemplate,
  type VisitingCardInput,
} from '@/lib/printables/office';
import { CARD_OPTIONS, CERTIFICATE_OPTIONS, RENT_OPTIONS, SLIP_OPTIONS } from '@/lib/printables/template-options';
import { ChoiceGrid, EditorPage, Group, Segmented, TextField, Toggle, useStoredState } from '~/components/ui';

import './business.css';
import { FieldError, num, readBusiness } from './shared';

/** The phone's template pickers carry drawn thumbnails; the web shows name and hint. */
function designOptions<T extends string>(options: readonly { value: T; label: string; hint?: string; tag?: string }[]) {
  return options.map(({ value, label, hint, tag }) => ({ value, label, hint: tag ? `${hint ?? ''} · ${tag}` : hint }));
}

/* ---------- Visiting cards ---------- */

type CardText = Exclude<keyof VisitingCardInput, 'showQr' | 'layout'>;

function cardDefaults(): VisitingCardInput {
  const business = readBusiness();
  return {
    name: '',
    title: '',
    business: business.name,
    phone: business.phone,
    email: business.email,
    address: business.address.replaceAll('\n', ', '),
    website: '',
    upiId: business.upiId,
    showQr: Boolean(business.upiId),
    layout: 'classic',
  };
}

export function VisitingCard() {
  const [card, setCard] = useStoredState<VisitingCardInput>('office.visiting-card', cardDefaults());
  const set = (key: CardText) => (value: string) => setCard((current) => ({ ...current, [key]: value }));
  const hasQr = cardLayoutHasQr(card.layout);
  const upiOk = isValidUpiId(card.upiId.trim());
  const html = visitingCardsHtml({ ...card, showQr: card.showQr && upiOk });

  return (
    <EditorPage
      title="Visiting cards"
      caption="10 standard cards (90 × 50 mm) on one A4 sheet, with cut lines. Print on thick paper and cut."
      back="/studio"
      html={html}
      fileName={`${card.name.trim() || card.business.trim() || 'Visiting'} cards`}
      kind="card"
      canPrint={Boolean(card.name.trim() || card.business.trim())}>
      <Group title="Design">
        <ChoiceGrid value={card.layout} onChange={(layout) => setCard((current) => ({ ...current, layout }))} options={designOptions(CARD_OPTIONS)} />
      </Group>
      <Group title="On the card">
        <div className="row">
          <TextField label="Your name" value={card.name} onChange={set('name')} placeholder="Rahul Sharma" />
          <TextField label="Title" value={card.title} onChange={set('title')} placeholder="Proprietor" />
        </div>
        <TextField label="Business name" value={card.business} onChange={set('business')} placeholder="Sharma Electronics" />
        <div className="row">
          <TextField label="Phone" type="tel" value={card.phone} onChange={set('phone')} placeholder="+91 98xxx xxxxx" />
          <TextField label="Email" type="email" value={card.email} onChange={set('email')} placeholder="rahul@sharmaelectronics.in" />
        </div>
        <TextField label="Website" value={card.website} onChange={set('website')} placeholder="Optional" />
        <TextField label="Address" value={card.address} onChange={set('address')} multiline rows={2} placeholder="Shop 4, MG Road, Pune 411001" hint="keep it short so it fits" />
      </Group>
      <Group title="UPI pay QR">
        <Toggle label="UPI pay QR on the card" checked={card.showQr} onChange={(showQr) => setCard((current) => ({ ...current, showQr }))} />
        {card.showQr ? (
          <>
            {hasQr ? null : <p className="caption">This design has no room for a QR. Pick Classic, Bold, Header or Minimal.</p>}
            <div className="field">
              <TextField label="UPI ID" value={card.upiId} onChange={(v) => setCard((current) => ({ ...current, upiId: v.trim() }))} placeholder="ramstores@okaxis" />
              <FieldError>{card.upiId && !upiOk ? 'A UPI ID looks like name@bank' : undefined}</FieldError>
            </div>
          </>
        ) : null}
      </Group>
    </EditorPage>
  );
}

/* ---------- Rent receipts ---------- */

type RentMode = RentReceiptInput['mode'];
type RentForm = { tenant: string; landlord: string; landlordPan: string; address: string; rent: string; mode: RentMode; perPage: '2' | '3'; stampBox: boolean };

export function RentReceipt() {
  const [form, setForm] = useStoredState<RentForm>('office.rent', {
    tenant: '',
    landlord: '',
    landlordPan: '',
    address: '',
    rent: '',
    mode: 'Cash',
    perPage: '3',
    stampBox: true,
  });
  const [template, setTemplate] = useStoredState<RentTemplate>('office.rent.template', 'classic');
  const [start, setStart] = useStoredState('office.rent.start', currentMonth());
  const [end, setEnd] = useStoredState('office.rent.end', currentMonth());
  const set = (patch: Partial<RentForm>) => setForm((current) => ({ ...current, ...patch }));

  const amount = num(form.rent);
  const yearly = amount * 12;
  const months = monthRange(start, end);
  const pages = Math.ceil(months.length / Number(form.perPage));
  const html = rentReceiptHtml({
    tenant: form.tenant,
    landlord: form.landlord,
    landlordPan: form.landlordPan,
    address: form.address,
    rent: amount,
    start,
    end: end < start ? start : end,
    mode: form.mode,
    perPage: form.perPage === '2' ? 2 : 3,
    stampBox: form.stampBox,
    template,
  });

  function changeStart(next: string) {
    if (!next) return;
    setStart(next);
    if (next > end) setEnd(next);
  }
  function changeEnd(next: string) {
    if (!next) return;
    setEnd(next < start ? start : monthRange(start, next).length >= 24 ? shiftMonth(start, 23) : next);
  }

  return (
    <EditorPage
      title="Rent receipts"
      caption="One receipt for each month, ready for the landlord to sign. Useful for HRA claims."
      back="/studio"
      html={html}
      fileName={`Rent receipts ${form.tenant.trim()}`.trim()}
      kind="receipt"
      canPrint={amount > 0}>
      <Group title="Design">
        <ChoiceGrid value={template} onChange={setTemplate} options={designOptions(RENT_OPTIONS)} />
      </Group>
      <Group title="Tenant and landlord">
        <div className="row">
          <TextField label="Tenant name" value={form.tenant} onChange={(tenant) => set({ tenant })} placeholder="Amit Verma" />
          <TextField label="Landlord name" value={form.landlord} onChange={(landlord) => set({ landlord })} placeholder="Suresh Patil" />
        </div>
        <TextField
          label="Landlord PAN"
          value={form.landlordPan}
          onChange={(v) => set({ landlordPan: v.toUpperCase().slice(0, 10) })}
          placeholder="ABCDE1234F"
          hint={yearly > 100000 ? 'needed for HRA when yearly rent is above ₹1 lakh' : 'optional'}
        />
        <TextField label="Rented house address" value={form.address} onChange={(address) => set({ address })} multiline rows={2} placeholder="Flat 302, Green Park Society, Baner, Pune 411045" />
        <TextField
          label="Monthly rent (₹)"
          type="number"
          value={form.rent}
          onChange={(rent) => set({ rent })}
          placeholder="15000"
          hint={amount ? `${rupees(amount)} a month · ${rupees(yearly)} a year` : undefined}
        />
      </Group>
      <Group title="Months">
        <div className="row">
          <TextField label="From month" type="month" value={start} onChange={changeStart} />
          <TextField label="To month" type="month" value={end} onChange={changeEnd} />
        </div>
        <p className="caption">
          {months.length} receipt{months.length === 1 ? '' : 's'} on {pages} page{pages === 1 ? '' : 's'}. Up to 24 months at once.
        </p>
        <Segmented<RentMode>
          label="Paid by"
          value={form.mode}
          onChange={(mode) => set({ mode })}
          options={(['Cash', 'UPI', 'Bank transfer', 'Cheque'] as RentMode[]).map((value) => ({ value, label: value === 'Bank transfer' ? 'Bank' : value }))}
        />
      </Group>
      <Group title="Page">
        <Segmented<'2' | '3'>
          label="Receipts per page"
          value={form.perPage}
          onChange={(perPage) => set({ perPage })}
          options={[
            { value: '2', label: '2 per page (roomy)' },
            { value: '3', label: '3 per page (saves paper)' },
          ]}
        />
        <Toggle label="Revenue stamp box (cash rent above ₹5,000 a month)" checked={form.stampBox} onChange={(stampBox) => set({ stampBox })} />
      </Group>
    </EditorPage>
  );
}

/* ---------- Salary slip ---------- */

type MoneyRow = { label: string; amount: string };
const toRows = (labels: string[]): MoneyRow[] => labels.map((label) => ({ label, amount: '' }));

type Company = { company: string; companyAddress: string };
type Employee = { employee: string; employeeId: string; designation: string; department: string; pan: string; bank: string; daysPaid: string };

export function SalarySlip() {
  const [company, setCompany] = useStoredState<Company>('office.salary.company', (() => {
    const business = readBusiness();
    return { company: business.name, companyAddress: business.address };
  })());
  const [person, setPerson] = useStoredState<Employee>('office.salary.employee', {
    employee: '',
    employeeId: '',
    designation: '',
    department: '',
    pan: '',
    bank: '',
    daysPaid: '',
  });
  const [earnings, setEarnings] = useStoredState<MoneyRow[]>('office.salary.earnings', toRows(DEFAULT_EARNINGS));
  const [deductions, setDeductions] = useStoredState<MoneyRow[]>('office.salary.deductions', toRows(DEFAULT_DEDUCTIONS));
  const [month, setMonth] = useStoredState('office.salary.month', shiftMonth(currentMonth(), -1));
  const [template, setTemplate] = useStoredState<SlipTemplate>('office.salary.template', 'classic');
  const setP = (patch: Partial<Employee>) => setPerson((current) => ({ ...current, ...patch }));

  const gross = earnings.reduce((sum, row) => sum + num(row.amount), 0);
  const totalDeductions = deductions.reduce((sum, row) => sum + num(row.amount), 0);
  const net = gross - totalDeductions;
  const html = salarySlipHtml({
    ...company,
    ...person,
    month,
    earnings: earnings.map((row) => ({ label: row.label, amount: num(row.amount) })),
    deductions: deductions.map((row) => ({ label: row.label, amount: num(row.amount) })),
    template,
  });

  return (
    <EditorPage
      title="Salary slip"
      caption="A monthly pay slip with earnings, deductions and net pay in words."
      back="/studio"
      html={html}
      fileName={`Salary slip ${person.employee.trim()} ${month}`.replace(/\s+/g, ' ').trim()}
      kind="payslip"
      canPrint={Boolean(person.employee.trim()) && gross > 0 && net >= 0}>
      <Group title="Design">
        <ChoiceGrid value={template} onChange={setTemplate} options={designOptions(SLIP_OPTIONS)} />
        {template === 'twin' ? <p className="caption">Two half-page slips on one sheet: one for the employee, one for your file.</p> : null}
      </Group>
      <Group title="Company">
        <TextField label="Month" type="month" value={month} onChange={(value) => value && setMonth(value)} />
        <TextField label="Company name" value={company.company} onChange={(value) => setCompany((current) => ({ ...current, company: value }))} placeholder="Sharma Traders Pvt Ltd" />
        <TextField
          label="Company address"
          value={company.companyAddress}
          onChange={(value) => setCompany((current) => ({ ...current, companyAddress: value }))}
          multiline
          rows={2}
          placeholder="Plot 12, MIDC, Andheri East, Mumbai 400093"
        />
      </Group>
      <Group title="Employee">
        <TextField label="Name" value={person.employee} onChange={(employee) => setP({ employee })} placeholder="Neha Gupta" />
        <div className="row">
          <TextField label="Employee ID" value={person.employeeId} onChange={(employeeId) => setP({ employeeId })} placeholder="EMP-014" />
          <TextField label="Days paid" type="number" value={person.daysPaid} onChange={(daysPaid) => setP({ daysPaid })} placeholder="30" />
        </div>
        <div className="row">
          <TextField label="Designation" value={person.designation} onChange={(designation) => setP({ designation })} placeholder="Accountant" />
          <TextField label="Department" value={person.department} onChange={(department) => setP({ department })} placeholder="Accounts" />
        </div>
        <div className="row">
          <TextField label="PAN" value={person.pan} onChange={(v) => setP({ pan: v.toUpperCase().slice(0, 10) })} placeholder="Optional" />
          <TextField label="Bank account" value={person.bank} onChange={(bank) => setP({ bank })} placeholder="SBI ••••4521" hint="optional" />
        </div>
      </Group>
      <MoneyRows title="Earnings" rows={earnings} onChange={setEarnings} total={gross} totalLabel="Gross" />
      <MoneyRows title="Deductions" rows={deductions} onChange={setDeductions} total={totalDeductions} totalLabel="Total deductions" />
      <Group>
        <div className="biz-sum">
          <div className="biz-total" style={{ borderTop: 0, paddingTop: 0, marginTop: 0 }}>
            Net pay <b>{rupees(net)}</b>
          </div>
        </div>
        {net < 0 ? <p className="biz-error">Deductions are more than the earnings.</p> : null}
      </Group>
    </EditorPage>
  );
}

function MoneyRows({
  title,
  rows,
  onChange,
  total,
  totalLabel,
}: {
  title: string;
  rows: MoneyRow[];
  onChange: (rows: MoneyRow[]) => void;
  total: number;
  totalLabel: string;
}) {
  const update = (index: number, patch: Partial<MoneyRow>) => onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  return (
    <Group title={title}>
      {rows.map((row, index) => (
        <div className="biz-money-row" key={index}>
          <input className="input" value={row.label} placeholder="Name" aria-label={`${title} name`} onChange={(event) => update(index, { label: event.target.value })} />
          <input
            className="input"
            inputMode="decimal"
            value={row.amount}
            placeholder="₹ 0"
            aria-label={`${row.label || title} amount`}
            onChange={(event) => update(index, { amount: event.target.value })}
          />
          <button type="button" className="biz-remove" aria-label={`Remove ${row.label || 'row'}`} onClick={() => onChange(rows.filter((_, i) => i !== index))}>
            <X size={18} />
          </button>
        </div>
      ))}
      <button type="button" className="btn btn-ghost btn-sm" style={{ justifySelf: 'start' }} onClick={() => onChange([...rows, { label: '', amount: '' }])}>
        <Plus size={16} /> Add {title.toLowerCase().replace(/s$/, '')}
      </button>
      <div className="biz-sum">
        <div>
          {totalLabel} <b>{rupees(total)}</b>
        </div>
      </div>
    </Group>
  );
}

/* ---------- Certificate ---------- */

const FOR_TEXT: Record<string, string> = {
  Appreciation: 'in recognition of outstanding dedication and valuable contribution.',
  Participation: 'for taking part in ',
  Achievement: 'for securing ',
  Completion: 'for successfully completing ',
  Excellence: 'for excellent performance in ',
  Merit: 'for meritorious performance in ',
};

type CertForm = { title: string; recipient: string; forText: string; date: string; issuer: string; leftSigner: string; rightSigner: string };

export function Certificate() {
  const [form, setForm] = useStoredState<CertForm>('office.certificate', {
    title: 'Appreciation',
    recipient: '',
    forText: FOR_TEXT.Appreciation,
    date: formatDate(today()),
    issuer: readBusiness().name,
    leftSigner: '',
    rightSigner: '',
  });
  const [template, setTemplate] = useStoredState<CertificateTemplate>('office.certificate.template', 'classic');
  const set = (patch: Partial<CertForm>) => setForm((current) => ({ ...current, ...patch }));

  function chooseTitle(next: string) {
    // Swap in the new starter text only if the old one was never edited.
    setForm((current) => ({
      ...current,
      title: next,
      forText: !current.forText.trim() || current.forText === FOR_TEXT[current.title] ? (FOR_TEXT[next] ?? '') : current.forText,
    }));
  }

  const html = certificateHtml({ ...form, template });

  return (
    <EditorPage
      title="Certificate"
      caption="A landscape certificate on one A4 sheet, in six designs."
      back="/studio"
      html={html}
      fileName={`Certificate ${form.recipient.trim()}`.trim()}
      kind="certificate">
      <Group title="Design">
        <ChoiceGrid value={template} onChange={setTemplate} options={designOptions(CERTIFICATE_OPTIONS)} />
      </Group>
      <Group title="Certificate">
        <div className="field">
          <span>Certificate of</span>
          <div className="biz-chips">
            {CERTIFICATE_TITLES.map((title) => (
              <button key={title} type="button" aria-pressed={form.title === title} onClick={() => chooseTitle(title)}>
                {title}
              </button>
            ))}
          </div>
        </div>
        <TextField label="Presented to" value={form.recipient} onChange={(recipient) => set({ recipient })} placeholder="Priya Sharma" />
        <TextField
          label="For"
          value={form.forText}
          onChange={(forText) => set({ forText })}
          multiline
          rows={2}
          hint="finish the sentence, e.g. for successfully completing the Tally course"
        />
        <TextField label="Date" value={form.date} onChange={(date) => set({ date })} placeholder="15 Aug 2026" />
      </Group>
      <Group title="Issued by">
        <TextField label="Issued by" value={form.issuer} onChange={(issuer) => set({ issuer })} placeholder="Sunrise Public School" hint="printed on top" />
        <div className="row">
          <TextField label="Left signature line" value={form.leftSigner} onChange={(leftSigner) => set({ leftSigner })} placeholder="Date" hint="e.g. Principal" />
          <TextField label="Right signature line" value={form.rightSigner} onChange={(rightSigner) => set({ rightSigner })} placeholder="Signature" hint="e.g. Director" />
        </div>
      </Group>
    </EditorPage>
  );
}
