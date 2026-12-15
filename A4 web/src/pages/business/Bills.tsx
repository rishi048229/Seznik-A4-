import { Copy, FilePlus2, Plus, Save, Trash2, X } from 'lucide-react';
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
import { ChoiceGrid, EditorPage, Group, Segmented, TextField, Toggle, useStoredState, useToast } from '~/components/ui';

import './business.css';
import { BUSINESS_KEY, EMPTY_PROFILE, FieldError, Fold, SelectField, StateSelect, newId, num, shown } from './shared';
import { confirm } from '~/lib/dialog';

const EMPTY_LINE: BillLine = { name: '', hsn: '', qty: 1, unit: 'pcs', rate: 0, discount: 0, gstRate: 18 };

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
  const [params] = useSearchParams();
  const wantEstimate = params.get('type') === 'estimate';

  // Office forms' "Quotation / estimate" opens a fresh estimate (the app's /bills/edit?type=estimate).
  useEffect(() => {
    if (wantEstimate) setBill((previous) => (previous.type === 'estimate' ? previous : blankBill('estimate')));
  }, [wantEstimate, setBill]);

  const isNew = !saved.some((item) => item.id === bill.id);
  const taxed = bill.type !== 'supply';
  const fy = financialYear(bill.date || today());
  const suggestedNumber =
    bill.type === 'estimate'
      ? billNumber('EST', fy, saved.filter((item) => item.type === 'estimate' && item.number.includes(`/${fy}/`)).length + 1)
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
  const patchLine = (index: number, next: Partial<BillLine>) =>
    setBill((previous) => ({ ...previous, lines: previous.lines.map((line, i) => (i === index ? { ...line, ...next } : line)) }));
  const patchCustomer = (next: Partial<Bill['customer']>) =>
    setBill((previous) => {
      const customer = { ...previous.customer, ...next };
      const fromGstin = next.gstin !== undefined ? gstinState(customer.gstin) : '';
      const state = next.state ?? (fromGstin || customer.state);
      return { ...previous, customer: { ...customer, state }, placeOfSupply: state || previous.placeOfSupply };
    });

  const gstinError = profile.gstin && !isValidGstin(profile.gstin) ? 'This GSTIN does not look right. Check each letter.' : undefined;
  const upiError = profile.upiId && !isValidUpiId(profile.upiId) ? 'A UPI ID looks like name@bank' : undefined;
  const customerGstinError = bill.customer.gstin && !isValidGstin(bill.customer.gstin) ? 'Check this GSTIN' : undefined;

  function save() {
    if (!lines.length) return showToast('Add an item with a name first');
    if (customerGstinError) return showToast('Fix the customer GSTIN or leave it empty');
    const record: Bill = { ...printable, updatedAt: Date.now() };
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

  function startNew() {
    setBill(blankBill(profile.composition ? 'supply' : 'tax'));
  }

  function duplicate(source: Bill) {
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
      canPrint={lines.length > 0}>
      <Fold
        title="Your business"
        summary={profile.name ? `${profile.name}${profile.gstin ? ` · ${profile.gstin}` : ''}` : 'Printed at the top of every bill. Kept in this browser.'}
        open={!profile.name}>
        <TextField label="Business name" value={profile.name} onChange={(v) => setBiz('name', v)} placeholder="Sharma General Store" />
        <TextField label="Address" value={profile.address} onChange={(v) => setBiz('address', v)} placeholder="Shop no., street, city, PIN" multiline rows={2} />
        <div className="row">
          <div className="field">
            <TextField
              label="GSTIN"
              value={profile.gstin}
              onChange={(v) => {
                const gstin = v.toUpperCase().slice(0, 15);
                setProfile((previous) => ({ ...previous, gstin, state: gstinState(gstin) || previous.state }));
              }}
              placeholder="27ABCDE1234F1Z5"
              hint="optional"
            />
            <FieldError>{gstinError}</FieldError>
          </div>
          <StateSelect label="State" value={profile.state} onChange={(code) => setBiz('state', code)} />
        </div>
        <div className="row">
          <TextField label="Phone" type="tel" value={profile.phone} onChange={(v) => setBiz('phone', v)} placeholder="98xxxxxxxx" />
          <TextField label="Email" type="email" value={profile.email} onChange={(v) => setBiz('email', v)} placeholder="Optional" />
        </div>
        <div className="field">
          <TextField
            label="UPI ID"
            value={profile.upiId}
            onChange={(v) => setBiz('upiId', v.trim())}
            placeholder="yourshop@okaxis"
            hint="adds a pay-by-UPI QR for the exact amount"
          />
          <FieldError>{upiError}</FieldError>
        </div>
        <div className="row-3">
          <TextField label="Bank name" value={profile.bankName} onChange={(v) => setBiz('bankName', v)} placeholder="Optional" />
          <TextField label="Account no." value={profile.accountNo} onChange={(v) => setBiz('accountNo', v.replace(/\s/g, ''))} />
          <TextField label="IFSC" value={profile.ifsc} onChange={(v) => setBiz('ifsc', v.toUpperCase().slice(0, 11))} placeholder="SBIN0001234" />
        </div>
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

      <Group title="Bill design">
        <ChoiceGrid
          value={template}
          onChange={(v) => setBiz('billTemplate', v)}
          options={BILL_OPTIONS.map(({ value, label, hint }) => ({ value, label, hint }))}
        />
      </Group>

      <Group title={isNew ? 'New bill' : `Editing ${bill.number}`}>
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
            hint={bill.number ? undefined : 'next number'}
          />
          <TextField label="Date" type="date" value={bill.date} onChange={(date) => patch({ date })} />
        </div>
      </Group>

      <Group title="Customer">
        <div className="row">
          <TextField label="Name" value={bill.customer.name} onChange={(name) => patchCustomer({ name, id: undefined })} placeholder="Cash customer" />
          <TextField label="WhatsApp / phone" type="tel" value={bill.customer.phone} onChange={(phone) => patchCustomer({ phone })} placeholder="98xxxxxxxx" />
        </div>
        {bill.type !== 'estimate' ? (
          <div className="field">
            <TextField
              label="Customer GSTIN"
              value={bill.customer.gstin}
              onChange={(gstin) => patchCustomer({ gstin: gstin.toUpperCase().slice(0, 15) })}
              placeholder="Only for business customers (B2B)"
            />
            <FieldError>{customerGstinError}</FieldError>
          </div>
        ) : null}
        <TextField label="Address" value={bill.customer.address} onChange={(address) => patchCustomer({ address })} placeholder="Optional" multiline rows={2} />
        {taxed ? (
          <>
            <StateSelect label="Place of supply" value={bill.placeOfSupply} onChange={(placeOfSupply) => patch({ placeOfSupply })} empty="Same as your state" />
            {totals.interState ? <p className="caption">Another state: IGST instead of CGST + SGST.</p> : null}
          </>
        ) : null}
      </Group>

      <Group title="Items">
        {taxed ? <Toggle label="Prices include GST" checked={bill.taxIncluded} onChange={(taxIncluded) => patch({ taxIncluded })} /> : null}
        {bill.lines.map((line, index) => {
          const t = lineTotals(line, bill.taxIncluded, taxed);
          const rates: number[] = (GST_RATES as readonly number[]).includes(line.gstRate) ? [...GST_RATES] : [...GST_RATES, line.gstRate];
          return (
            <div className="biz-line" key={index}>
              <div className="biz-line-head">
                <span>Item {index + 1}</span>
                <span>
                  {taxed && t.tax > 0 ? `Tax ${money(t.tax)} · ` : ''}
                  <b>{rupees(t.amount)}</b>
                </span>
                <button
                  type="button"
                  className="biz-remove"
                  aria-label={`Remove item ${index + 1}`}
                  disabled={bill.lines.length < 2}
                  onClick={() => patch({ lines: bill.lines.filter((_, i) => i !== index) })}>
                  <X size={18} />
                </button>
              </div>
              <input className="input" value={line.name} placeholder="Item or service, e.g. Basmati rice 5 kg" onChange={(event) => patchLine(index, { name: event.target.value })} />
              <div className="biz-line-grid">
                <TextField label="Qty" type="number" value={shown(line.qty)} onChange={(v) => patchLine(index, { qty: num(v) })} placeholder="0" />
                <TextField label={`Rate (₹/${line.unit})`} type="number" value={shown(line.rate)} onChange={(v) => patchLine(index, { rate: num(v) })} placeholder="0" />
                <TextField label="Disc %" type="number" value={shown(line.discount)} onChange={(v) => patchLine(index, { discount: Math.min(100, num(v)) })} placeholder="0" />
                <SelectField
                  label="Unit"
                  value={line.unit}
                  onChange={(unit) => patchLine(index, { unit })}
                  options={[...new Set([...UNITS, line.unit])].map((unit) => ({ value: unit, label: unit }))}
                />
              </div>
              <div className="biz-line-grid-2">
                {taxed ? (
                  <div className="field">
                    <span>GST</span>
                    <div className="biz-chips">
                      {rates.map((rate) => (
                        <button key={rate} type="button" aria-pressed={line.gstRate === rate} onClick={() => patchLine(index, { gstRate: rate })}>
                          {rate}%
                        </button>
                      ))}
                      <input
                        className="input"
                        style={{ width: 84, minHeight: 34, padding: '4px 10px' }}
                        inputMode="decimal"
                        placeholder="Other %"
                        value={(GST_RATES as readonly number[]).includes(line.gstRate) ? '' : String(line.gstRate)}
                        onChange={(event) => patchLine(index, { gstRate: Math.min(100, num(event.target.value)) })}
                      />
                    </div>
                  </div>
                ) : (
                  <span />
                )}
                <TextField label="HSN / SAC" value={line.hsn} onChange={(v) => patchLine(index, { hsn: v.replace(/\D/g, '').slice(0, 8) })} placeholder="1006" />
              </div>
            </div>
          );
        })}
        <button
          type="button"
          className="btn btn-ghost btn-block"
          onClick={() => patch({ lines: [...bill.lines, { ...EMPTY_LINE, gstRate: bill.lines.at(-1)?.gstRate ?? 18 }] })}>
          <Plus size={18} /> Add another item
        </button>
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

      <Group title="Payment and notes">
        {bill.type !== 'estimate' ? (
          <>
            <Segmented<BillStatus>
              value={bill.status}
              onChange={(status) => patch({ status })}
              options={(Object.keys(STATUS_LABEL) as BillStatus[]).map((value) => ({ value, label: STATUS_LABEL[value] }))}
            />
            {bill.status === 'partial' ? (
              <TextField label="Amount received (₹)" type="number" value={shown(bill.paid)} onChange={(v) => patch({ paid: num(v) })} />
            ) : null}
          </>
        ) : null}
        <TextField label="Note on the bill" value={bill.notes} onChange={(notes) => patch({ notes })} placeholder="Delivery, warranty, due date…" multiline rows={2} />
      </Group>

      <Group title="Print">
        {bill.type !== 'estimate' ? (
          <Segmented<CopyChoice>
            label="Copies"
            value={copies}
            onChange={setCopies}
            options={[
              { value: '1', label: 'Original' },
              { value: '2', label: '+ Duplicate' },
              { value: '3', label: '+ Triplicate' },
            ]}
          />
        ) : null}
        <Toggle label="UPI QR on the bill" checked={withQr} onChange={setWithQr} />
        {withQr && !profile.upiId ? <p className="caption">Add your UPI ID under Your business to show the QR.</p> : null}
        <div className="biz-actions">
          <button type="button" className="btn btn-primary" onClick={save}>
            <Save size={18} /> {isNew ? 'Save bill' : 'Save changes'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={startNew}>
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
                  <button type="button" className="grow" style={{ textAlign: 'left', background: 'none', border: 0, padding: 0, cursor: 'pointer', color: 'inherit' }} onClick={() => setBill(item)}>
                    <b>
                      {item.number} · {item.customer.name || 'Cash customer'}
                    </b>
                    <span className="caption">
                      {formatDate(item.date)} · {rupees(total, 0)} · {item.type === 'estimate' ? 'Estimate' : STATUS_LABEL[item.status]}
                      {item.id === bill.id ? ' · open' : ''}
                    </span>
                  </button>
                  <button type="button" className="biz-remove" title="Copy into a new bill" aria-label="Copy into a new bill" onClick={() => duplicate(item)}>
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
          <p className="caption">Kept in this browser only.</p>
        </Group>
      ) : null}
      {toast}
    </EditorPage>
  );
}
