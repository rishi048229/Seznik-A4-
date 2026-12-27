import { isIP } from 'node:net';
import type { FastifyRequest } from 'fastify';

/*
 * The client's IP address, for rate limits and the audit log.
 *
 * Production runs on DigitalOcean App Platform, whose edge is Cloudflare (`Server: cloudflare`, `CF-RAY`) followed
 * by DigitalOcean's ingress. DigitalOcean documents that X-Forwarded-For there carries the address of the ingress
 * server that forwarded the request, NOT the client, and that the client's address is in the `do-connecting-ip`
 * header the platform adds (docs.digitalocean.com/support/where-can-i-find-the-client-ip-address-of-a-request-connecting-to-my-app).
 * So behind App Platform, `req.ip` (derived from X-Forwarded-For) is shared by everyone behind the same ingress node
 * and every per-IP limit would quietly become a global one.
 *
 * Rules:
 *  - CLIENT_IP_HEADER names the one header the platform sets (default in production behind a proxy:
 *    `do-connecting-ip`). It is read ONLY when TRUST_PROXY > 0, i.e. when the app says it sits behind a proxy
 *    that every request must pass (on App Platform the container is not reachable from the internet directly).
 *  - The platform's value is the right-most valid address in that header: if a client sends its own copy and
 *    the edge appends rather than replaces, the edge's entry is still the one we take.
 *  - Anything unparsable falls back to Fastify's `req.ip` (X-Forwarded-For with TRUST_PROXY hops).
 *  - IPv4-mapped IPv6 (::ffff:1.2.3.4) becomes plain IPv4.
 */
export function clientIp(req: FastifyRequest, header: string | undefined, trustProxy: number): string {
  if (header && trustProxy > 0) {
    const raw = req.headers[header];
    const values = (Array.isArray(raw) ? raw.join(',') : String(raw ?? '')).split(',');
    for (let i = values.length - 1; i >= 0; i--) {
      const ip = normalizeIp(values[i]);
      if (ip) return ip;
    }
  }
  return normalizeIp(req.ip) ?? String(req.ip ?? 'unknown');
}

/** A valid IPv4/IPv6 address in canonical-ish form, or null. */
export function normalizeIp(v: unknown): string | null {
  let s = String(v ?? '').trim();
  if (s.startsWith('[') && s.includes(']')) s = s.slice(1, s.indexOf(']')); // [v6]:port
  const zone = s.indexOf('%');
  if (zone > 0) s = s.slice(0, zone);
  if (!s || s.length > 64) return null;
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(s);
  if (mapped) s = mapped[1];
  const kind = isIP(s);
  if (kind === 4) return s;
  if (kind === 6) return s.toLowerCase();
  // v4 with a port (some proxies do that)
  const port = /^(\d{1,3}(?:\.\d{1,3}){3}):\d{1,5}$/.exec(s);
  if (port && isIP(port[1]) === 4) return port[1];
  return null;
}

/**
 * The key per-IP rate limits count under. IPv6 users usually get a whole /64 (and can rotate through it at
 * will), so an IPv6 address counts as its /64.
 */
export function ipKey(ip: string): string {
  if (isIP(ip) !== 6) return ip;
  return v6Prefix64(ip) ?? ip;
}

function v6Prefix64(ip: string): string | null {
  let s = ip.toLowerCase();
  // An embedded IPv4 tail (e.g. 64:ff9b::1.2.3.4) only affects the last 32 bits: drop it for the prefix.
  if (s.includes('.')) s = s.slice(0, s.lastIndexOf(':') + 1) + '0:0';
  const [head, tail] = s.split('::');
  const h = head ? head.split(':') : [];
  const t = tail !== undefined ? (tail ? tail.split(':') : []) : [];
  const fill = s.includes('::') ? 8 - h.length - t.length : 0;
  const groups = [...h, ...Array(Math.max(0, fill)).fill('0'), ...t];
  if (groups.length !== 8) return null;
  return groups.slice(0, 4).map((g) => (parseInt(g, 16) || 0).toString(16)).join(':') + '::/64';
}
