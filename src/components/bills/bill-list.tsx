/** The bill book's list (TanStack Table): search and sort, 30 bills at a time so a long book opens at once. */
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_text,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { useMemo, useState, type ReactNode } from 'react';

import { ChipRow } from '@/components/bill-fields';
import { PrimaryButton } from '@/components/primary-button';
import { billTotals } from '@/lib/bills/gst';
import type { Bill } from '@/lib/bills/types';

type Row = { id: string; bill: Bill; customer: string; find: string; date: string; amount: number };
type Order = 'new' | 'amount' | 'name';

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { text: sortFn_text },
});
const col = createColumnHelper<typeof features, Row>();
const COLUMNS = col.columns([
  col.accessor('customer', { sortFn: 'text' }),
  col.accessor('find', {}),
  col.accessor('date', { sortFn: (a, b) => a.original.date.localeCompare(b.original.date) || a.original.bill.createdAt - b.original.bill.createdAt }),
  col.accessor('amount', {}),
]);
const ORDER = {
  new: [{ id: 'date', desc: true }],
  amount: [{ id: 'amount', desc: true }],
  name: [{ id: 'customer', desc: false }],
} satisfies Record<Order, { id: string; desc: boolean }[]>;
const STEP = 30;

export function BillList({ bills, businessState, query, empty, renderRow }: { bills: Bill[]; businessState: string; query: string; empty: ReactNode; renderRow: (bill: Bill) => ReactNode }) {
  // The table keeps its state inside one object, which the React Compiler would take for unchanged.
  'use no memo';
  const [order, setOrder] = useState<Order>('new');
  const [count, setCount] = useState(STEP);
  const data = useMemo(
    () =>
      bills.map((bill): Row => ({
        id: bill.id,
        bill,
        customer: bill.customer.name || 'Cash customer',
        find: `${bill.number} ${bill.customer.phone}`,
        date: bill.date,
        amount: billTotals(bill, businessState).total,
      })),
    [bills, businessState]
  );
  const table = useTable({
    features,
    columns: COLUMNS,
    data,
    getRowId: (row) => row.id,
    state: { sorting: ORDER[order], globalFilter: query.trim() },
    globalFilterFn: 'includesString',
    getColumnCanGlobalFilter: (column) => column.id === 'customer' || column.id === 'find',
  });
  const rows = table.getRowModel().rows;
  if (rows.length === 0) return empty;
  return (
    <>
      {bills.length > 1 ? (
        <ChipRow<Order> options={['new', 'amount', 'name']} value={order} onChange={setOrder} format={(o) => ({ new: 'Newest first', amount: 'Largest first', name: 'By name' })[o]} />
      ) : null}
      {rows.slice(0, count).map((row) => renderRow(row.original.bill))}
      {rows.length > count ? <PrimaryButton label={`Show more (${rows.length - count})`} variant="ghost" onPress={() => setCount(count + STEP)} /> : null}
    </>
  );
}
