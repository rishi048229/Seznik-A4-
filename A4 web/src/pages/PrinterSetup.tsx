import { useState } from 'react';
import { Bluetooth, Cable, Check, Clock, FileDown, Monitor, Printer, Settings2, Smartphone, X } from 'lucide-react';

import { PrinterPhoto, PRINTER_PHOTO_INFO, photoModelFor } from '~/components/PrinterPhoto';
import { ThermalPaperCard } from '~/components/ThermalNotice';
import { Group, PageHead, Segmented, Toggle, useToast } from '~/components/ui';
import {
  PrinterError,
  cancelPrint,
  connectPrinter,
  disconnectPrinter,
  printSelfTest,
  printTestPage,
  printerSupport,
  setPrinterSettings,
  usePrinter,
  usePrinterSettings,
  type ModelId,
  type PaperType,
  type TransportKind,
} from '~/lib/printer';

const MODEL_OPTIONS: { value: ModelId; label: string }[] = [
  { value: 'A80', label: 'A4 Lite' },
  { value: 'Y50', label: 'A4 HD' },
  { value: 'TSPL', label: 'Label' },
];
const DENSITY_OPTIONS = [
  { value: 2, label: 'Draft' },
  { value: 7, label: 'Standard' },
  { value: 12, label: 'Best' },
];
const PAPER_OPTIONS: { value: PaperType; label: string }[] = [
  { value: 'continuous', label: 'Roll' },
  { value: 'gap', label: 'Labels' },
  { value: 'blackmark', label: 'Black mark' },
  { value: 'tattoo', label: 'Tattoo' },
];
const FEED_OPTIONS = [
  { value: 80, label: 'Short' },
  { value: 160, label: 'Normal' },
  { value: 320, label: 'Long' },
];

const STATUS_TEXT = {
  unsupported: 'Not available in this browser',
  idle: 'Not connected',
  connecting: 'Connecting…',
  connected: 'Connected',
  printing: 'Printing…',
  error: 'Something went wrong',
} as const;

