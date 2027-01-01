import { Link } from 'react-router';

import { LivePrinter } from '~/components/icons/live';
import { usePrinter, type PrinterStatus } from '~/lib/printer';

/** The live printer icon's state for a printer status: off, connecting, on (ready) or printing. */
export function printerIconState(status: PrinterStatus | string): 'off' | 'connecting' | 'on' | 'printing' {
  if (status === 'printing') return 'printing';
  if (status === 'connecting') return 'connecting';
  if (status === 'connected') return 'on';
  return 'off';
}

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
          ? printer.battery !== undefined ? `Ready · ${printer.battery}%` : 'Ready'
          : printer.status === 'unsupported'
            ? 'Needs Chrome or Edge'
            : 'Not connected';
  return (
    <Link to="/printer" className={`printer-chip${compact ? ' is-compact' : ''}${on ? ' is-on' : ''}`} aria-label={`${name}, ${state}`} title={`${name} · ${state}`}>
      <span className="printer-chip-ico">
        <LivePrinter size={compact ? 19 : 21} state={printerIconState(printer.status)} />
        <i className="status-dot" aria-hidden />
      </span>
      <span className="printer-chip-text">
        <b>{name}</b>
        <span>{state}</span>
      </span>
    </Link>
  );
}
