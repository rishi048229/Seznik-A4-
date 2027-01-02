/**
 * Small JPEG helpers on raw bytes, shared by the phone and the website: read the size out of a file, set its
 * dots per inch, add filler bytes, and take out the camera's "turn me" note. No decoding here.
 */

const isJpeg = (b: Uint8Array) => b.length > 4 && b[0] === 0xff && b[1] === 0xd8;

/** Width and height as written in the file, or null when it is not a complete JPEG. */
export function readJpeg(bytes: Uint8Array): { width: number; height: number } | null {
  if (!isJpeg(bytes) || bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) return null;
  let at = 2;
  while (at + 9 < bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at += 1;
      continue;
    }
    if (marker === 0xda || marker === 0xd9) return null;
    // SOF0–SOF15, except DHT (c4), JPG (c8) and DAC (cc).
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: (bytes[at + 5] << 8) | bytes[at + 6], width: (bytes[at + 7] << 8) | bytes[at + 8] };
    }
    at += 2 + ((bytes[at + 2] << 8) | bytes[at + 3]);
  }
  return null;
}

/** Where the JFIF header ends (right after the start mark when there is none). */
function afterJfif(b: Uint8Array): number {
  return b[2] === 0xff && b[3] === 0xe0 ? 4 + ((b[4] << 8) | b[5]) : 2;
}

/** Writes the dots per inch into the JFIF header, adding the header when the file has none. */
export function setJpegDpi(bytes: Uint8Array, dpi: number): Uint8Array {
  if (!isJpeg(bytes)) return bytes;
  const jfif = bytes[2] === 0xff && bytes[3] === 0xe0 && bytes[6] === 0x4a && bytes[7] === 0x46 && bytes[8] === 0x49 && bytes[9] === 0x46;
  const density = [1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255];
  if (jfif) {
    const out = bytes.slice();
    out.set(density, 13);
    return out;
  }
  const head = [0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, ...density, 0, 0];
  const out = new Uint8Array(bytes.length + head.length);
  out.set(bytes.subarray(0, 2));
  out.set(head, 2);
  out.set(bytes.subarray(2), 2 + head.length);
  return out;
}

/** The most one comment block can hold, with its marker and length. */
const BLOCK = 65_537;

/**
 * The same picture, exactly `size` bytes long: blank comment blocks are put after the header, which every
 * JPEG reader skips. Returns the file unchanged when it is already that long, null when it cannot be done
 * (too long already, or fewer than the 4 bytes a comment needs).
 */
export function padJpeg(bytes: Uint8Array, size: number): Uint8Array | null {
  let left = size - bytes.length;
  if (left === 0) return bytes;
  if (left < 4 || !isJpeg(bytes)) return null;
  const at = afterJfif(bytes);
  const out = new Uint8Array(size);
  out.set(bytes.subarray(0, at));
  let pos = at;
  while (left > 0) {
    let take = Math.min(left, BLOCK);
    // Never leave a tail too short for a block of its own.
    if (left - take > 0 && left - take < 4) take -= 4;
    const length = take - 2;
    out[pos] = 0xff;
    out[pos + 1] = 0xfe;
    out[pos + 2] = length >> 8;
    out[pos + 3] = length & 255;
    out.fill(0x20, pos + 4, pos + take);
    pos += take;
    left -= take;
  }
  out.set(bytes.subarray(at), pos);
  return out;
}

/** Where a JPEG keeps its EXIF orientation (byte offset of the value), or null. */
function orientationSpot(bytes: Uint8Array): { at: number; little: boolean; value: number } | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, Math.min(bytes.byteLength, 262144));
  try {
    let offset = 2;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset);
      const size = view.getUint16(offset + 2);
      if (marker === 0xffe1 && view.getUint32(offset + 4) === 0x45786966) {
        const tiff = offset + 10;
        const little = view.getUint16(tiff) === 0x4949;
        const ifd = tiff + view.getUint32(tiff + 4, little);
        const entries = view.getUint16(ifd, little);
        for (let i = 0; i < entries; i += 1) {
          const entry = ifd + 2 + i * 12;
          if (view.getUint16(entry, little) === 0x0112) return { at: entry + 8, little, value: view.getUint16(entry + 8, little) };
        }
        return null;
      }
      if ((marker & 0xff00) !== 0xff00) break;
      offset += 2 + size;
    }
  } catch {
    // A damaged EXIF block: the photo is used as it is stored.
  }
  return null;
}

/** EXIF orientation of a JPEG (1 = upright). */
export const jpegOrientation = (bytes: Uint8Array) => orientationSpot(bytes)?.value || 1;

/** The JPEG with its turn note taken out: a PDF shows the stored pixels and ignores that note. */
export function asStored(bytes: Uint8Array): Uint8Array {
  const spot = orientationSpot(bytes);
  if (!spot || spot.value <= 1) return bytes;
  const out = bytes.slice();
  new DataView(out.buffer).setUint16(spot.at, 1, spot.little);
  return out;
}