/** Connect a Seznik printer over Bluetooth from the browser, set it up and print a test page. */
export function PrinterSetup() {
  const printer = usePrinter();
  const settings = usePrinterSettings();
  const support = printerSupport();
  const [anyDevice, setAnyDevice] = useState(false);
  const [toast, showToast] = useToast();

  const busy = printer.status === 'connecting' || printer.status === 'printing';
  const connected = Boolean(printer.device);
  // Picture of the connected printer, or of the model picked below while nothing is connected.
  const shownModel = photoModelFor(printer.device?.model ?? settings.model);

  const run = async (action: () => Promise<unknown>, success?: string) => {
    try {
      await action();
      if (success) showToast(success);
    } catch (error) {
      // Dismissed choosers and cancelled prints are not errors worth a toast; the rest show on the page.
      if (error instanceof PrinterError && error.code === 'cancelled') return;
    }
  };

  const connect = (kind: TransportKind) =>
    run(() => connectPrinter(kind, { anyDevice: kind === 'ble' ? anyDevice : undefined }), 'Printer connected');

  const checks = [
    { label: 'Web Bluetooth (BLE printers)', ok: support.ble },
    { label: 'Web Serial (paired Bluetooth and USB printers)', ok: support.serial },
    { label: 'Secure page (https)', ok: support.secureContext },
  ];

  return (
    <>
      <PageHead title="Printer" caption="Print straight to a Seznik printer over Bluetooth." />
      <div className="editor" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))' }}>
        <div className="editor-form fade-in">
          <Group title="Connect" icon={<Bluetooth size={18} />}>
            {shownModel ? (
              <div className={`printer-setup-photo ${connected ? 'is-on' : ''}`}>
                <PrinterPhoto model={shownModel} float={connected} />
                <div className="printer-setup-photo-text">
                  <b>{PRINTER_PHOTO_INFO[shownModel].name}</b>
                  <span className="small muted">
                    {connected ? `Connected · ${printer.device?.name ?? ''}` : 'Selected model · not connected yet'}
                  </span>
                </div>
              </div>
            ) : null}
            <div className="list">
              {checks.map((item) => (
                <div key={item.label} className="list-row" style={{ padding: '4px 0' }}>
                  {item.ok ? <Check size={18} color="var(--green)" /> : <X size={18} color="var(--danger)" />}
                  <span className="small">{item.label}</span>
                </div>
              ))}
            </div>

            {!support.any ? (
              <div className="notice">
                {support.platform === 'ios'
                  ? 'iPhone and iPad browsers cannot reach Bluetooth printers: Safari has no Web Bluetooth, and Chrome and Edge on iOS use Safari’s engine. Use Save PDF and print from the Seznik A4 app on Android, or use a computer.'
                  : 'This browser cannot reach Bluetooth printers. Open this page in Chrome or Edge (Android, Windows, macOS, Linux or ChromeOS).'}
              </div>
            ) : null}

            <div className="row">
              <button className="btn btn-primary" disabled={!support.serial || busy} onClick={() => connect('serial')}>
                <Cable size={18} /> Bluetooth serial / USB
              </button>
              <button className="btn btn-ghost" disabled={!support.ble || busy} onClick={() => connect('ble')}>
                <Bluetooth size={18} /> Bluetooth LE
              </button>
            </div>
            <Segmented
              label="Printer model (used for serial ports, which have no name)"
              value={settings.model}
              options={MODEL_OPTIONS}
              onChange={(model) => setPrinterSettings({ model })}
            />
            {support.ble ? <Toggle label="Show every Bluetooth LE device" checked={anyDevice} onChange={setAnyDevice} /> : null}
            {printer.status === 'connecting' ? <p className="small muted">Pick the printer in the browser’s list…</p> : null}
            {printer.error ? <div className="notice">{printer.error}</div> : null}
          </Group>

          {printer.device ? (
            <Group title="Connected printer" icon={<Printer size={18} />}>
              <div className="list-row" style={{ padding: 0 }}>
                <div className="grow" style={{ flex: 1 }}>
                  <b>{printer.device.name}</b>
                  <p className="small muted">
                    {printer.device.modelLabel} · {printer.device.transport === 'ble' ? 'Bluetooth LE' : 'Serial port'}
                  </p>
                </div>
                <span className="pill">{STATUS_TEXT[printer.status]}</span>
              </div>
              {printer.progress ? (
                <div className="field">
                  <span>
                    {printer.progress.phase === 'preparing' ? 'Preparing' : printer.progress.phase === 'sending' ? 'Sending' : 'Printing'} page{' '}
                    {printer.progress.page} of {printer.progress.pages}
                    {printer.progress.copies > 1 ? `, copy ${printer.progress.copy} of ${printer.progress.copies}` : ''}
                  </span>
                  <div style={{ height: 8, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.round(printer.progress.fraction * 100)}%`,
                        height: '100%',
                        background: 'var(--green)',
                        transition: 'width 0.2s',
                      }}
                    />
                  </div>
                </div>
              ) : null}
              <div className="row">
                <button className="btn btn-primary" disabled={busy} onClick={() => run(() => printTestPage(), 'Test page printed')}>
                  <Printer size={18} /> Print test page
                </button>
                {printer.status === 'printing' ? (
                  <button className="btn btn-ghost" onClick={() => cancelPrint()}>
                    Cancel
                  </button>
                ) : (
                  <button className="btn btn-ghost" onClick={() => run(() => disconnectPrinter())}>
                    Disconnect
                  </button>
                )}
              </div>
              <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run(() => printSelfTest(), 'Self-test sent')}>
                Printer’s own self-test
              </button>
            </Group>
          ) : null}

          <Group title="Print settings" icon={<Settings2 size={18} />}>
            <Segmented label="Darkness" value={settings.density} options={DENSITY_OPTIONS} onChange={(density) => setPrinterSettings({ density })} />
            <Segmented label="Paper" value={settings.paper} options={PAPER_OPTIONS} onChange={(paper) => setPrinterSettings({ paper })} />
            {settings.paper === 'continuous' ? (
              <Segmented label="Paper fed after each page" value={settings.feedDots} options={FEED_OPTIONS} onChange={(feedDots) => setPrinterSettings({ feedDots })} />
            ) : null}
            <Toggle label="Smooth greys (for photos)" checked={settings.dither} onChange={(dither) => setPrinterSettings({ dither })} />
          </Group>
        </div>

        <div className="editor-form fade-in">
          <Group title="Which devices can connect" icon={<Smartphone size={18} />}>
            <p className="small">
              <b>Windows, Mac, Linux or Chromebook (Chrome or Edge):</b> pair the printer in the computer’s Bluetooth settings first, then
              press <b>Bluetooth serial / USB</b> and pick it. This is the same classic Bluetooth link the phone app uses. Choose the printer
              model above, because the browser does not pass on the printer’s name.
            </p>
            <p className="small">
              <b>Android (Chrome):</b> press <b>Bluetooth LE</b>. This only finds printers that also offer Bluetooth LE; if yours does not
              show up, print from the Seznik A4 app instead. If your Chrome offers <b>Bluetooth serial</b>, that works too.
            </p>
            <p className="small">
              <b>iPhone and iPad:</b> not possible from the browser. Safari has no Web Bluetooth, and every iOS browser uses Safari’s
              engine. Use <b>Save PDF</b> and print from an Android phone or a computer.
            </p>
            <p className="small muted">Firefox has neither Web Bluetooth nor Web Serial. Only one phone or computer can be connected to the printer at a time.</p>
          </Group>
          <Group title="From this computer" icon={<Monitor size={18} />}>
            <p className="small">
              Every tool also has a <b>Print</b> button that opens the browser’s print dialog, for any printer this computer already uses.
            </p>
          </Group>
          <Group title="Save as PDF" icon={<FileDown size={18} />}>
            <p className="small">
              Press <b>Save PDF</b> and pick “Save as PDF”. Send the PDF to your phone and print it from the Seznik A4 app.
            </p>
          </Group>
          <Group title="Thermal paper" icon={<Clock size={18} />}>
            <ThermalPaperCard />
          </Group>
        </div>
      </div>
      {toast}
    </>
  );
}
