/**
 * Windows metafiles (EMF / WMF) inside office files. Browsers cannot draw them, but most of the ones in Word
 * and PowerPoint files only wrap one bitmap (a pasted screenshot, a logo, a scanned stamp). This finds that
 * bitmap and returns it as a normal picture. Real vector drawings return null.
 */

const u32 = (b: Uint8Array, o: number) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
const u16 = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8);

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function toBase64(bytes: Uint8Array) {
  const out: string[] = [];
  let part = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    part += B64[a >> 2] + B64[((a & 3) << 4) | ((b ?? 0) >> 4)] + (b === undefined ? '=' : B64[((b & 15) << 2) | ((c ?? 0) >> 6)]) + (c === undefined ? '=' : B64[c & 63]);
    if (part.length > 32768) {
      out.push(part);
      part = '';
    }
  }
  out.push(part);
  return out.join('');
}

/** A device-independent bitmap (header, palette, rows) as a .bmp file. */
export function dibToBmp(dib: Uint8Array): Uint8Array | null {
  if (dib.length < 40) return null;
  const header = u32(dib, 0);
  if (header < 40 || header > 124) return null;
  const bits = u16(dib, 14);
  const compression = u32(dib, 16);
  if (![1, 4, 8, 16, 24, 32].includes(bits)) return null;
  const used = u32(dib, 32);
  const palette = bits <= 8 ? (used || 1 << bits) * 4 : 0;
  const masks = compression === 3 && header === 40 ? 12 : 0;
  const offset = 14 + header + masks + palette;
  const out = new Uint8Array(14 + dib.length);
  out[0] = 0x42;
  out[1] = 0x4d;
  const put = (at: number, v: number) => {
    out[at] = v & 255;
    out[at + 1] = (v >> 8) & 255;
    out[at + 2] = (v >> 16) & 255;
    out[at + 3] = (v >>> 24) & 255;
  };
  put(2, out.length);
  put(10, offset);
  out.set(dib, 14);
  return out;
}

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const starts = (b: Uint8Array, at: number, sig: number[]) => sig.every((v, i) => b[at + i] === v);

/** A whole PNG or JPEG stored inside other data (EMF+ keeps the original file). */
function embeddedFile(b: Uint8Array): { mime: string; data: Uint8Array } | null {
  for (let i = 0; i + 12 < b.length; i += 1) {
    if (b[i] === 0x89 && starts(b, i, PNG)) {
      for (let k = i + 8; k + 12 <= b.length; ) {
        const len = ((b[k] << 24) | (b[k + 1] << 16) | (b[k + 2] << 8) | b[k + 3]) >>> 0;
        const end = k + 12 + len;
        if (end > b.length) break;
        if (b[k + 4] === 0x49 && b[k + 5] === 0x45 && b[k + 6] === 0x4e && b[k + 7] === 0x44) return { mime: 'image/png', data: b.subarray(i, end) };
        k = end;
      }
    }
    if (b[i] === 0xff && b[i + 1] === 0xd8 && b[i + 2] === 0xff && b[i + 3] >= 0xe0) {
      for (let k = b.length - 2; k > i + 100; k -= 1) if (b[k] === 0xff && b[k + 1] === 0xd9) return { mime: 'image/jpeg', data: b.subarray(i, k + 2) };
    }
  }
  return null;
}

export function metafilePicture(b: Uint8Array): string | null {
  const uri = (mime: string, data: Uint8Array) => `data:${mime};base64,${toBase64(data)}`;
  const file = embeddedFile(b);
  if (file) return uri(file.mime, file.data);
  let best: Uint8Array | null = null;
  const keep = (dib: Uint8Array) => {
    if (!best || dib.length > best.length) best = dib;
  };
  if (u32(b, 0) === 1 && u32(b, 40) === 0x464d4520) {
    // EMF: BITBLT 76, STRETCHBLT 77, SETDIBITSTODEVICE 80, STRETCHDIBITS 81.
    const at: Record<number, number> = { 76: 84, 77: 84, 80: 48, 81: 48 };
    for (let o = 0; o + 8 <= b.length; ) {
      const type = u32(b, o);
      const size = u32(b, o + 4);
      if (size < 8 || o + size > b.length) break;
      const f = at[type];
      if (f && size > f + 16) {
        const offH = u32(b, o + f);
        const lenH = u32(b, o + f + 4);
        const offB = u32(b, o + f + 8);
        const lenB = u32(b, o + f + 12);
        if (lenH && lenB && offH + lenH <= size && offB + lenB <= size) {
          const dib = new Uint8Array(lenH + lenB);
          dib.set(b.subarray(o + offH, o + offH + lenH));
          dib.set(b.subarray(o + offB, o + offB + lenB), lenH);
          keep(dib);
        }
      }
      if (type === 14) break;
      o += size;
    }
  } else {
    // WMF, with or without the 22-byte placeable header: DIBSTRETCHBLT 0x0b41, STRETCHDIB 0x0f43.
    let o = u32(b, 0) === 0x9ac6cdd7 ? 22 : 0;
    if (u16(b, o + 2) !== 9) return null;
    o += 18;
    while (o + 6 <= b.length) {
      const size = u32(b, o) * 2;
      const fn = u16(b, o + 4);
      if (size < 6 || o + size > b.length) break;
      if (fn === 0x0f43 && size > 68) keep(b.subarray(o + 28, o + size));
      if (fn === 0x0b41 && size > 66) keep(b.subarray(o + 26, o + size));
      if (fn === 0) break;
      o += size;
    }
  }
  const bmp = best ? dibToBmp(best) : null;
  return bmp ? uri('image/bmp', bmp) : null;
}
