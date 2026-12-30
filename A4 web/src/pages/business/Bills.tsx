import { Building2, Calculator, Copy, FilePlus2, Package, Receipt, Save, Trash2, User, Wallet } from '~/components/icons/glyph';
import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';

import { billHtml, billTitle, type CopyLabel } from '@/lib/bills/bill-html';
import {
  GST_RATES,
  UNITS,
  billNumber,
  billTotals,
  financialYear,
  formatDate,
  gstinState,
  isValidGstin,
  isValidUpiId,
  lineTotals,
  money,
  rupees,
  today,
} from '@/lib/bills/gst';
import type { Bill, BillLine, BillStatus, BillTemplate, BillType, BusinessProfile } from '@/lib/bills/types';
import { BILL_OPTIONS } from '@/lib/printables/template-options';
import { FreePlanNote } from '~/components/studio/FreePlanNote';
import { Field, FieldRow, NumberField, NumberInput, RepeatRows } from '~/components/form';
import { DesignPicker } from '~/components/DesignPicker';
import { EditorPage, Group, Segmented, TextField, Toggle, useStoredState, useToast } from '~/components/ui';
import { anyFilled } from '@/lib/forms/fields';

import './business.css';
import { BUSINESS_KEY, EMPTY_PROFILE, Fold, SelectField, StateSelect, newId } from './shared';
import { confirm } from '~/lib/dialog';

const EMPTY_LINE: BillLine = { name: '', hsn: '', qty: 1, unit: 'pcs', rate: 0, discount: 0, gstRate: 18 };

/** The time a bill is saved at. Read here, outside the component, so rendering stays pure. */
const timestamp = () => Date.now();

function blankBill(type: BillType): Bill {
  const now = Date.now();
  return {
    id: newId('b'),
    type,
    number: '',
    date: today(),
    customer: { name: '', phone: '', gstin: '', address: '', state: '' },
    placeOfSupply: '',
    lines: [{ ...EMPTY_LINE }],
    taxIncluded: false,
    notes: '',
    status: 'unpaid',
    paid: 0,
    createdAt: now,
    updatedAt: now,
  };
}

type CopyChoice = '1' | '2' | '3';
const COPIES: Record<CopyChoice, CopyLabel[]> = {
  '1': ['original'],
  '2': ['original', 'duplicate'],
  '3': ['original', 'duplicate', 'triplicate'],
};

const TYPE_OPTIONS: { value: BillType; label: string; hint: string }[] = [
  { value: 'tax', label: 'Tax invoice', hint: 'With GST' },
  { value: 'supply', label: 'Bill of supply', hint: 'No GST' },
  { value: 'estimate', label: 'Estimate', hint: 'Quotation' },
];

const STATUS_LABEL: Record<BillStatus, string> = { unpaid: 'Not paid', partial: 'Part paid', paid: 'Paid' };

