/** Every saved bill: search by number, name or phone, sort by date, customer or amount. */
import { useEffect, useMemo, useRef, useState } from 'react';

import { billTotals, formatDate, rupees } from '@/lib/bills/gst';
import type { Bill, BillStatus } from '@/lib/bills/types';
import { Copy, Trash2 } from '~/components/icons/glyph';
import { columnsFor, DataTable } from '~/components/table/DataTable';

const STATUS: Record<BillStatus, { label: string; tone: string }> = {
  unpaid: { label: 'Not paid', tone: 'is-wait' },
  partial: { label: 'Part paid', tone: 'is-wait' },
  paid: { label: 'Paid', tone: 'is-good' },
};

type Row = { id: string; bill: Bill; customer: string; find: string; date: string; at: number; amount: number; status: string; tone: string };
type Acts = { onOpen: (bill: Bill) => void; onCopy: (bill: Bill) => void; onDelete: (bill: Bill) => void };

const NEWEST = [{ id: 'date', desc: true }];
const SEARCH = ['customer'];
const SMALL = ['date', 'status'];
const col = columnsFor<Row>();

const columns = ({ onOpen, onCopy, onDelete }: Acts) =>
  col.columns([
    // Sorted by the customer; the number and phone behind the name are there for the search.
    col.accessor((r) => `${r.customer} ${r.find}`, {
      id: 'customer',
      header: 'Bill',
      sortFn: 'text',
      cell: ({ row: { original: r } }) => (
        <button type="button" className="dt-main" onClick={() => onOpen(r.bill)} title="Open this bill">
          <span>
            <b>
              {r.customer} · {r.bill.number}
            </b>
            <small>
              {r.bill.number} · {r.status}
            </small>
          </span>
        </button>
      ),
    }),
    col.accessor('date', { header: 'Date', sortDescFirst: true, sortFn: (a, b) => a.original.date.localeCompare(b.original.date) || a.original.at - b.original.at, cell: ({ row }) => formatDate(row.original.date) }),
    col.accessor('status', { header: 'Status', sortFn: 'text', cell: ({ row }) => <span className={`dt-tag ${row.original.tone}`}>{row.original.status}</span> }),
    col.accessor('amount', { header: 'Amount', sortDescFirst: true, cell: ({ row }) => rupees(row.original.amount, 0) }),
    col.display({
      id: 'acts',
      header: () => <span className="dt-sr">Actions</span>,
      cell: ({ row: { original: r } }) => (
        <span className="dt-btns">
          <button type="button" className="icon-btn" title="Copy into a new bill" aria-label={`Copy ${r.bill.number} into a new bill`} onClick={() => onCopy(r.bill)}>
            <Copy size={16} />
          </button>
          <button type="button" className="icon-btn" title="Delete" aria-label={`Delete ${r.bill.number}`} onClick={() => onDelete(r.bill)}>
            <Trash2 size={16} />
          </button>
        </span>
      ),
    }),
  ]);

export function SavedBills({ bills, state, openId, ...acts }: { bills: Bill[]; state: string; openId: string } & Acts) {
  const rows = useMemo(
    () =>
      bills.map((bill): Row => {
        const { label, tone } = bill.type === 'estimate' ? { label: 'Estimate', tone: '' } : STATUS[bill.status];
        return {
          id: bill.id,
          bill,
          customer: bill.customer.name || 'Cash customer',
          find: `${bill.number} ${bill.customer.phone}`,
          date: bill.date,
          at: bill.createdAt,
          amount: billTotals(bill, state).total,
          status: label,
          tone,
        };
      }),
    [bills, state],
  );
  // The columns are made once; their buttons always call the newest version of the actions.
  const latest = useRef(acts);
  useEffect(() => {
    latest.current = acts;
  });
  const [cols] = useState(() => columns({ onOpen: (bill) => latest.current.onOpen(bill), onCopy: (bill) => latest.current.onCopy(bill), onDelete: (bill) => latest.current.onDelete(bill) }));
  return <DataTable label="Saved bills" data={rows} columns={cols} sort={NEWEST} searchIn={SEARCH} placeholder="Search number, name or phone" hideSmall={SMALL} isOn={(row) => row.id === openId} />;
}
