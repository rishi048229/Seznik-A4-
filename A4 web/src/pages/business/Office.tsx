import { Award, Building2, CalendarDays, Contact, CreditCard, FileText, Globe, Palette, User, Users, Wallet } from '~/components/icons/glyph';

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
import { ClearFormButton, Field, FieldRow, RepeatRows } from '~/components/form';
import { rememberedDesign } from '@/lib/canvas/plan';
import { DesignPicker } from '~/components/DesignPicker';
import { useAccountUser } from '~/lib/sync/status';
import { EditorPage, Group, Segmented, TextField, Toggle, useStoredState } from '~/components/ui';
import { anyFilled } from '@/lib/forms/fields';

import './business.css';
import { num, readBusiness } from './shared';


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
      back="/workspace"
      html={html}
      fileName={`${card.name.trim() || card.business.trim() || 'Visiting'} cards`}
      kind="card"
      canPrint={Boolean(card.name.trim() || card.business.trim())}
      whyNot="Type your name or your business name to print."
      fit={{ selector: '.card', message: 'Part of the card is cut off. Shorten the address or business name, or pick another design.' }}>
      <Group title="You & your business" icon={<User />} hint="Your name or your business name is enough." done={anyFilled(card.name, card.business)}>
        <FieldRow>
          <Field label="Your name" value={card.name} onChange={set('name')} kind="name" placeholder="Rahul Sharma" />
          <Field label="Title" value={card.title} onChange={set('title')} placeholder="Proprietor" />
        </FieldRow>
        <Field label="Business name" value={card.business} onChange={set('business')} kind="name" placeholder="Sharma Electronics" />
      </Group>
      <Group title="Contact" icon={<Contact />} hint="Filled from your business details the first time." done={anyFilled(card.phone, card.email)}>
        <FieldRow>
          <Field label="Phone" kind="phone" value={card.phone} onChange={set('phone')} />
          <Field label="Email" kind="email" value={card.email} onChange={set('email')} placeholder="rahul@sharmaelectronics.in" />
        </FieldRow>
        <Field label="Address" value={card.address} onChange={set('address')} kind="multiline" rows={2} placeholder="Shop 4, MG Road, Pune 411001" hint="Keep it short so it fits the card." />
      </Group>
      <Group title="Website" icon={<Globe />} hint="Optional." optional={{ addLabel: 'Add a website', filled: anyFilled(card.website) }}>
        <Field label="Website" kind="url" value={card.website} onChange={set('website')} />
      </Group>
      <Group title="Design & UPI QR" icon={<Palette />} done>
        <DesignPicker kind="card" value={card.layout} onChange={(layout) => setCard((current) => ({ ...current, layout }))} options={CARD_OPTIONS} />
        <Toggle label="UPI pay QR on the card" checked={card.showQr} onChange={(showQr) => setCard((current) => ({ ...current, showQr }))} />
        {card.showQr ? (
          <>
            {hasQr ? null : <p className="caption">This design has no room for a QR. Pick Classic, Bold, Header or Minimal.</p>}
            <Field
              label="UPI ID"
              kind="upi"
              required
              value={card.upiId}
              onChange={(v) => setCard((current) => ({ ...current, upiId: v }))}
              placeholder="ramstores@okaxis"
              validate={(value) => (isValidUpiId(value) ? undefined : 'A UPI ID looks like name@bank.')}
            />
          </>
        ) : null}
      </Group>
      <ClearFormButton what="visiting card" onClear={() => setCard(cardDefaults())} />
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
  const [lastTemplate, setTemplate] = useStoredState<RentTemplate>('office.rent.template', 'classic');
  const template = rememberedDesign(RENT_OPTIONS, lastTemplate, 'classic', useAccountUser()?.plan);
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
      back="/workspace"
      html={html}
      fileName={`Rent receipts ${form.tenant.trim()}`.trim()}
      kind="receipt"
      official="record"
      canPrint={amount > 0}
      whyNot="Type the monthly rent to print.">
      <Group title="Tenant & landlord" icon={<Users />} hint="Names exactly as on your HRA claim." done={anyFilled(form.tenant) && anyFilled(form.landlord)}>
        <FieldRow>
          <Field label="Tenant name" kind="name" required value={form.tenant} onChange={(tenant) => set({ tenant })} placeholder="Amit Verma" />
          <Field label="Landlord name" kind="name" required value={form.landlord} onChange={(landlord) => set({ landlord })} placeholder="Suresh Patil" />
        </FieldRow>
        <Field
          label="Landlord PAN"
          kind="pan"
          required={yearly > 100000}
          value={form.landlordPan}
          onChange={(landlordPan) => set({ landlordPan })}
          hint={yearly > 100000 ? 'Needed for HRA when yearly rent is above ₹1 lakh.' : 'Optional below ₹1 lakh a year.'}
        />
        <Field label="Rented house address" kind="multiline" rows={2} value={form.address} onChange={(address) => set({ address })} placeholder="Flat 302, Green Park Society, Baner, Pune 411045" />
      </Group>
      <Group title="Rent & months" icon={<CalendarDays />} hint="One receipt is made for every month in the range." done={amount > 0}>
        <Field
          label="Monthly rent"
          kind="currency"
          required
          value={form.rent}
          onChange={(rent) => set({ rent })}
          placeholder="15000"
          hint={amount ? `${rupees(amount)} a month · ${rupees(yearly)} a year` : undefined}
        />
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
      <Group title="Page & design" icon={<Palette />} done>
        <DesignPicker kind="rent" value={template} onChange={setTemplate} options={RENT_OPTIONS} />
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
      <ClearFormButton what="rent receipt" onClear={() => set({ tenant: '', landlord: '', landlordPan: '', address: '', rent: '' })} />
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
  const [lastTemplate, setTemplate] = useStoredState<SlipTemplate>('office.salary.template', 'classic');
  const template = rememberedDesign(SLIP_OPTIONS, lastTemplate, 'classic', useAccountUser()?.plan);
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
      back="/workspace"
      html={html}
      fileName={`Salary slip ${person.employee.trim()} ${month}`.replace(/\s+/g, ' ').trim()}
      kind="payslip"
      official="office"
      canPrint={Boolean(person.employee.trim()) && gross > 0 && net >= 0}
      whyNot={!person.employee.trim() ? 'Type the employee’s name to print.' : gross > 0 ? 'Deductions are more than the earnings. Fix them to print.' : 'Type at least one earning to print.'}>
      <Group title="Company & month" icon={<Building2 />} hint="Filled from your bill book business details." done={anyFilled(company.company)}>
        <DesignPicker kind="slip" value={template} onChange={setTemplate} options={SLIP_OPTIONS} />
        {template === 'twin' ? <p className="caption">Two half-page slips on one sheet: one for the employee, one for your file.</p> : null}
        <TextField label="Month" type="month" value={month} onChange={(value) => value && setMonth(value)} />
        <Field label="Company name" kind="name" required value={company.company} onChange={(value) => setCompany((current) => ({ ...current, company: value }))} placeholder="Sharma Traders Pvt Ltd" />
        <Field
          label="Company address"
          kind="multiline"
          rows={2}
          value={company.companyAddress}
          onChange={(value) => setCompany((current) => ({ ...current, companyAddress: value }))}
          placeholder="Plot 12, MIDC, Andheri East, Mumbai 400093"
        />
      </Group>
      <Group title="Employee" icon={<User />} hint="Who this slip is for." done={anyFilled(person.employee)}>
        <Field label="Name" kind="name" required value={person.employee} onChange={(employee) => setP({ employee })} placeholder="Neha Gupta" />
        <FieldRow>
          <Field label="Employee ID" value={person.employeeId} onChange={(employeeId) => setP({ employeeId })} placeholder="EMP-014" />
          <Field
            label="Days paid"
            kind="number"
            maxLength={2}
            value={person.daysPaid}
            onChange={(daysPaid) => setP({ daysPaid })}
            placeholder="30"
            validate={(value) => (Number(value) > 31 ? 'A month has at most 31 days.' : undefined)}
          />
        </FieldRow>
        <FieldRow>
          <Field label="Designation" value={person.designation} onChange={(designation) => setP({ designation })} placeholder="Accountant" />
          <Field label="Department" value={person.department} onChange={(department) => setP({ department })} placeholder="Accounts" />
        </FieldRow>
      </Group>
      <Group title="PAN & bank" icon={<CreditCard />} hint="Optional. Printed under the employee details." optional={{ addLabel: 'Add PAN and bank account', filled: anyFilled(person.pan, person.bank) }}>
        <FieldRow>
          <Field label="PAN" kind="pan" value={person.pan} onChange={(pan) => setP({ pan })} />
          <Field label="Bank account" value={person.bank} onChange={(bank) => setP({ bank })} placeholder="SBI ••••4521" />
        </FieldRow>
      </Group>
      <MoneyRows title="Earnings" noun="earning" rows={earnings} onChange={setEarnings} total={gross} totalLabel="Gross" />
      <MoneyRows title="Deductions" noun="deduction" rows={deductions} onChange={setDeductions} total={totalDeductions} totalLabel="Total deductions" />
      <Group title="Net pay" icon={<Wallet />} badge={rupees(net)} done={gross > 0 && net >= 0}>
        <div className="biz-sum">
          <div className="biz-total" style={{ borderTop: 0, paddingTop: 0, marginTop: 0 }}>
            Net pay <b>{rupees(net)}</b>
          </div>
        </div>
        {net < 0 ? (
          <p className="form-error" role="alert">
            Deductions are more than the earnings.
          </p>
        ) : null}
      </Group>
      <ClearFormButton
        what="salary slip"
        detail="The employee details and amounts will be emptied. The company stays."
        onClear={() => {
          setPerson({ employee: '', employeeId: '', designation: '', department: '', pan: '', bank: '', daysPaid: '' });
          setEarnings(toRows(DEFAULT_EARNINGS));
          setDeductions(toRows(DEFAULT_DEDUCTIONS));
        }}
      />
    </EditorPage>
  );
}