export function Bills() {
  const [profile, setProfile] = useStoredState<BusinessProfile>(BUSINESS_KEY, EMPTY_PROFILE);
  const [bill, setBill] = useStoredState<Bill>('bills.draft', blankBill(profile.composition ? 'supply' : 'tax'));
  const [saved, setSaved] = useStoredState<Bill[]>('bills.saved', []);
  const [copies, setCopies] = useStoredState<CopyChoice>('bills.copies', '1');
  const [withQr, setWithQr] = useStoredState<boolean>('bills.qr', true);
  const [toast, showToast] = useToast();
  const [params, setParams] = useSearchParams();
  const wantEstimate = params.get('type') === 'estimate';
  // AI apps (Seznik MCP) link here as /bills?bill=<id>: open that saved bill once it is on this device
  // (it may arrive a moment later through cloud sync), then drop the parameter.
  const wantBill = (params.get('bill') ?? '').replace(/^bill:/, '');

  useEffect(() => {
    if (!wantBill) return;
    const found = saved.find((item) => item.id === wantBill);
    if (!found) return;
    setBill(found);
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete('bill');
        return next;
      },
      { replace: true },
    );
  }, [wantBill, saved, setBill, setParams]);

  // Office forms' "Quotation / estimate" opens a fresh estimate (the app's /bills/edit?type=estimate).
  useEffect(() => {
    if (wantEstimate) setBill((previous) => (previous.type === 'estimate' ? previous : blankBill('estimate')));
  }, [wantEstimate, setBill]);

  const isNew = !saved.some((item) => item.id === bill.id);
  const taxed = bill.type !== 'supply';
  const fy = financialYear(bill.date || today());
  const suggestedNumber =
    bill.type === 'estimate'
      ? // From the highest number used, not the count: after a delete the count would hand out a number again.
        billNumber('EST', fy, Math.max(0, ...saved.filter((item) => item.type === 'estimate' && item.number.includes(`/${fy}/`)).map((item) => Number.parseInt(item.number.split('/').pop() ?? '', 10) || 0)) + 1)
      : billNumber(profile.prefix, fy, (profile.counters[fy] ?? 0) + 1);

  const lines = bill.lines.filter((line) => line.name.trim() && line.qty > 0);
  const current: Bill = {
    ...bill,
    number: bill.number.trim() || suggestedNumber,
    placeOfSupply: bill.placeOfSupply || profile.state,
    lines,
  };
  const totals = billTotals(current, profile.state);
  const printable: Bill = { ...current, paid: bill.status === 'paid' ? totals.total : bill.status === 'partial' ? bill.paid : 0 };
  const template: BillTemplate = profile.billTemplate ?? 'classic';
  const html = billHtml(printable, profile, { copies: COPIES[copies], withQr, template });
  const fileName = `${billTitle(printable)} ${printable.number}${printable.customer.name ? ` ${printable.customer.name}` : ''}`;

  const setBiz = <K extends keyof BusinessProfile>(key: K, value: BusinessProfile[K]) => setProfile((previous) => ({ ...previous, [key]: value }));
  const patch = (next: Partial<Bill>) => setBill((previous) => ({ ...previous, ...next }));
  const patchCustomer = (next: Partial<Bill['customer']>) =>
    setBill((previous) => {
      const customer = { ...previous.customer, ...next };
      const fromGstin = next.gstin !== undefined ? gstinState(customer.gstin) : '';
      const state = next.state ?? (fromGstin || customer.state);
      return { ...previous, customer: { ...customer, state }, placeOfSupply: state || previous.placeOfSupply };
    });

  const customerGstinError = bill.customer.gstin && !isValidGstin(bill.customer.gstin) ? 'Check this GSTIN' : undefined;

  function save() {
    if (!lines.length) return showToast('Add an item with a name first');
    if (customerGstinError) return showToast('Fix the customer GSTIN or leave it empty');
    const record: Bill = { ...printable, updatedAt: timestamp() };
    setSaved((list) => [record, ...list.filter((item) => item.id !== record.id)]);
    if (isNew && record.type !== 'estimate') {
      const used = Number(record.number.split('/').pop()) || 0;
      setProfile((previous) => {
        const year = financialYear(record.date);
        const counter = Math.max(previous.counters[year] ?? 0, used || (previous.counters[year] ?? 0) + 1);
        return { ...previous, counters: { ...previous.counters, [year]: counter } };
      });
    }
    setBill(record);
    showToast(`Saved ${record.number}`);
  }

  /** Asks before another bill takes the place of one with unsaved work. */
  async function mayLeave() {
    const stored = saved.find((item) => item.id === bill.id);
    const changed = stored ? JSON.stringify(stored) !== JSON.stringify(bill) : lines.length > 0 || anyFilled(bill.customer.name, bill.notes);
    if (!changed) return true;
    return confirm({
      title: 'Leave this bill without saving?',
      message: 'What you typed in it since the last save will be lost.',
      confirmLabel: 'Leave it',
      cancelLabel: 'Keep working on it',
      tone: 'danger',
    });
  }

  async function startNew() {
    if (await mayLeave()) setBill(blankBill(profile.composition ? 'supply' : 'tax'));
  }

  async function openSaved(item: Bill) {
    if (item.id !== bill.id && (await mayLeave())) setBill(item);
  }

  async function duplicate(source: Bill) {
    if (!(await mayLeave())) return;
    setBill({
      ...blankBill(source.type),
      customer: source.customer,
      placeOfSupply: source.placeOfSupply,
      lines: source.lines.map((line) => ({ ...line })),
      taxIncluded: source.taxIncluded,
      notes: source.notes,
    });
    showToast('Copied into a new bill');
  }

  return (
    <EditorPage
      title="GST bills"
      caption="Tax invoices, bills of supply and estimates, with CGST/SGST or IGST worked out for you."
      back="/studio"
      html={html}
      fileName={fileName}
      kind="invoice"
      canPrint={lines.length > 0}
      whyNot="Add an item with a name to print.">
      <Fold
        title="Your business"
        summary={profile.name ? `${profile.name}${profile.gstin ? ` · ${profile.gstin}` : ''}` : 'Printed at the top of every bill.'}
        open={!profile.name}>
        <Field label="Business name" kind="name" required value={profile.name} onChange={(v) => setBiz('name', v)} placeholder="Sharma General Store" />
        <TextField label="Address" value={profile.address} onChange={(v) => setBiz('address', v)} placeholder="Shop no., street, city, PIN" multiline rows={2} />
        <FieldRow>
          <Field
            label="GSTIN"
            kind="gstin"
            value={profile.gstin}
            onChange={(gstin) => setProfile((previous) => ({ ...previous, gstin, state: gstinState(gstin) || previous.state }))}
            hint="Optional. The state fills itself in."
            validate={(value) => (isValidGstin(value) ? undefined : 'This GSTIN does not look right. Check each letter.')}
          />
          <StateSelect label="State" value={profile.state} onChange={(code) => setBiz('state', code)} />
        </FieldRow>
        <FieldRow>
          <Field label="Phone" kind="phone" value={profile.phone} onChange={(v) => setBiz('phone', v)} />
          <Field label="Email" kind="email" value={profile.email} onChange={(v) => setBiz('email', v)} />
        </FieldRow>
        <Field
          label="UPI ID"
          kind="upi"
          value={profile.upiId}
          onChange={(v) => setBiz('upiId', v)}
          placeholder="yourshop@okaxis"
          hint="Adds a pay-by-UPI QR for the exact amount."
          validate={(value) => (isValidUpiId(value) ? undefined : 'A UPI ID looks like name@bank.')}
        />
        <FieldRow three>
          <Field label="Bank name" kind="name" value={profile.bankName} onChange={(v) => setBiz('bankName', v)} placeholder="Optional" />
          <Field label="Account no." kind="number" maxLength={18} value={profile.accountNo} onChange={(v) => setBiz('accountNo', v)} />
          <Field label="IFSC" kind="ifsc" value={profile.ifsc} onChange={(v) => setBiz('ifsc', v)} />
        </FieldRow>
        <TextField
          label="Bill number prefix"
          value={profile.prefix}
          onChange={(v) => setBiz('prefix', v.replace(/[^\w-]/g, '').toUpperCase().slice(0, 8))}
          hint={`bills go ${profile.prefix || 'INV'}/${fy}/001, 002… and restart each April`}
        />
        <Toggle label="Composition scheme (Bill of Supply, no GST)" checked={profile.composition} onChange={(v) => setBiz('composition', v)} />
        <TextField label="Terms printed on bills" value={profile.terms} onChange={(v) => setBiz('terms', v)} multiline rows={2} />
        <Link to="/bills/business" className="caption" style={{ color: 'var(--primary-text)', fontWeight: 600 }}>
          Open the full business page (signature, bill design) →
        </Link>
      </Fold>

      <Group title="Bill design" icon={<Receipt />} done>
        <DesignPicker kind="bill" value={template} onChange={(v) => setBiz('billTemplate', v)} options={BILL_OPTIONS} />
      </Group>

      <Group id="sec-bill" title={isNew ? 'New bill' : `Editing ${bill.number}`} icon={<Receipt />} hint="The kind of bill, its number and date." done>
        <Segmented
          value={bill.type}
          onChange={(type) => patch({ type, number: isNew ? '' : bill.number })}
          options={TYPE_OPTIONS.map(({ value, label }) => ({ value, label }))}
        />
        <div className="row">
          <TextField
            label={bill.type === 'estimate' ? 'Estimate no.' : 'Bill no.'}
            value={bill.number}
            onChange={(number) => patch({ number: number.toUpperCase() })}
            placeholder={suggestedNumber}
            hint={bill.number ? undefined : 'empty uses the next number'}
          />
          <TextField label="Date" type="date" value={bill.date} onChange={(date) => patch({ date })} />
        </div>
      </Group>

      <Group title="Customer" icon={<User />} hint="Who the bill is for. Leave empty for a cash sale." done={anyFilled(bill.customer.name)}>
        <FieldRow>
          <Field label="Name" kind="name" value={bill.customer.name} onChange={(name) => patchCustomer({ name, id: undefined })} placeholder="Cash customer" />
          <Field label="WhatsApp / phone" kind="phone" value={bill.customer.phone} onChange={(phone) => patchCustomer({ phone })} />
        </FieldRow>
        {taxed ? (
          <>
            <StateSelect label="Place of supply" value={bill.placeOfSupply} onChange={(placeOfSupply) => patch({ placeOfSupply })} empty="Same as your state" />
            {totals.interState ? <p className="caption">Another state: IGST instead of CGST + SGST.</p> : null}
          </>
        ) : null}
      </Group>

      <Group
        title="Business customer"
        icon={<Building2 />}
        hint="GSTIN and address, for B2B bills."
        optional={{ addLabel: 'Add customer GSTIN and address', filled: anyFilled(bill.customer.gstin, bill.customer.address) }}>
        {bill.type !== 'estimate' ? (
          <Field
            label="Customer GSTIN"
            kind="gstin"
            value={bill.customer.gstin}
            onChange={(gstin) => patchCustomer({ gstin })}
            validate={(value) => (isValidGstin(value) ? undefined : 'Check this GSTIN, or leave it empty.')}
          />
        ) : null}
        <Field label="Address" kind="multiline" rows={2} value={bill.customer.address} onChange={(address) => patchCustomer({ address })} placeholder="Building, street, city" />
      </Group>

      <Group title="Items" icon={<Package />} hint="Use the arrows to reorder, the copy button to repeat a line." badge={`${bill.lines.length} item${bill.lines.length === 1 ? '' : 's'}`} done={lines.length > 0}>
        {taxed ? <Toggle label="Prices include GST" checked={bill.taxIncluded} onChange={(taxIncluded) => patch({ taxIncluded })} /> : null}
        <RepeatRows
          items={bill.lines}
          onChange={(next) => patch({ lines: next })}
          keyOf={(_, index) => `line-${index}`}
          make={() => ({ ...EMPTY_LINE, gstRate: bill.lines.at(-1)?.gstRate ?? 18 })}
          duplicate={(line) => ({ ...line })}
          addLabel="Add another item"
          noun="item"
          min={1}
          max={60}
          renderRow={(line, index, update) => {
            const t = lineTotals(line, bill.taxIncluded, taxed);
            const rates: number[] = (GST_RATES as readonly number[]).includes(line.gstRate) ? [...GST_RATES] : [...GST_RATES, line.gstRate];
            return (
              <div className="biz-line">
                <div className="biz-line-head">
                  <span>Amount</span>
                  <span>
                    {taxed && t.tax > 0 ? `Tax ${money(t.tax)} · ` : ''}
                    <b>{rupees(t.amount)}</b>
                  </span>
                </div>
                <Field label={`Item ${index + 1}`} value={line.name} onChange={(name) => update({ name })} placeholder="Item or service, e.g. Basmati rice 5 kg" />
                <div className="biz-line-grid">
                  <NumberField label="Qty" value={line.qty} onChange={(qty) => update({ qty })} placeholder="0" />
                  <NumberField label={`Rate (₹/${line.unit})`} value={line.rate} onChange={(rate) => update({ rate })} placeholder="0" />
                  <NumberField label="Disc %" value={line.discount} max={100} onChange={(discount) => update({ discount })} placeholder="0" />
                  <SelectField
                    label="Unit"
                    value={line.unit}
                    onChange={(unit) => update({ unit })}
                    options={[...new Set([...UNITS, line.unit])].map((unit) => ({ value: unit, label: unit }))}
                  />
                </div>
                <div className="biz-line-grid-2">
                  {taxed ? (
                    <div className="field">
                      <span>GST</span>
                      <div className="biz-chips">
                        {rates.map((rate) => (
                          <button key={rate} type="button" aria-pressed={line.gstRate === rate} onClick={() => update({ gstRate: rate })}>
                            {rate}%
                          </button>
                        ))}
                        <NumberInput
                          className="input"
                          style={{ width: 84, minHeight: 34, padding: '4px 10px' }}
                          placeholder="Other %"
                          aria-label={`Item ${index + 1} other GST rate`}
                          value={line.gstRate}
                          max={100}
                          min={0}
                          empty={0}
                          format={(rate) => ((GST_RATES as readonly number[]).includes(rate) ? '' : String(rate))}
                          onChange={(gstRate) => update({ gstRate })}
                        />
                      </div>
                    </div>
                  ) : (
                    <span />
                  )}
                  <Field label="HSN / SAC" kind="number" maxLength={8} value={line.hsn} onChange={(hsn) => update({ hsn })} placeholder="1006" />
                </div>
              </div>
            );
          }}
        />
      </Group>

      <Group title="Totals" icon={<Calculator />} badge={rupees(totals.total, 0)} done={lines.length > 0}>
        <div className="biz-sum">
          <div>
            Taxable value <b>{money(totals.taxable)}</b>
          </div>
          {taxed && totals.interState ? (
            <div>
              IGST <b>{money(totals.igst)}</b>
            </div>
          ) : null}
          {taxed && !totals.interState ? (
            <>
              <div>
                CGST <b>{money(totals.cgst)}</b>
              </div>
              <div>
                SGST <b>{money(totals.sgst)}</b>
              </div>
            </>
          ) : null}
          {totals.roundOff ? (
            <div>
              Round off <b>{money(totals.roundOff)}</b>
            </div>
          ) : null}
          <div className="biz-total">
            Total <b>{rupees(totals.total, 0)}</b>
          </div>
        </div>
      </Group>

      {bill.type !== 'estimate' ? (
        <Group title="Payment" icon={<Wallet />} hint="Marks the bill paid or due." done={bill.status !== 'unpaid'}>
          <Segmented<BillStatus>
            value={bill.status}
            onChange={(status) => patch({ status })}
            options={(Object.keys(STATUS_LABEL) as BillStatus[]).map((value) => ({ value, label: STATUS_LABEL[value] }))}
          />
          {bill.status === 'partial' ? (
            <NumberField
              label="Amount received"
              kind="currency"
              value={bill.paid}
              onChange={(paid) => patch({ paid })}
              validate={() => (bill.paid > totals.total ? 'More than the bill total.' : undefined)}
            />
          ) : null}
        </Group>
      ) : null}

      <Group title="Note on the bill" hint="Delivery, warranty, due date…" optional={{ addLabel: 'Add a note on the bill', filled: anyFilled(bill.notes) }}>
        <Field label="Note" kind="multiline" rows={2} value={bill.notes} onChange={(notes) => patch({ notes })} placeholder="Delivery, warranty, due date…" />
      </Group>

      <Group title="GST copies & save" icon={<Save />} done>
        {bill.type !== 'estimate' ? (
          <Segmented<CopyChoice>
            label="GST copies"
            value={copies}
            onChange={setCopies}
            options={[
              { value: '1', label: 'Original' },
              { value: '2', label: '+ Duplicate' },
              { value: '3', label: '+ Triplicate' },
            ]}
          />
        ) : null}
        {bill.type !== 'estimate' && copies !== '1' ? <p className="caption">Prints the bill {copies} times, each marked with its own name: original for the buyer, the others for transport and your file.</p> : null}
        <Toggle label="UPI QR on the bill" checked={withQr} onChange={setWithQr} />
        {withQr && !profile.upiId ? <p className="caption">Add your UPI ID under Your business to show the QR.</p> : null}
        <div className="biz-actions">
          <button type="button" className="btn btn-primary" onClick={save}>
            <Save size={18} /> {isNew ? 'Save bill' : 'Save changes'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => void startNew()}>
            <FilePlus2 size={18} /> New bill
          </button>
        </div>
      </Group>

      {saved.length ? (
        <Group title={`Saved bills (${saved.length})`}>
          <div className="biz-saved">
            {saved.slice(0, 30).map((item) => {
              const total = billTotals(item, profile.state).total;
              return (
                <div className="biz-saved-row" key={item.id}>
                  <button type="button" className="grow" style={{ textAlign: 'left', background: 'none', border: 0, padding: 0, cursor: 'pointer', color: 'inherit' }} onClick={() => void openSaved(item)}>
                    <b>
                      {item.number} · {item.customer.name || 'Cash customer'}
                    </b>
                    <span className="caption">
                      {formatDate(item.date)} · {rupees(total, 0)} · {item.type === 'estimate' ? 'Estimate' : STATUS_LABEL[item.status]}
                      {item.id === bill.id ? ' · open' : ''}
                    </span>
                  </button>
                  <button type="button" className="biz-remove" title="Copy into a new bill" aria-label="Copy into a new bill" onClick={() => void duplicate(item)}>
                    <Copy size={16} />
                  </button>
                  <button
                    type="button"
                    className="biz-remove"
                    title="Delete"
                    aria-label={`Delete ${item.number}`}
                    onClick={() => {
                      void confirm({
                        title: `Delete ${item.number}?`,
                        message: 'The bill is removed from this browser. Bill numbers are not reused.',
                        confirmLabel: 'Delete bill',
                        cancelLabel: 'Keep it',
                        tone: 'danger',
                      }).then((yes) => {
                        if (yes) setSaved((list) => list.filter((entry) => entry.id !== item.id));
                      });
                    }}>
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}
          </div>
          <FreePlanNote />
        </Group>
      ) : null}
      {toast}
    </EditorPage>
  );
}
