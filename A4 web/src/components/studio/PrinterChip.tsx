import { Printer } from 'lucide-react';
import { Link } from 'react-router';

import { usePrinter } from '~/lib/printer';

/** Printer status like the app header's pill: a breathing green dot when connected; opens /printer. */
export function PrinterChip({ compact }: { compact?: boolean }) {
  const printer = usePrinter();
  const on = printer.status === 'connected' || printer.status === 'printing';
  const name = on ? printer.device?.modelLabel ?? printer.device?.name ?? 'Printer' : 'Connect printer';
  const state =
    printer.status === 'printing'
      ? 'Printing…'
      : printer.status === 'connecting'
        ? 'Connecting…'
        : on
          ? 'Ready'
          : printer.status === 'unsupported'
            ? 'Needs Chrome or Edge'
            : 'Not connected';
  return (
    <Link to="/printer" className={`printer-chip${compact ? ' is-compact' : ''}${on ? ' is-on' : ''}`} aria-label={`${name}, ${state}`} title={`${name} · ${state}`}>
      <Printer size={compact ? 18 : 20} />
      <span className="printer-chip-text">
        <b>{name}</b>
        <span>
          <i className="status-dot" aria-hidden />
          {state}
        </span>
      </span>
    </Link>
  );
}
