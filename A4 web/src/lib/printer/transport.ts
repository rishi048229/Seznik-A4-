import { BLE_GAP_MS, FAMILY_BLE_PREFIXES, SPP_GAP_MS, SPP_PACKET, SPP_UUID, GATT_PROFILES, bleChunkSizeFor, gattProfilesFor, type PrinterFamily } from './protocol';
import { webBluetooth, webSerial, type BtCharacteristic, type BtDevice, type BtGattServer, type SerialPortLike } from './web-apis';

export type TransportKind = 'ble' | 'serial';

/** A byte pipe to the printer. */
export type Transport = {
  kind: TransportKind;
  /** The Bluetooth name, or a description of the port when the browser gives no name. */
  name: string | null;
  /** Writes bytes in the SDK's packet sizes and pacing. `onSent` reports bytes written so far. */
  write(data: Uint8Array, options?: { signal?: AbortSignal; onSent?: (sent: number) => void }): Promise<void>;
  /** Bytes from the printer, as they arrive (a reply may come in pieces). */
  onData(listener: (data: Uint8Array) => void): () => void;
  onDisconnect(listener: () => void): () => void;
  close(): Promise<void>;
};

export class PrinterError extends Error {
  constructor(
    message: string,
    readonly code: 'unsupported' | 'cancelled' | 'not-found' | 'connection' | 'printer' | 'timeout' | 'paper-edge' = 'printer'
  ) {
    super(message);
    this.name = 'PrinterError';
  }
}

/**
 * Timers of a tab nobody looks at run once a second at most, which would turn the 10 ms between two writes into minutes
 * per page: the printer gives up half way. A worker's timers keep their pace, so a hidden tab waits with one.
 */
let clock: Worker | null | undefined;
let ticks = 0;
const ticking = new Map<number, () => void>();
function startClock(): Worker | null {
  if (clock !== undefined) return clock;
  try {
    const url = URL.createObjectURL(new Blob(['onmessage=(e)=>setTimeout(()=>postMessage(e.data[0]),e.data[1])'], { type: 'text/javascript' }));
    const worker = new Worker(url);
    worker.onmessage = (event: MessageEvent<number>) => {
      const tick = ticking.get(event.data);
      ticking.delete(event.data);
      tick?.();
    };
    worker.onerror = () => {
      clock = null;
      // Whoever waits on it goes on at once: a short wait lost is better than a print that hangs.
      const waiting = [...ticking.values()];
      ticking.clear();
      waiting.forEach((tick) => tick());
    };
    clock = worker;
  } catch {
    clock = null;
  }
  return clock;
}
/** setTimeout that keeps its pace in a hidden tab. Returns stop. */
function after(ms: number, run: () => void): () => void {
  const worker = typeof document !== 'undefined' && document.hidden ? startClock() : null;
  if (!worker) {
    const timer = setTimeout(run, ms);
    return () => clearTimeout(timer);
  }
  const id = ++ticks;
  ticking.set(id, run);
  worker.postMessage([id, ms]);
  return () => void ticking.delete(id);
}

