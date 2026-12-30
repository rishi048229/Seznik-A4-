import { Directory, File, Paths } from 'expo-file-system';
import { shareBridge } from 'thermal-printer';
import * as XLSX from 'xlsx';

let seq = 0;

/**
 * Saves a file where the person can find it without the app: Download/A4 Seznik in the phone's storage. Phones that
 * cannot (Android 9 and older, iPhone) are asked for a folder. Resolves to where it went, or null if cancelled.
 */
export async function saveToPhone(name: string, mimeType: string, content: string | Uint8Array): Promise<string | null> {
  seq += 1;
  const temp = new Directory(Paths.cache, `save-${Date.now()}-${seq}`);
  temp.create({ intermediates: true });
  try {
    const file = new File(temp, 'out');
    file.create();
    file.write(content);
    return await saveFileToPhone(file.uri, name, mimeType);
  } finally {
    if (temp.exists) temp.delete();
  }
}

/** The same for a file that already exists in the app's cache or documents. */
export async function saveFileToPhone(uri: string, name: string, mimeType: string): Promise<string | null> {
  const saved = await shareBridge.saveToPhone({ uri, name, mimeType });
  if (saved) return saved;
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    return null;
  }
  if (!folder) return null;
  const file = folder.createFile(name, mimeType);
  file.write(await new File(uri).bytes());
  return 'the folder you picked';
}

/** "1,150.00" becomes a real number so Excel can add it up; codes like "007" and long IDs stay as typed. */
function cellValue(text: string): string | number {
  const value = text.trim();
  if (!/^-?(0|[1-9]\d{0,2}(,\d{2,3})*|[1-9]\d*)(\.\d+)?$/.test(value)) return text;
  const digits = value.replaceAll(',', '');
  return digits.replace(/\D/g, '').length > 11 ? text : Number(digits);
}

export function rowsToXlsx(rows: string[][]) {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows.map((row) => row.map(cellValue))), 'Extracted');
  const data = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Uint8Array(data);
}

/** Rows of the first sheet of an Excel or CSV file. */
export async function readSheetRows(uri: string): Promise<{ sheets: string[]; rows: string[][] }> {
  const bytes = await new File(uri).bytes();
  const book = XLSX.read(bytes, { type: 'array' });
  const first = book.SheetNames[0];
  const rows = first
    ? (XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[first], { header: 1, blankrows: false, defval: '' }) as unknown[][])
    : [];
  return { sheets: book.SheetNames, rows: rows.map((row) => row.map((value) => (value == null ? '' : String(value)))) };
}

export function safeFileName(title: string, extension: string) {
  const base = title.replace(/\.[a-z0-9]+$/i, '').replace(/[^\w\- ]+/g, '').trim().slice(0, 40) || 'extracted';
  return `${base}.${extension}`;
}
