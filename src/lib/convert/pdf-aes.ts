import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFInvalidObject, PDFName, PDFNumber, PDFObjectParser, PDFObjectStreamParser, PDFRawStream, PDFRef, PDFString, type PDFObject } from 'pdf-lib';

/**
 * Removing the password from AES-128 PDFs (Standard security handler V4/R4, crypt filter AESV2, and V4 with
 * the RC4 "V2" filter): ISO 32000-1 §7.6. This is what most Indian bank statements and e-Aadhaar use.
 * Pure JavaScript (MD5, RC4 and AES-128 decryption below), so it runs in browsers and in Hermes alike.
 * The file is decrypted object by object with pdf-lib and saved without encryption: text, fonts, links and
 * forms are kept exactly as they were.
 */

/* ------------------------------------------------------------------ MD5 (RFC 1321) */

const S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);

export function md5(input: Uint8Array): Uint8Array {
  const length = input.length;
  const padded = new Uint8Array(((length + 72) >>> 6) << 6);
  padded.set(input);
  padded[length] = 0x80;
  const bits = length * 8;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, bits >>> 0, true);
  view.setUint32(padded.length - 4, Math.floor(bits / 2 ** 32), true);
  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;
  const m = new Uint32Array(16);
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) m[i] = view.getUint32(off + i * 4, true);
    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;
    for (let i = 0; i < 64; i++) {
      let f: number;
      let g: number;
      if (i < 16) {
        f = (b & c) | (~b & d);
        g = i;
      } else if (i < 32) {
        f = (d & b) | (~d & c);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = b ^ c ^ d;
        g = (3 * i + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = (7 * i) % 16;
      }
      const t = d;
      d = c;
      c = b;
      const x = (a + f + K[i] + m[g]) >>> 0;
      b = (b + ((x << S[i]) | (x >>> (32 - S[i])))) >>> 0;
      a = t;
    }
    a0 = (a0 + a) >>> 0;
    b0 = (b0 + b) >>> 0;
    c0 = (c0 + c) >>> 0;
    d0 = (d0 + d) >>> 0;
  }
  const out = new Uint8Array(16);
  const ov = new DataView(out.buffer);
  ov.setUint32(0, a0, true);
  ov.setUint32(4, b0, true);
  ov.setUint32(8, c0, true);
  ov.setUint32(12, d0, true);
  return out;
}

/* ------------------------------------------------------------------ RC4 */

export function rc4(key: Uint8Array, data: Uint8Array): Uint8Array {
  const s = new Uint8Array(256);
  for (let i = 0; i < 256; i++) s[i] = i;
  for (let i = 0, j = 0; i < 256; i++) {
    j = (j + s[i] + key[i % key.length]) & 255;
    [s[i], s[j]] = [s[j], s[i]];
  }
  const out = new Uint8Array(data.length);
  for (let n = 0, i = 0, j = 0; n < data.length; n++) {
    i = (i + 1) & 255;
    j = (j + s[i]) & 255;
    [s[i], s[j]] = [s[j], s[i]];
    out[n] = data[n] ^ s[(s[i] + s[j]) & 255];
  }
  return out;
}

/* ------------------------------------------------------------------ AES-128 decryption (FIPS-197) */

const SBOX = new Uint8Array(256);
const INV = new Uint8Array(256);
const D0 = new Uint32Array(256);
const D1 = new Uint32Array(256);
const D2 = new Uint32Array(256);
const D3 = new Uint32Array(256);
(function tables() {
  // log/antilog tables over GF(2^8) with generator 3
  const exp = new Uint8Array(256);
  const log = new Uint8Array(256);
  for (let i = 0, x = 1; i < 256; i++) {
    exp[i] = x;
    log[x] = i;
    x ^= (x << 1) ^ (x & 0x80 ? 0x11b : 0);
    x &= 255;
  }
  const mul = (a: number, b: number) => (a && b ? exp[(log[a] + log[b]) % 255] : 0);
  for (let i = 0; i < 256; i++) {
    let inv = i ? exp[255 - log[i]] : 0;
    let s = inv;
    for (let k = 0; k < 4; k++) {
      inv = ((inv << 1) | (inv >>> 7)) & 255;
      s ^= inv;
    }
    s ^= 0x63;
    SBOX[i] = s;
    INV[s] = i;
  }
  for (let i = 0; i < 256; i++) {
    const v = INV[i];
    const w = (mul(v, 14) << 24) | (mul(v, 9) << 16) | (mul(v, 13) << 8) | mul(v, 11);
    D0[i] = w >>> 0;
    D1[i] = ((w >>> 8) | (w << 24)) >>> 0;
    D2[i] = ((w >>> 16) | (w << 16)) >>> 0;
    D3[i] = ((w >>> 24) | (w << 8)) >>> 0;
  }
})();

