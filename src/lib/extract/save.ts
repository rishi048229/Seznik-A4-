import { Directory, File } from 'expo-file-system';
import * as XLSX from 'xlsx';

/** Asks for a folder (Downloads, Documents…) and writes the file there. Resolves false if cancelled. */
export async function saveToPhone(name: string, mimeType: string, content: string | Uint8Array) {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    return false;
  }
  if (!folder) return false;
  const file = folder.createFile(name, mimeType);
  await file.write(content);
  return true;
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