function MoneyRows({
  title,
  noun,
  rows,
  onChange,
  total,
  totalLabel,
}: {
  title: string;
  noun: string;
  rows: MoneyRow[];
  onChange: (rows: MoneyRow[]) => void;
  total: number;
  totalLabel: string;
}) {
  return (
    <Group title={title} icon={<FileText />} hint="Leave an amount empty to skip that line." badge={`${totalLabel} ${rupees(total)}`} done={total > 0}>
      <RepeatRows
        items={rows}
        onChange={onChange}
        keyOf={(_, index) => `${title}-${index}`}
        make={() => ({ label: '', amount: '' })}
        addLabel={`Add ${noun}`}
        noun={noun}
        max={10}
        compact
        renderRow={(row, index, update) => (
          <div className="biz-money-row">
            <Field label={`${title.replace(/s$/, '')} ${index + 1}`} value={row.label} onChange={(label) => update({ label })} placeholder="Name" />
            <Field label="Amount" kind="currency" value={row.amount} onChange={(amount) => update({ amount })} />
          </div>
        )}
      />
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
  const [lastTemplate, setTemplate] = useStoredState<CertificateTemplate>('office.certificate.template', 'classic');
  const template = rememberedDesign(CERTIFICATE_OPTIONS, lastTemplate, 'classic', useAccountUser()?.plan);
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
      back="/workspace"
      html={html}
      fileName={`Certificate ${form.recipient.trim()}`.trim()}
      kind="certificate">
      <Group title="Certificate" icon={<Award />} hint="Pick the kind; the wording below follows it." done>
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
        <DesignPicker kind="certificate" value={template} onChange={setTemplate} options={CERTIFICATE_OPTIONS} />
      </Group>
      <Group title="Recipient" icon={<User />} hint="Who it is for, and why." done={anyFilled(form.recipient)}>
        <Field label="Presented to" kind="name" required value={form.recipient} onChange={(recipient) => set({ recipient })} placeholder="Priya Sharma" />
        <Field
          label="For"
          kind="multiline"
          rows={2}
          value={form.forText}
          onChange={(forText) => set({ forText })}
          hint="Finish the sentence, e.g. for successfully completing the Tally course."
        />
        <Field label="Date" kind="date" value={form.date} onChange={(date) => set({ date })} placeholder="15 Aug 2026" action={{ label: 'Today', onClick: () => set({ date: formatDate(today()) }) }} />
      </Group>
      <Group title="Issued by & signatures" icon={<Building2 />} hint="Printed on top and under the signature lines." done={anyFilled(form.issuer)}>
        <Field label="Issued by" kind="name" value={form.issuer} onChange={(issuer) => set({ issuer })} placeholder="Sunrise Public School" />
        <FieldRow>
          <Field label="Left signature line" value={form.leftSigner} onChange={(leftSigner) => set({ leftSigner })} placeholder="Date" hint="Empty shows the date." />
          <Field label="Right signature line" value={form.rightSigner} onChange={(rightSigner) => set({ rightSigner })} placeholder="Signature" hint="e.g. Director" />
        </FieldRow>
      </Group>
      <ClearFormButton
        what="certificate"
        detail="The recipient and wording will be emptied. The issuer stays."
        onClear={() => set({ recipient: '', forText: FOR_TEXT[form.title] ?? '', date: formatDate(today()), leftSigner: '', rightSigner: '' })}
      />
    </EditorPage>
  );
}