/** Decryption round keys for a 16-byte key (equivalent inverse cipher). */
function decryptKeys(key: Uint8Array): Uint32Array {
  const nk = key.length / 4;
  const rounds = nk + 6;
  const w = new Uint32Array(4 * (rounds + 1));
  for (let i = 0; i < nk; i++) w[i] = ((key[4 * i] << 24) | (key[4 * i + 1] << 16) | (key[4 * i + 2] << 8) | key[4 * i + 3]) >>> 0;
  let rcon = 1;
  for (let i = nk; i < w.length; i++) {
    let t = w[i - 1];
    if (i % nk === 0) {
      t = ((SBOX[(t >>> 16) & 255] << 24) | (SBOX[(t >>> 8) & 255] << 16) | (SBOX[t & 255] << 8) | SBOX[t >>> 24]) ^ (rcon << 24);
      rcon = (rcon << 1) ^ (rcon & 0x80 ? 0x11b : 0);
    } else if (nk > 6 && i % nk === 4) {
      t = (SBOX[t >>> 24] << 24) | (SBOX[(t >>> 16) & 255] << 16) | (SBOX[(t >>> 8) & 255] << 8) | SBOX[t & 255];
    }
    w[i] = (w[i - nk] ^ t) >>> 0;
  }
  // Reverse the round order and apply InvMixColumns to the middle round keys.
  const dk = new Uint32Array(w.length);
  for (let r = 0; r <= rounds; r++) {
    for (let c = 0; c < 4; c++) {
      const v = w[4 * (rounds - r) + c];
      dk[4 * r + c] = r === 0 || r === rounds ? v : (D0[SBOX[v >>> 24]] ^ D1[SBOX[(v >>> 16) & 255]] ^ D2[SBOX[(v >>> 8) & 255]] ^ D3[SBOX[v & 255]]) >>> 0;
    }
  }
  return dk;
}

