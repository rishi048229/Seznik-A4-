import { LABEL_PAPER } from '@/lib/paper-features';
import { useState } from 'react';
import { Bluetooth, Cable, Check, Clock, FileDown, Monitor, Printer, Settings2, Smartphone, X } from '~/components/icons/glyph';

import { DARKNESS_OPTIONS, PaperFields } from '~/components/PaperSetup';
import { PrinterBattery } from '~/components/PrinterBattery';
import { PrinterPhoto, PRINTER_PHOTO_INFO, photoModelFor } from '~/components/PrinterPhoto';
import { ThermalPaperCard } from '~/components/ThermalNotice';
import { Group, PageHead, Segmented, Toggle, useToast } from '~/components/ui';
import {
  FAMILY_LABEL,
  FAMILY_NAME_HINT,
  PRINTER_FAMILIES,
  PrinterError,
  canConnectAgain,
  cancelPrint,
  connectPrinter,
  disconnectPrinter,
  printSelfTest,
  printTestPage,
  printerSupport,
  setPrinterSettings,
  usePaperSetup,
  usePrinter,
  usePrinterSettings,
  type PaperType,
  type PrinterFamily,
  type TransportKind,
} from '~/lib/printer';

const PAPER_OPTIONS: { value: PaperType; label: string }[] = [
  { value: 'continuous', label: 'Roll' },
  { value: 'gap', label: 'Labels' },
  { value: 'blackmark', label: 'Black mark' },
  { value: 'tattoo', label: 'Tattoo' },
];
/** The A4 printers: paper that is neither a plain roll nor A4 sheets. */
// Black mark paper is one of the normal papers now (PaperFields).
const SPECIAL_OPTIONS = PAPER_OPTIONS.filter((option) => option.value !== 'blackmark' && (LABEL_PAPER || option.value !== 'gap')).map((option) => (option.value === 'continuous' ? { ...option, label: 'None' } : option));
const FEED_OPTIONS = [
  { value: 40, label: 'Short' },
  { value: 80, label: 'Normal' },
  { value: 200, label: 'Long' },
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
  const paper = usePaperSetup();
  const support = printerSupport();
  const [anyDevice, setAnyDevice] = useState(false);
  // Computers reach the printer as a paired Bluetooth serial port; Android Chrome only has Web Bluetooth.
  const [via, setVia] = useState<TransportKind>(() => (support.serial && (support.platform === 'desktop' || !support.ble) ? 'serial' : 'ble'));
  const [toast, showToast] = useToast();

  const busy = printer.status === 'connecting' || printer.status === 'printing';
  const connected = Boolean(printer.device);
  const labelPrinter = printer.device?.model === 'TSPL';
  const connectedPhoto = photoModelFor(printer.device?.family);

  const run = async (action: () => Promise<unknown>, success?: string) => {
    try {
      await action();
      if (success) showToast(success);
    } catch (error) {
      // Dismissed choosers and cancelled prints are not errors worth a toast; the rest show on the page.
      if (error instanceof PrinterError && error.code === 'cancelled') return;
    }
  };

  const connect = (family: PrinterFamily) =>
    run(() => connectPrinter(via, { family, anyDevice: via === 'ble' ? anyDevice : undefined }), `${FAMILY_LABEL[family]} connected`);
  const canConnect = via === 'ble' ? support.ble : support.serial;

  const checks = [
    { label: 'Finding printers nearby over Bluetooth', ok: support.ble },
    { label: 'Printers paired with this computer, or on a USB cable', ok: support.serial },
    { label: 'Secure page (https)', ok: support.secureContext },
  ];

  return (
    <>
      <PageHead title="Printer" caption="Print straight to a Seznik printer over Bluetooth." />
      <div className="editor" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))' }}>
        <div className="editor-form fade-in">
          <Group title="Connect" icon={<Bluetooth size={18} />}>
            {connected && connectedPhoto ? (
              <div className="printer-setup-photo is-on">
                <PrinterPhoto model={connectedPhoto} float />
                <div className="printer-setup-photo-text">
                  <b>{PRINTER_PHOTO_INFO[connectedPhoto].name}</b>
                  <span className="small muted">Connected · {printer.device?.name ?? ''}</span>
                </div>
              </div>
            ) : (
              <div className="printer-family-pick" role="group" aria-label="Which printer do you have?">
                {PRINTER_FAMILIES.map((family) => (
                  <button
                    key={family}
                    type="button"
                    className={`printer-family ${settings.family === family ? 'is-last' : ''}`}
                    disabled={!canConnect || busy}
                    onClick={() => connect(family)}>
                    <span className="printer-family-photo">
                      <PrinterPhoto model={family} />
                    </span>
                    <b>Connect {FAMILY_LABEL[family]}</b>
                    <span className="small muted">Names start with {FAMILY_NAME_HINT[family]}</span>
                  </button>
                ))}
              </div>
            )}
            {/* Only when nothing works: one missing way is normal, and a red cross would look like a fault. */}
            {support.any ? null : <div className="list">
              {checks.map((item) => (
                <div key={item.label} className="list-row" style={{ padding: '4px 0' }}>
                  {item.ok ? <Check size={18} color="var(--green)" /> : <X size={18} color="var(--danger)" />}
                  <span className="small">{item.label}</span>
                </div>
              ))}
            </div>}

            {!support.any ? (
              <div className="notice">
                {support.platform === 'ios'
                  ? 'iPhone and iPad browsers cannot reach Bluetooth printers: Safari has no Web Bluetooth, and Chrome and Edge on iOS use Safari’s engine. Use Save PDF and print from the Seznik A4 app on Android, or use a computer.'
                  : 'This browser cannot reach Bluetooth printers. Open this page in Chrome or Edge (Android, Windows, macOS, Linux or ChromeOS).'}
              </div>
            ) : null}

            {support.ble && support.serial ? (
              <Segmented
                label="How to connect"
                value={via}
                options={[
                  { value: 'serial' as TransportKind, label: 'Paired or USB cable' },
                  { value: 'ble' as TransportKind, label: 'Search nearby' },
                ]}
                onChange={setVia}
              />
            ) : null}
            {via === 'serial' && support.serial ? (
              <p className="small muted">
                <Cable size={14} style={{ verticalAlign: '-2px' }} /> Pair the printer in this computer’s Bluetooth settings first. The browser
                may show port numbers instead of names. If you are not sure which one, try each in turn.
              </p>
            ) : null}
            {via === 'ble' && support.ble ? <Toggle label="Not listed? Show every Bluetooth device nearby" checked={anyDevice} onChange={setAnyDevice} /> : null}
            {printer.status === 'connecting' ? (
              <p className="small muted" role="status">
                {printer.tries ? `The printer let go. Trying again, ${printer.tries.turn} of ${printer.tries.of}. Keep it on and close…` : 'Pick the printer in the browser’s list…'}
              </p>
            ) : null}
            {printer.error ? (
              <div className="notice" role="alert">
                <p style={{ margin: 0 }}>{printer.error}</p>
                {!connected && !busy && canConnectAgain() ? (
                  <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 10 }} onClick={() => run(() => connectPrinter('ble', { again: true, family: settings.family }), 'Printer connected')}>
                    Try again
                  </button>
                ) : null}
              </div>
            ) : null}
          </Group>

          {printer.device ? (
            <Group title="Connected printer" icon={<Printer size={18} />}>
              <div className="list-row" style={{ padding: 0 }}>
                <div className="grow" style={{ flex: 1 }}>
                  <b>{printer.device.name}</b>
                  <p className="small muted">
                    {printer.device.modelLabel} · {printer.device.transport === 'ble' ? 'Bluetooth' : 'Paired or USB cable'}
                  </p>
                </div>
                <span className="pill">{STATUS_TEXT[printer.status]}</span>
              </div>
              <PrinterBattery full />
              {printer.progress ? (
                <div className="field">
                  <span>
                    {printer.progress.phase === 'preparing'
                      ? 'Preparing'
                      : printer.progress.phase === 'waiting'
                        ? 'Put in a sheet for'
                        : printer.progress.phase === 'sending'
                          ? 'Sending'
                          : 'Printing'}{' '}
                    page{' '}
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
              <div className="printer-actions">
                <button className="btn btn-primary" disabled={busy} onClick={() => run(() => printTestPage(), 'Test page printed')}>
                  <Printer size={18} /> Print test page
                </button>
                {printer.status === 'printing' ? (
                  <button className="btn btn-ghost" disabled={printer.cancelling} onClick={() => cancelPrint()}>
                    {printer.cancelling ? 'Stopping after this page…' : 'Stop after this page'}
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
            <Segmented label="Darkness" value={settings.density} options={DARKNESS_OPTIONS} onChange={(density) => setPrinterSettings({ density })} />
            {labelPrinter ? null : <PaperFields />}
            <Segmented
              label={labelPrinter ? 'Paper' : 'Special paper'}
              value={settings.paper}
              options={labelPrinter ? PAPER_OPTIONS : SPECIAL_OPTIONS}
              onChange={(paper) => setPrinterSettings({ paper })}
            />
            {settings.paper === 'continuous' && (labelPrinter || paper.kind === 'roll') ? (
              <Segmented label="Paper fed after printing" value={settings.feedDots} options={FEED_OPTIONS} onChange={(feedDots) => setPrinterSettings({ feedDots })} />
            ) : null}
            <Toggle label="Smooth greys (for photos)" checked={settings.dither} onChange={(dither) => setPrinterSettings({ dither })} />
          </Group>
        </div>

        <div className="editor-form fade-in">
          <Group title="Which devices can connect" icon={<Smartphone size={18} />}>
            <p className="small">
              <b>Windows, Mac, Linux or Chromebook (Chrome or Edge):</b> pair the printer in the computer’s Bluetooth settings first, then
              press <b>Connect A4 Lite</b> or <b>Connect A4 HD</b> and pick its port. This is the same classic Bluetooth link the phone
              app uses.
            </p>
            <p className="small">
              <b>Android (Chrome):</b> press the button for your printer. The list shows only Seznik printers (A4 Lite names start with
              Seznik_A4lite_ or C80, A4 HD names with A80). This only finds printers that also offer Bluetooth LE; if yours does not
              show up, print from the Seznik A4 app instead. If your Chrome offers <b>Bluetooth serial</b>, that works too.
            </p>
            <p className="small">
              <b>iPhone and iPad:</b> not possible from the browser. Safari has no Web Bluetooth, and every iOS browser uses Safari’s
              engine. Use <b>Save PDF</b> and print from an Android phone or a computer.
            </p>
            <p className="small muted">Firefox has neither Web Bluetooth nor Web Serial. Only one phone or computer can be connected to the printer at a time.</p>
          </Group>
          <Group title="Other printers" icon={<Monitor size={18} />}>
            <p className="small">
              Every tool also has an <b>Other printer</b> button. It opens the browser’s print window, for any printer this computer already uses.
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
