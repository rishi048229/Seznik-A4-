import { Minus, Plus, X } from '~/components/icons/glyph';

import { addColumn, addRow, normalizeRows, removeColumn, removeRow, setCell } from '@/lib/ocr';

/** Editable cell grid: type in cells, add or remove rows and columns, mark the first row as titles. */
export function TableEditor({
  rows,
  header,
  onChange,
  onHeader,
}: {
  rows: string[][];
  header: boolean;
  onChange: (rows: string[][]) => void;
  onHeader?: (header: boolean) => void;
}) {
  const grid = normalizeRows(rows);
  const columns = grid[0]?.length ?? 0;
  return (
    <div className="ocr-grid-block" style={{ display: 'grid', gap: 8 }}>
      <div className="ocr-grid-wrap">
        <table className="ocr-grid">
          <thead>
            <tr>
              {grid[0]?.map((_, column) => (
                <th key={column} className="ctl" style={{ width: 'auto' }}>
                  <button type="button" aria-label={`Remove column ${column + 1}`} title="Remove column" disabled={columns <= 1} onClick={() => onChange(removeColumn(grid, column))}>
                    <X size={13} />
                  </button>
                </th>
              ))}
              <th className="ctl" />
            </tr>
          </thead>
          <tbody>
            {grid.map((row, r) => (
              <tr key={r} className={header && r === 0 ? 'head' : undefined}>
                {row.map((cell, c) => (
                  <td key={c}>
                    <input
                      value={cell}
                      aria-label={`Row ${r + 1}, column ${c + 1}`}
                      onChange={(event) => onChange(setCell(grid, r, c, event.target.value))}
                      onKeyDown={(event) => {
                        // Enter in the last row adds a row, like a spreadsheet.
                        if (event.key === 'Enter' && r === grid.length - 1) onChange(addRow(grid));
                      }}
                    />
                  </td>
                ))}
                <td className="ctl">
                  <button type="button" aria-label={`Remove row ${r + 1}`} title="Remove row" disabled={grid.length <= 1} onClick={() => onChange(removeRow(grid, r))}>
                    <X size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ocr-grid-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(addRow(grid))}>
          <Plus size={15} /> Row
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(addColumn(grid))}>
          <Plus size={15} /> Column
        </button>
        {columns > 1 ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(removeColumn(grid, columns - 1))}>
            <Minus size={15} /> Last column
          </button>
        ) : null}
        {onHeader ? (
          <label className="ocr-check" style={{ padding: '5px 10px', fontSize: 13 }}>
            <input type="checkbox" checked={header} onChange={(event) => onHeader(event.target.checked)} /> First row is titles
          </label>
        ) : null}
      </div>
    </div>
  );
}
