/**
 * One table for every list of records in the Studio (TanStack Table and Virtual): search, sort by a tap on a column,
 * and long lists that draw only the rows on screen. Columns named in `hideSmall` leave on a phone.
 */
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { useRef, useState, type ReactNode } from 'react';

import { ChevronDown, Search } from '~/components/icons/glyph';

import './data-table.css';

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text },
});

/** Make the columns once, outside the component. */
export const columnsFor = <T extends object>() => createColumnHelper<typeof features, T>();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Columns<T extends object> = ColumnDef<typeof features, T, any>[];

/** Past this many rows only the ones on screen are drawn. */
const LONG = 40;
const ROW = 62;

export function DataTable<T extends { id: string }>({
  label,
  data,
  columns,
  sort,
  searchIn,
  placeholder = 'Search',
  hideSmall = [],
  tools,
  isOn,
}: {
  label: string;
  /** The same list between renders, or the table works everything out again. */
  data: T[];
  columns: Columns<T>;
  sort: SortingState;
  /** Columns the search looks in. Leave out for a table without search. */
  searchIn?: string[];
  placeholder?: string;
  hideSmall?: string[];
  tools?: ReactNode;
  isOn?: (row: T) => boolean;
}) {
  const [words, setWords] = useState('');
  const [sorting, setSorting] = useState(sort);
  const table = useTable({
    features,
    columns,
    data,
    getRowId: (row) => row.id,
    state: { sorting, globalFilter: words.trim() },
    onSortingChange: setSorting,
    enableSortingRemoval: false,
    globalFilterFn: 'includesString',
    getColumnCanGlobalFilter: (column) => searchIn?.includes(column.id) ?? false,
  });
  const rows = table.getRowModel().rows;
  const scroll = useRef<HTMLDivElement>(null);
  const long = rows.length > LONG;
  const virtual = useVirtualizer({ count: rows.length, enabled: long, getScrollElement: () => scroll.current, estimateSize: () => ROW, getItemKey: (i) => rows[i].id, overscan: 8 });
  const items = virtual.getVirtualItems();
  const seen = long ? items.map((item) => rows[item.index]) : rows;
  const above = long ? (items[0]?.start ?? 0) : 0;
  const below = long ? virtual.getTotalSize() - (items.at(-1)?.end ?? 0) : 0;
  const cls = (id: string) => `dt-${id}${hideSmall.includes(id) ? ' dt-wide' : ''}`;
  const span = columns.length;

  return (
    <div className="dt">
      {searchIn || tools ? (
        <div className="dt-bar">
          {searchIn ? (
            <label className="dt-search">
              <Search size={17} aria-hidden />
              <input type="search" value={words} onChange={(event) => setWords(event.target.value)} placeholder={placeholder} aria-label={placeholder} />
            </label>
          ) : null}
          <span className="dt-count" role="status">
            {words.trim() ? `${rows.length} of ${data.length}` : data.length}
          </span>
          {tools}
        </div>
      ) : null}
      <div ref={scroll} className={`dt-scroll ${long ? 'is-long' : ''}`}>
        <table aria-label={label} aria-rowcount={rows.length + 1}>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const way = header.column.getIsSorted();
                  return (
                    <th key={header.id} scope="col" className={cls(header.column.id)} aria-sort={way ? (way === 'asc' ? 'ascending' : 'descending') : undefined}>
                      {header.column.getCanSort() ? (
                        <button type="button" className={way ? 'on' : ''} onClick={header.column.getToggleSortingHandler()}>
                          <table.FlexRender header={header} />
                          <ChevronDown size={15} className={way === 'asc' ? 'is-up' : ''} aria-hidden />
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {above > 0 ? <tr className="dt-gap" aria-hidden><td colSpan={span} style={{ height: above }} /></tr> : null}
            {seen.map((row) => (
              <tr key={row.id} className={isOn?.(row.original) ? 'is-on' : ''}>
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} className={cls(cell.column.id)}>
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}
            {below > 0 ? <tr className="dt-gap" aria-hidden><td colSpan={span} style={{ height: below }} /></tr> : null}
          </tbody>
        </table>
        {rows.length ? null : <p className="dt-none">Nothing found for “{words.trim()}”.</p>}
      </div>
    </div>
  );
}