/** AES-CBC decryption with PKCS#7 padding removed (null when the data is not valid AES-CBC). */
export function aesCbcDecrypt(key: Uint8Array, iv: Uint8Array, data: Uint8Array): Uint8Array | null {
  if (data.length === 0) return new Uint8Array(0);
  if (data.length % 16) return null;
  const dk = decryptKeys(key);
  const rounds = dk.length / 4 - 1;
  const out = new Uint8Array(data.length);
  let p0 = ((iv[0] << 24) | (iv[1] << 16) | (iv[2] << 8) | iv[3]) >>> 0;
  let p1 = ((iv[4] << 24) | (iv[5] << 16) | (iv[6] << 8) | iv[7]) >>> 0;
  let p2 = ((iv[8] << 24) | (iv[9] << 16) | (iv[10] << 8) | iv[11]) >>> 0;
  let p3 = ((iv[12] << 24) | (iv[13] << 16) | (iv[14] << 8) | iv[15]) >>> 0;
  for (let off = 0; off < data.length; off += 16) {
    const c0 = ((data[off] << 24) | (data[off + 1] << 16) | (data[off + 2] << 8) | data[off + 3]) >>> 0;
    const c1 = ((data[off + 4] << 24) | (data[off + 5] << 16) | (data[off + 6] << 8) | data[off + 7]) >>> 0;
    const c2 = ((data[off + 8] << 24) | (data[off + 9] << 16) | (data[off + 10] << 8) | data[off + 11]) >>> 0;
    const c3 = ((data[off + 12] << 24) | (data[off + 13] << 16) | (data[off + 14] << 8) | data[off + 15]) >>> 0;
    let s0 = c0 ^ dk[0];
    let s1 = c1 ^ dk[1];
    let s2 = c2 ^ dk[2];
    let s3 = c3 ^ dk[3];
    let k = 4;
    for (let r = 1; r < rounds; r++) {
      const t0 = D0[s0 >>> 24] ^ D1[(s3 >>> 16) & 255] ^ D2[(s2 >>> 8) & 255] ^ D3[s1 & 255] ^ dk[k];
      const t1 = D0[s1 >>> 24] ^ D1[(s0 >>> 16) & 255] ^ D2[(s3 >>> 8) & 255] ^ D3[s2 & 255] ^ dk[k + 1];
      const t2 = D0[s2 >>> 24] ^ D1[(s1 >>> 16) & 255] ^ D2[(s0 >>> 8) & 255] ^ D3[s3 & 255] ^ dk[k + 2];
      const t3 = D0[s3 >>> 24] ^ D1[(s2 >>> 16) & 255] ^ D2[(s1 >>> 8) & 255] ^ D3[s0 & 255] ^ dk[k + 3];
      s0 = t0;
      s1 = t1;
      s2 = t2;
      s3 = t3;
      k += 4;
    }
    const o0 = ((INV[s0 >>> 24] << 24) | (INV[(s3 >>> 16) & 255] << 16) | (INV[(s2 >>> 8) & 255] << 8) | INV[s1 & 255]) ^ dk[k];
    const o1 = ((INV[s1 >>> 24] << 24) | (INV[(s0 >>> 16) & 255] << 16) | (INV[(s3 >>> 8) & 255] << 8) | INV[s2 & 255]) ^ dk[k + 1];
    const o2 = ((INV[s2 >>> 24] << 24) | (INV[(s1 >>> 16) & 255] << 16) | (INV[(s0 >>> 8) & 255] << 8) | INV[s3 & 255]) ^ dk[k + 2];
    const o3 = ((INV[s3 >>> 24] << 24) | (INV[(s2 >>> 16) & 255] << 16) | (INV[(s1 >>> 8) & 255] << 8) | INV[s0 & 255]) ^ dk[k + 3];
    const w = [o0 ^ p0, o1 ^ p1, o2 ^ p2, o3 ^ p3];
    for (let i = 0; i < 4; i++) {
      out[off + 4 * i] = w[i] >>> 24;
      out[off + 4 * i + 1] = (w[i] >>> 16) & 255;
      out[off + 4 * i + 2] = (w[i] >>> 8) & 255;
      out[off + 4 * i + 3] = w[i] & 255;
    }
    p0 = c0;
    p1 = c1;
    p2 = c2;
    p3 = c3;
  }
  const pad = out[out.length - 1];
  if (pad < 1 || pad > 16) return out;
  for (let i = out.length - pad; i < out.length; i++) if (out[i] !== pad) return out;
  return out.subarray(0, out.length - pad);
}

/* ------------------------------------------------------------------ the standard security handler, R2–R4 */

const PADDING = new Uint8Array([0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41, 0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08, 0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80, 0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a]);

function padPassword(password: Uint8Array) {
  const out = new Uint8Array(32);
  out.set(password.subarray(0, 32));
  if (password.length < 32) out.set(PADDING.subarray(0, 32 - password.length), password.length);
  return out;
}

/** PDF passwords are PDFDocEncoding (Latin-1 for what people type). */
function passwordBytes(password: string) {
  const out: number[] = [];
  for (const ch of password) {
    const c = ch.codePointAt(0)!;
    out.push(c < 256 ? c : 0x3f);
  }
  return new Uint8Array(out);
}