export const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new PrinterError('Printing was cancelled.', 'cancelled'));
      return;
    }
    const stop = after(ms, () => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    });
    const onAbort = () => {
      stop();
      reject(new PrinterError('Printing was cancelled.', 'cancelled'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });

function checkAbort(signal?: AbortSignal) {
  if (signal?.aborted) throw new PrinterError('Printing was cancelled.', 'cancelled');
}

/** A printer that takes no more bytes for this long has stalled (as in the phone app). */
const STALL_MS = 60_000;
const STALLED = 'The printer stopped taking data. Turn it off and on, connect again and print.';
/** Closing a dead link must not hang the page. */
const CLOSE_MS = 4_000;
const settle = (promise: Promise<unknown> | undefined) => Promise.race([Promise.resolve(promise).catch(() => undefined), sleep(CLOSE_MS)]);

/** Small event hub for data and disconnect listeners. */
function hub<T>() {
  const listeners = new Set<(value: T) => void>();
  return {
    add(listener: (value: T) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    emit(value: T) {
      // A copy: a listener may close the link, which clears the set, and the rest must still hear.
      [...listeners].forEach((listener) => listener(value));
    },
    clear() {
      listeners.clear();
    },
  };
}

/* ---------- Web Bluetooth (BLE GATT) ---------- */

/**
 * Name prefixes for the chooser: only Seznik A4 Lite (seznik_A4lite_…) and A4 HD (A80…) printers are offered.
 * Printers that advertise under another name need `anyDevice`.
 */
export const BLE_NAME_PREFIXES = [...FAMILY_BLE_PREFIXES['a4-lite'], ...FAMILY_BLE_PREFIXES['a4-hd']];

/**
 * Services the page may open. The browser only exposes services listed here. The first three are
 * the SDK's own profiles; the last two are layouts many other BLE thermal printers use, tried only
 * if none of the SDK's is present (an assumption, not from the SDK).
 */
const FALLBACK_SERVICES = ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2'];
const OPTIONAL_SERVICES = [...GATT_PROFILES.map((profile) => profile.service), ...FALLBACK_SERVICES];

/** Writes between two confirmed ones: about 1.5 KB, less than the printer keeps in memory. */
const CONFIRM_EVERY = 8;

/** Android Chrome cannot raise the ATT MTU from the page, so its writes are 20 bytes at worst. */
const BLE_MIN_CHUNK = 20;

/** The printer picked last. The browser lets the page open it again without its list. */
let lastDevice: BtDevice | null = null;
export const canReconnectBle = () => Boolean(lastDevice?.gatt);
/** It cannot be reached any more: the next connect shows the list again. */
export const forgetBle = () => {
  lastDevice = null;
};

/** How often a connection is tried, and the wait before each new try: many printers drop the first one or two. */
const BLE_TRIES = 4;
const BLE_RETRY_MS = [0, 700, 1500, 3000];
const FIND_MS = 12_000;
const NOTIFY_MS = 5_000;

export type BleOptions = {
  anyDevice?: boolean;
  family?: PrinterFamily;
  /** Open the printer picked last, without the browser's list. */
  again?: boolean;
  /** Called as each try starts, from 1. */
  onTry?: (turn: number, of: number) => void;
};

async function pickDevice(options: BleOptions): Promise<BtDevice> {
  if (options.again && lastDevice?.gatt) return lastDevice;
  const bluetooth = webBluetooth();
  if (!bluetooth) throw new PrinterError('This browser has no Web Bluetooth. Use Chrome or Edge on Android, Windows, macOS or ChromeOS.', 'unsupported');
  try {
    return await bluetooth.requestDevice(
      options.anyDevice
        ? { acceptAllDevices: true, optionalServices: OPTIONAL_SERVICES }
        : { filters: (options.family ? FAMILY_BLE_PREFIXES[options.family] : BLE_NAME_PREFIXES).map((namePrefix) => ({ namePrefix })), optionalServices: OPTIONAL_SERVICES }
    );
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotFoundError') throw new PrinterError('No printer was picked.', 'cancelled');
    throw new PrinterError(errorText(error, 'Could not open the Bluetooth chooser.'), 'connection');
  }
}

export async function connectBle(options: BleOptions = {}): Promise<Transport> {
  const device = await pickDevice(options);
  if (!device.gatt) throw new PrinterError('This device has no GATT server.', 'connection');
  lastDevice = device;
  let failure: unknown = null;
  for (let turn = 0; turn < BLE_TRIES; turn++) {
    if (turn > 0) await sleep(BLE_RETRY_MS[turn]);
    options.onTry?.(turn + 1, BLE_TRIES);
    try {
      return await openBle(device, device.gatt);
    } catch (error) {
      failure = error;
      // A half-open connection would refuse the next try.
      device.gatt.disconnect();
      // It answered and is no printer we know: once more in case its list was cut short, then stop.
      if (error instanceof PrinterError && error.code === 'not-found' && turn >= 1) throw error;
    }
  }
  if (failure instanceof PrinterError && failure.code === 'not-found') throw failure;
  throw new PrinterError(
    'The printer did not hold the Bluetooth connection. Close the Seznik app on any phone near it, turn the printer off and on, and press Try again.',
    'connection'
  );
}

async function openBle(device: BtDevice, gatt: BtGattServer): Promise<Transport> {
  const name = device.name ?? null;

  const dropped = 'The printer disconnected while connecting.';
  // Connecting later than this would hold the printer with no page using it.
  const server = await withTimeout(gatt.connect(), 15_000, 'The printer did not accept the Bluetooth connection.', () => gatt.disconnect());
  const found = await withTimeout(findChannel(server, name ?? ''), FIND_MS, dropped);
  if (!found) {
    if (!gatt.connected) throw new PrinterError(dropped, 'connection');
    throw new PrinterError(
      'Connected, but this device has none of the printer services the Seznik SDK knows. It may only speak classic Bluetooth: choose "Paired or USB cable" instead.',
      'not-found'
    );
  }

  const data = hub<Uint8Array>();
  const gone = hub<void>();
  const notifiers: BtCharacteristic[] = [];
  const onValue = (event: Event) => {
    const value = (event.target as BtCharacteristic | null)?.value;
    if (value) data.emit(new Uint8Array(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength)));
  };
  // Some of these printers count on a second channel how many writes they still have room for ([1, n]), and say their
  // packet size there ([2, …]). A printer that never sends it is paced by time and by confirmed writes instead.
  let credits: number | null = null;
  const onExtra = (event: Event) => {
    const value = (event.target as BtCharacteristic | null)?.value;
    if (value?.byteLength === 2 && value.getUint8(0) === 1) credits = (credits ?? 0) + value.getUint8(1);
    else if (!(value?.byteLength === 3 && value.getUint8(0) === 2)) onValue(event);
  };
  const listenerFor = (characteristic: BtCharacteristic) => (characteristic === found.credit ? onExtra : onValue);
  for (const characteristic of found.notify) {
    try {
      // Listening first: the first credits can come at once.
      characteristic.addEventListener('characteristicvaluechanged', listenerFor(characteristic));
      await withTimeout(characteristic.startNotifications(), NOTIFY_MS, dropped);
      notifiers.push(characteristic);
    } catch {
      // A printer without notifications can still print; replies just never come.
    }
  }

  let closed = false;
  const onGone = () => {
    if (closed) return;
    closed = true;
    gone.emit();
  };
  device.addEventListener('gattserverdisconnected', onGone);
  if (!gatt.connected) {
    device.removeEventListener('gattserverdisconnected', onGone);
    throw new PrinterError(dropped, 'connection');
  }

  const write = found.write;
  const withoutResponse = write.properties.writeWithoutResponse;
  /** Every few packets one that the printer has to confirm, so the ones before it cannot pile up and get lost. */
  const canConfirm = withoutResponse && write.properties.write;
  let confirmWorks = canConfirm;
  let chunk = bleChunkSizeFor(name ?? '');

  return {
    kind: 'ble',
    name,
    async write(bytes, { signal, onSent } = {}) {
      let offset = 0;
      let count = 0;
      while (offset < bytes.length) {
        checkAbort(signal);
        if (closed) throw new PrinterError('The printer disconnected.', 'connection');
        // No room left: wait for the printer to say there is. After 5 s without a word it is paced by time again.
        for (let waited = 0; credits !== null && credits <= 0; waited += 10) {
          if (closed) throw new PrinterError('The printer disconnected.', 'connection');
          if (waited >= 5000) credits = null;
          else await sleep(10, signal);
        }
        const piece = bytes.slice(offset, offset + chunk);
        const confirm = !withoutResponse || (confirmWorks && credits === null && (count % CONFIRM_EVERY === CONFIRM_EVERY - 1 || offset + chunk >= bytes.length));
        try {
          await withTimeout(confirm ? write.writeValueWithResponse(piece) : write.writeValueWithoutResponse(piece), STALL_MS, STALLED);
        } catch (error) {
          if (confirm && withoutResponse && !closed && !(error instanceof PrinterError && error.code === 'timeout')) {
            // It says it can confirm but does not: this piece goes again the plain way.
            confirmWorks = false;
            continue;
          }
          if (error instanceof PrinterError && error.code === 'timeout') throw error;
          // Too long for the link's MTU (Android): retry this piece smaller.
          if (chunk > BLE_MIN_CHUNK && !closed) {
            chunk = Math.max(BLE_MIN_CHUNK, chunk >> 1);
            continue;
          }
          throw new PrinterError(errorText(error, 'Writing to the printer failed.'), 'connection');
        }
        offset += piece.length;
        count += 1;
        if (credits !== null) credits -= 1;
        onSent?.(offset);
        // The SDK waits 10 ms after every 182-byte write; scale the wait to smaller writes. Twice that when nothing tells
        // us how full the printer is: a page with lost bytes stops half way.
        const gap = credits === null && !confirmWorks && withoutResponse ? BLE_GAP_MS * 2 : BLE_GAP_MS;
        await sleep(Math.max(1, Math.round((gap * piece.length) / 182)), signal);
      }
    },
    onData: data.add,
    onDisconnect: gone.add,
    async close() {
      // Whoever is still waiting for this printer must hear it is gone.
      onGone();
      device.removeEventListener('gattserverdisconnected', onGone);
      for (const characteristic of notifiers) {
        characteristic.removeEventListener('characteristicvaluechanged', listenerFor(characteristic));
        if (gatt.connected) await settle(characteristic.stopNotifications());
      }
      if (gatt.connected) gatt.disconnect();
      data.clear();
      gone.clear();
    },
  };
}

type Channel = { write: BtCharacteristic; notify: BtCharacteristic[]; credit?: BtCharacteristic };

async function findChannel(server: BtGattServer, name: string): Promise<Channel | null> {
  for (const profile of gattProfilesFor(name)) {
    try {
      const service = await server.getPrimaryService(profile.service);
      const write = await service.getCharacteristic(profile.write);
      const notify = [await service.getCharacteristic(profile.notify)];
      let credit: BtCharacteristic | undefined;
      if (profile.extraNotify) {
        const extra = await service.getCharacteristic(profile.extraNotify).catch(() => null);
        if (extra) {
          notify.push(extra);
          credit = extra;
        }
      }
      return { write, credit, notify: notify.filter((item, i, all) => all.indexOf(item) === i && (item.properties.notify || item.properties.indicate)) };
    } catch {
      // Not this layout: try the next.
      if (!server.connected) return null;
    }
  }
  for (const uuid of FALLBACK_SERVICES) {
    try {
      const service = await server.getPrimaryService(uuid);
      const characteristics = await service.getCharacteristics();
      const write = characteristics.find((item) => item.properties.writeWithoutResponse || item.properties.write);
      if (!write) continue;
      return { write, notify: characteristics.filter((item) => item.properties.notify || item.properties.indicate) };
    } catch {
      // Not present.
    }
  }
  return null;
}

/* ---------- Web Serial (classic Bluetooth SPP, USB) ---------- */

export async function connectSerial(): Promise<Transport> {
  const serial = webSerial();
  if (!serial) throw new PrinterError('This browser has no Web Serial. Use Chrome or Edge on a computer.', 'unsupported');

  let port: SerialPortLike;
  try {
    // Listing the SPP service lets Chrome (117+) offer paired Bluetooth printers next to COM ports.
    port = await serial.requestPort({ allowedBluetoothServiceClassIds: [SPP_UUID] });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotFoundError') throw new PrinterError('No port was picked.', 'cancelled');
    throw new PrinterError(errorText(error, 'Could not open the port chooser.'), 'connection');
  }
  try {
    // RFCOMM ignores the baud rate; a USB serial printer would use it.
    await withTimeout(port.open({ baudRate: 115200, bufferSize: 64 * 1024 }), 20_000, 'The printer did not open the connection.', () => void port.close().catch(() => undefined));
  } catch (error) {
    throw new PrinterError(
      errorText(error, 'Could not open the port.') + ' Is the printer on, paired, and not connected to another app or phone?',
      'connection'
    );
  }

  const data = hub<Uint8Array>();
  const gone = hub<void>();
  let closed = false;
  const onGone = () => {
    if (closed) return;
    closed = true;
    gone.emit();
  };
  port.addEventListener('disconnect', onGone);

  const reader = port.readable?.getReader() ?? null;
  const reading = (async () => {
    if (!reader) return;
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value && value.length) data.emit(value);
      }
    } catch {
      // A read error means the link dropped.
    }
    reader.releaseLock();
    // So does the end of the stream, unless close() ended it (then this does nothing).
    onGone();
  })();

  let writer: WritableStreamDefaultWriter<Uint8Array> | null = null;

  const info = port.getInfo();
  const name = info.bluetoothServiceClassId ? 'Bluetooth serial port' : info.usbVendorId ? 'USB serial port' : 'Serial port';

  return {
    kind: 'serial',
    name,
    async write(bytes, { signal, onSent } = {}) {
      if (!port.writable) throw new PrinterError('The port is not writable.', 'connection');
      if (writer) throw new PrinterError('The printer is still printing.');
      const mine = port.writable.getWriter();
      writer = mine;
      try {
        let offset = 0;
        while (offset < bytes.length) {
          checkAbort(signal);
          if (closed) throw new PrinterError('The printer disconnected.', 'connection');
          const piece = bytes.slice(offset, offset + SPP_PACKET);
          await withTimeout(mine.write(piece), STALL_MS, STALLED);
          offset += piece.length;
          onSent?.(offset);
          await sleep(SPP_GAP_MS, signal);
        }
      } catch (error) {
        if (closed) throw new PrinterError('The printer disconnected.', 'connection');
        if (error instanceof PrinterError) throw error;
        throw new PrinterError(errorText(error, 'Writing to the printer failed.'), 'connection');
      } finally {
        mine.releaseLock();
        if (writer === mine) writer = null;
      }
    },
    onData: data.add,
    onDisconnect: gone.add,
    async close() {
      onGone();
      port.removeEventListener('disconnect', onGone);
      // The port only closes once nothing is reading or writing; a stalled write has to be thrown away.
      if (writer) await settle(writer.abort());
      else if (port.writable && !port.writable.locked) await settle(port.writable.abort());
      await settle(reader?.cancel());
      await settle(reading);
      await settle(port.close());
      data.clear();
      gone.clear();
    },
  };
}

/* ---------- Helpers ---------- */

export function errorText(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  return fallback;
}

/** `onLate` undoes a result that arrives after the time was up. */
function withTimeout<T>(promise: Promise<T>, ms: number, message: string, onLate?: () => void) {
  return new Promise<T>((resolve, reject) => {
    let late = false;
    const timer = setTimeout(() => {
      late = true;
      reject(new PrinterError(message, 'timeout'));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        if (late) onLate?.();
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof PrinterError ? error : new PrinterError(errorText(error, message), 'connection'));
      }
    );
  });
}
