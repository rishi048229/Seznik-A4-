/**
 * The parts of Web Bluetooth and Web Serial this driver uses. Declared locally (not as globals)
 * so they never clash with @types/web-bluetooth or @types/w3c-web-serial if those are added later.
 */

export type BluetoothUuid = string | number;

export interface BtCharacteristicProperties {
  readonly write: boolean;
  readonly writeWithoutResponse: boolean;
  readonly notify: boolean;
  readonly indicate: boolean;
}

export interface BtCharacteristic extends EventTarget {
  readonly uuid: string;
  readonly properties: BtCharacteristicProperties;
  readonly value?: DataView;
  writeValueWithoutResponse(value: BufferSource): Promise<void>;
  writeValueWithResponse(value: BufferSource): Promise<void>;
  startNotifications(): Promise<BtCharacteristic>;
  stopNotifications(): Promise<BtCharacteristic>;
}

export interface BtService {
  readonly uuid: string;
  getCharacteristic(uuid: BluetoothUuid): Promise<BtCharacteristic>;
  getCharacteristics(uuid?: BluetoothUuid): Promise<BtCharacteristic[]>;
}

export interface BtGattServer {
  readonly connected: boolean;
  connect(): Promise<BtGattServer>;
  disconnect(): void;
  getPrimaryService(uuid: BluetoothUuid): Promise<BtService>;
}

export interface BtDevice extends EventTarget {
  readonly id: string;
  readonly name?: string;
  readonly gatt?: BtGattServer;
}

export type BtRequestOptions =
  | { filters: ({ namePrefix?: string; name?: string; services?: BluetoothUuid[] })[]; optionalServices?: BluetoothUuid[] }
  | { acceptAllDevices: true; optionalServices?: BluetoothUuid[] };

export interface WebBluetooth {
  getAvailability?(): Promise<boolean>;
  requestDevice(options: BtRequestOptions): Promise<BtDevice>;
}

export interface SerialPortInfo {
  usbVendorId?: number;
  usbProductId?: number;
  bluetoothServiceClassId?: BluetoothUuid;
}

export interface SerialPortLike extends EventTarget {
  readonly readable: ReadableStream<Uint8Array> | null;
  readonly writable: WritableStream<Uint8Array> | null;
  open(options: { baudRate: number; bufferSize?: number }): Promise<void>;
  close(): Promise<void>;
  getInfo(): SerialPortInfo;
}

export interface WebSerial {
  requestPort(options?: {
    filters?: { usbVendorId?: number; usbProductId?: number; bluetoothServiceClassId?: BluetoothUuid }[];
    allowedBluetoothServiceClassIds?: BluetoothUuid[];
  }): Promise<SerialPortLike>;
  getPorts(): Promise<SerialPortLike[]>;
}

type NavigatorExtras = Navigator & { bluetooth?: WebBluetooth; serial?: WebSerial };

export function webBluetooth(): WebBluetooth | undefined {
  return typeof navigator === 'undefined' ? undefined : (navigator as NavigatorExtras).bluetooth;
}

export function webSerial(): WebSerial | undefined {
  return typeof navigator === 'undefined' ? undefined : (navigator as NavigatorExtras).serial;
}
