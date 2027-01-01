import { LOW_BATTERY, usePrinter } from '~/lib/printer';

import './printer-battery.css';

/** The connected printer's battery: a small gauge and the percentage. `full` also says so when it is low or unknown. */
export function PrinterBattery({ full }: { full?: boolean }) {
  const { battery, batteryAsked, batteryLow } = usePrinter();
  const low = batteryLow || (battery !== undefined && battery < LOW_BATTERY);
  const text = battery !== undefined ? `${battery}%` : batteryLow ? 'Low' : batteryAsked ? 'Not reported' : 'Checking…';
  return (
    <p className={`pb${low ? ' is-low' : ''}`}>
      <span className="pb-cell" aria-hidden>
        <i style={{ transform: `scaleX(${battery !== undefined ? Math.max(0.06, battery / 100) : batteryLow ? 0.1 : 0})` }} />
      </span>
      <span>
        Battery <b>{text}</b>
      </span>
      {full && low ? <span className="pb-note">Plug it in before a long print.</span> : null}
      {full && battery === undefined && batteryAsked && !batteryLow ? <span className="pb-note">This printer does not tell it over this connection.</span> : null}
    </p>
  );
}