function concat(...parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

type Params = { revision: number; length: number; o: Uint8Array; u: Uint8Array; p: number; id: Uint8Array; encryptMetadata: boolean };

/** Algorithm 2: the file key from a user password. */
function fileKey(password: Uint8Array, prm: Params) {
  const p = new Uint8Array([prm.p & 255, (prm.p >>> 8) & 255, (prm.p >>> 16) & 255, (prm.p >>> 24) & 255]);
  const parts = [padPassword(password), prm.o.subarray(0, 32), p, prm.id];
  if (prm.revision >= 4 && !prm.encryptMetadata) parts.push(new Uint8Array([255, 255, 255, 255]));
  let hash = md5(concat(...parts));
  const n = prm.revision >= 3 ? prm.length : 5;
  if (prm.revision >= 3) for (let i = 0; i < 50; i++) hash = md5(hash.subarray(0, n));
  return hash.slice(0, n);
}

const equal = (a: Uint8Array, b: Uint8Array, n: number) => {
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return false;
  return true;
};

/** Algorithms 4/5 and 6: is this the user password? Returns the file key. */
function checkUser(password: Uint8Array, prm: Params): Uint8Array | null {
  const key = fileKey(password, prm);
  if (prm.revision === 2) return equal(rc4(key, PADDING), prm.u, 32) ? key : null;
  let x = rc4(key, md5(concat(PADDING, prm.id)));
  for (let i = 1; i <= 19; i++) x = rc4(key.map((b) => b ^ i), x);
  return equal(x, prm.u, 16) ? key : null;
}

/** Algorithm 7: is this the owner password? Recovers the user password, then its key. */
function checkOwner(password: Uint8Array, prm: Params): Uint8Array | null {
  let hash: Uint8Array = md5(padPassword(password));
  if (prm.revision >= 3) for (let i = 0; i < 50; i++) hash = md5(hash);
  const key = hash.subarray(0, prm.revision >= 3 ? prm.length : 5);
  let user: Uint8Array = prm.o.slice(0, 32);
  if (prm.revision === 2) user = rc4(key, user);
  else for (let i = 19; i >= 0; i--) user = rc4(key.map((b) => b ^ i), user);
  return checkUser(user, prm);
}

const bytesOf = (o: PDFObject | undefined): Uint8Array | null => (o instanceof PDFString || o instanceof PDFHexString ? o.asBytes() : null);

export class AesPasswordError extends Error {}
export class AesUnsupportedError extends Error {}

/**
 * Decrypts a V4 (AES-128 or RC4 crypt filter) or V1/V2 standard-security PDF with its user or owner
 * password and returns it without encryption. Throws AesPasswordError for a wrong password and
 * AesUnsupportedError for anything else it cannot handle (public-key security, unusual filters).
 */
export async function decryptStandardPdf(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: false });
  const context = doc.context;
  const encRef = context.trailerInfo.Encrypt;
  const enc = encRef instanceof PDFRef ? context.lookup(encRef) : encRef;
  if (!(enc instanceof PDFDict)) throw new AesUnsupportedError('No standard encryption dictionary');
  const num = (key: string, fallback: number) => {
    const v = enc.lookup(PDFName.of(key));
    return v instanceof PDFNumber ? v.asNumber() : fallback;
  };
  const filter = enc.lookup(PDFName.of('Filter'));
  if (!(filter instanceof PDFName) || filter.asString() !== '/Standard') throw new AesUnsupportedError('Not the standard security handler');
  const version = num('V', 0);
  const revision = num('R', 0);
  if (version < 1 || version > 4 || revision < 2 || revision > 4) throw new AesUnsupportedError(`V${version} R${revision}`);

  // Crypt filters (V4): what streams and strings use. AESV2 = AES-128, V2 = RC4, Identity = none.
  let stmMethod = 'V2';
  let strMethod = 'V2';
  let length = version === 1 ? 5 : Math.max(5, Math.min(16, num('Length', 40) / 8));
  if (version === 4) {
    const cf = enc.lookup(PDFName.of('CF'));
    const methodOf = (name: PDFObject | undefined) => {
      if (!(name instanceof PDFName)) return 'Identity';
      if (name.asString() === '/Identity') return 'Identity';
      const def = cf instanceof PDFDict ? cf.lookup(name) : undefined;
      const cfm = def instanceof PDFDict ? def.lookup(PDFName.of('CFM')) : undefined;
      const len = def instanceof PDFDict ? def.lookup(PDFName.of('Length')) : undefined;
      if (len instanceof PDFNumber) length = len.asNumber() > 32 ? len.asNumber() / 8 : len.asNumber();
      return cfm instanceof PDFName ? cfm.asString().slice(1) : 'None';
    };
    stmMethod = methodOf(enc.lookup(PDFName.of('StmF')));
    strMethod = methodOf(enc.lookup(PDFName.of('StrF')));
    if (stmMethod === 'AESV2' || strMethod === 'AESV2') length = 16;
    for (const m of [stmMethod, strMethod]) if (m !== 'AESV2' && m !== 'V2' && m !== 'Identity') throw new AesUnsupportedError(`Crypt filter ${m}`);
  }
  const em = enc.lookup(PDFName.of('EncryptMetadata'));
  const ids = context.trailerInfo.ID;
  const firstId = ids instanceof PDFArray ? bytesOf(ids.lookup(0)) : null;
  const o = bytesOf(enc.lookup(PDFName.of('O')));
  const u = bytesOf(enc.lookup(PDFName.of('U')));
  if (!o || !u) throw new AesUnsupportedError('Missing O or U');
  const prm: Params = { revision, length, o, u, p: num('P', 0) | 0, id: firstId ?? new Uint8Array(0), encryptMetadata: !(em && em.toString() === 'false') };

  const pw = passwordBytes(password);
  const key = checkUser(pw, prm) ?? checkOwner(pw, prm);
  if (!key) throw new AesPasswordError('Wrong password');

  const objectKey = (ref: PDFRef, aes: boolean) => {
    const n = ref.objectNumber;
    const g = ref.generationNumber;
    const salt = aes ? [0x73, 0x41, 0x6c, 0x54] : [];
    const k = md5(concat(key, new Uint8Array([n & 255, (n >>> 8) & 255, (n >>> 16) & 255, g & 255, (g >>> 8) & 255, ...salt])));
    return k.subarray(0, Math.min(key.length + 5, 16));
  };
  const decrypt = (data: Uint8Array, ref: PDFRef, method: string): Uint8Array => {
    if (method === 'Identity') return data;
    if (method === 'AESV2') {
      if (data.length < 16) return new Uint8Array(0);
      return aesCbcDecrypt(objectKey(ref, true), data.subarray(0, 16), data.subarray(16)) ?? data;
    }
    return rc4(objectKey(ref, false), data);
  };
  /** Decrypted copy of a string (as hex, so any byte survives); dictionaries and arrays are updated in place. */
  const plainString = (obj: PDFString | PDFHexString, ref: PDFRef) => PDFHexString.of(Array.from(decrypt(obj.asBytes(), ref, strMethod), (b) => b.toString(16).padStart(2, '0')).join(''));
  const decryptStrings = (obj: PDFObject | undefined, ref: PDFRef, seen: Set<PDFObject>) => {
    if (!obj || seen.has(obj)) return;
    seen.add(obj);
    if (obj instanceof PDFDict) {
      for (const [name, value] of obj.entries()) {
        if (value instanceof PDFString || value instanceof PDFHexString) obj.set(name, plainString(value, ref));
        else decryptStrings(value, ref, seen);
      }
    } else if (obj instanceof PDFArray) {
      obj.asArray().forEach((value, i) => {
        if (value instanceof PDFString || value instanceof PDFHexString) obj.set(i, plainString(value, ref));
        else decryptStrings(value, ref, seen);
      });
    }
  };
  const typeOf = (dict: PDFDict) => {
    const t = dict.lookup(PDFName.of('Type'));
    return t instanceof PDFName ? t.asString() : '';
  };

  const objectStreams: PDFRawStream[] = [];
  const encNumber = encRef instanceof PDFRef ? encRef.objectNumber : -1;
  for (const [ref, original] of context.enumerateIndirectObjects()) {
    if (ref.objectNumber === encNumber) continue;
    let obj: PDFObject = original;
    // Object streams pdf-lib could not unpack (they are encrypted): read the raw stream back.
    if (obj instanceof PDFInvalidObject) {
      const raw = (obj as unknown as { data: Uint8Array }).data;
      try {
        const parsed = PDFObjectParser.forBytes(raw, context).parseObject();
        if (!(parsed instanceof PDFRawStream)) continue;
        obj = parsed;
        context.assign(ref, obj);
      } catch {
        continue;
      }
    }
    if (obj instanceof PDFRawStream) {
      const type = typeOf(obj.dict);
      if (type === '/XRef') continue;
      decryptStrings(obj.dict, ref, new Set());
      if (type === '/Metadata' && !prm.encryptMetadata) continue;
      (obj as unknown as { contents: Uint8Array }).contents = decrypt(obj.contents, ref, stmMethod);
      if (type === '/ObjStm') objectStreams.push(obj);
    } else if (obj instanceof PDFString || obj instanceof PDFHexString) {
      context.assign(ref, plainString(obj, ref));
    } else {
      if (obj instanceof PDFDict && typeOf(obj) === '/Sig') continue;
      decryptStrings(obj, ref, new Set());
    }
  }
  // Objects inside object streams are not encrypted on their own: unpack them now the streams are readable.
  for (const stream of objectStreams) {
    try {
      await PDFObjectStreamParser.forStream(stream).parseIntoContext();
    } catch {
      // A damaged object stream: its objects are lost, the rest of the file is kept.
    }
  }
  delete context.trailerInfo.Encrypt;
  return doc.save({ useObjectStreams: false });
}
