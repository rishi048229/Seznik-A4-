/**
 * /dev/mcp-widget (dev server only): the Seznik MCP App widget with canned tool results and a fake host, so it
 * can be checked and screenshotted without an AI app or a backend.
 *
 *   ?mode=inline|full     inline card in a chat-width frame, or the fullscreen workspace (default inline)
 *   ?view=bill|job|printers|customer|product|waiting|error
 *   ?phone=online|offline|none
 *   ?theme=light|dark     (default: the site's theme)
 *   ?fs=0                 the fake host cannot go full screen
 *   ?live=<api base>&key=<MCP key>&doc=<document id>
 *                         real backend instead of the fake host: tool calls go to <api base>/mcp (JSON-RPC
 *                         tools/call with the key), starting from get_document {id: doc}. E.g. local
 *                         `npm run dev:server` in backend/: live=http://127.0.0.1:8787
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';

import { billTotals } from '@/lib/bills/gst';
import type { Bill, BusinessProfile } from '@/lib/bills/types';
import type { BillPatch, BillToolResult, McpPrintJob, PrinterStatusResult } from '~/lib/mcp/types';
import type { DisplayMode, ToolResult, WidgetHost } from '~/mcp-app/bridge';
import { SeznikWidget, viewOf, type WidgetView } from '~/mcp-app/SeznikWidget';

const PROFILE: BusinessProfile = {
  name: 'Seznik Demo Store',
  address: 'Shop 4, MG Road, Pune 411001',
  state: '27',
  gstin: '27AAACS1234F1Z5',
  phone: '+91 98765 43210',
  email: 'billing@seznik.in',
  upiId: 'seznikdemo@okaxis',
  bankName: 'HDFC Bank',
  accountNo: '50100123456789',
  ifsc: 'HDFC0000123',
  terms: 'Goods once sold will not be taken back. Subject to Pune jurisdiction.',
  prefix: 'INV',
  counters: { '26-27': 42 },
  signature: [],
  composition: false,
  billTemplate: 'classic',
};

const BILL: Bill = {
  id: 'b42',
  type: 'tax',
  number: 'INV-0042',
  date: '2026-12-19',
  customer: { name: 'Sharma Traders', phone: '98110 22334', gstin: '27AAKFS5521L1Z2', address: '14 FC Road, Pune 411004', state: '27' },
  placeOfSupply: '27',
  lines: [
    { name: 'Steel almirah, 2-door', hsn: '9403', qty: 1, unit: 'pcs', rate: 14500, discount: 0, gstRate: 18 },
    { name: 'Office chair, mesh', hsn: '9401', qty: 4, unit: 'pcs', rate: 3200, discount: 0, gstRate: 18 },
    { name: 'A4 copier paper (box)', hsn: '4802', qty: 6, unit: 'box', rate: 1450, discount: 0, gstRate: 5 },
  ],
  taxIncluded: false,
  notes: '',
  status: 'unpaid',
  paid: 0,
  createdAt: Date.parse('2026-12-19T10:40:00+05:30'),
  updatedAt: Date.parse('2026-12-19T10:40:00+05:30'),
};

function billResult(bill: Bill): BillToolResult {
  return { document: { id: `bill:${bill.id}`, kind: 'bill', bill }, profile: PROFILE, totals: billTotals(bill, PROFILE.state), links: { studio: `https://seznik.in/bills?open=${bill.id}` } };
}

/** Calls a real Seznik MCP server's tools over plain JSON-RPC (the server answers stateless POSTs). */
async function callLive(base: string, key: string, name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const res = await fetch(`${base.replace(/\/$/, '')}/mcp`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': '2025-06-18' },
    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method: 'tools/call', params: { name, arguments: args } }),
  });
  const raw = await res.text();
  const data = raw.trimStart().startsWith('{') ? raw : (raw.split('\n').find((l) => l.startsWith('data: ')) ?? '').slice(6);
  const msg = JSON.parse(data || '{}') as { result?: { structuredContent?: unknown; isError?: boolean; content?: { type: string; text?: string }[] }; error?: { message?: string } };
  if (msg.error || !msg.result) return { structured: null, isError: true, text: msg.error?.message ?? `HTTP ${res.status}` };
  const text = (msg.result.content ?? []).map((c) => c.text ?? '').join('\n');
  return { structured: msg.result.structuredContent ?? null, isError: !!msg.result.isError, text };
}

const ORDER: McpPrintJob['status'][] = ['queued', 'received', 'printing', 'printing', 'done'];

/** A fake MCP host: answers the widget's tool calls from memory, with a little delay. */
function useFakeHost(mode: DisplayMode, setMode: (m: DisplayMode) => void, canFullscreen: boolean, phone: string, log: (line: string) => void): WidgetHost {
  const bill = useRef<Bill>(BILL);
  const jobs = useRef(new Map<string, { job: McpPrintJob; step: number }>());
  return useMemo<WidgetHost>(
    () => ({
      displayMode: mode,
      canFullscreen,
      hostName: 'Harness',
      setDisplayMode: async (m) => setMode(m),
      openLink: async (url) => log(`open link ${url}`),
      callTool: async (name, args): Promise<ToolResult> => {
        log(`${name} ${JSON.stringify(args).slice(0, 140)}`);
        await new Promise((r) => setTimeout(r, 350));
        const ok = (structured: unknown): ToolResult => ({ structured, isError: false, text: '' });
        switch (name) {
          case 'update_bill': {
            const patch = (args.patch ?? {}) as BillPatch;
            bill.current = { ...bill.current, ...patch, updatedAt: Date.now() };
            return ok(billResult(bill.current));
          }
          case 'get_document':
            return ok(billResult(bill.current));
          case 'print_document': {
            const id = `pj-${Math.random().toString(36).slice(2, 8)}`;
            const job: McpPrintJob = { id, status: 'queued', copies: Number(args.copies) || 1, createdAt: Date.now(), updatedAt: Date.now(), source: { kind: 'bill', collection: 'bills', id: bill.current.id } };
            jobs.current.set(id, { job, step: 0 });
            return ok({ job });
          }
          case 'get_print_job': {
            const entry = jobs.current.get(String(args.id));
            if (!entry) return { structured: null, isError: true, text: 'Unknown print job' };
            entry.step = Math.min(ORDER.length - 1, entry.step + 1);
            entry.job = { ...entry.job, status: ORDER[entry.step], updatedAt: Date.now() };
            return ok({ job: entry.job });
          }
          case 'printer_status': {
            const devices: PrinterStatusResult['devices'] =
              phone === 'none' ? [] : [{ deviceId: 'd1', name: "Rishi's Pixel 8", platform: 'android', online: phone !== 'offline', lastSeenAt: Date.now() - 20_000 }];
            return ok({ devices, recentJobs: [] });
          }
          default:
            return { structured: null, isError: true, text: `Unknown tool ${name}` };
        }
      },
    }),
    [mode, canFullscreen, phone, setMode, log],
  );
}

export function McpWidgetHarness() {
  const [params, setParams] = useSearchParams();
  const mode: DisplayMode = params.get('mode') === 'full' ? 'fullscreen' : 'inline';
  const which = params.get('view') ?? 'bill';
  const theme = params.get('theme');
  const [lines, setLines] = useState<string[]>([]);
  const log = useMemo(() => (line: string) => setLines((l) => [`${new Date().toLocaleTimeString()}  ${line}`, ...l].slice(0, 8)), []);
  const setMode = useMemo(
    () => (m: DisplayMode) =>
      setParams((p) => {
        const next = new URLSearchParams(p);
        next.set('mode', m === 'fullscreen' ? 'full' : 'inline');
        return next;
      }),
    [setParams],
  );
  const fakeHost = useFakeHost(mode, setMode, params.get('fs') !== '0', params.get('phone') ?? 'online', log);
  const live = params.get('live');
  const liveKey = params.get('key') ?? '';
  const liveDoc = params.get('doc') ?? '';
  const host = useMemo<WidgetHost>(
    () =>
      live
        ? {
            ...fakeHost,
            hostName: 'Harness (live)',
            callTool: async (name, args) => {
              log(`${name} ${JSON.stringify(args).slice(0, 140)}`);
              return callLive(live, liveKey, name, args);
            },
          }
        : fakeHost,
    [fakeHost, live, liveKey, log],
  );
  const [liveView, setLiveView] = useState<WidgetView>({ kind: 'waiting', tool: 'get_document' });
  useEffect(() => {
    if (!live) return;
    let on = true;
    callLive(live, liveKey, 'get_document', { id: liveDoc })
      .then((r) => on && setLiveView(viewOf(r.structured, r.isError, r.text)))
      .catch((e: unknown) => on && setLiveView({ kind: 'error', text: String(e) }));
    return () => {
      on = false;
    };
  }, [live, liveKey, liveDoc]);

  useEffect(() => {
    if (theme !== 'light' && theme !== 'dark') return;
    const before = document.documentElement.dataset.theme;
    document.documentElement.dataset.theme = theme;
    return () => {
      if (before) document.documentElement.dataset.theme = before;
    };
  }, [theme]);

  const view: WidgetView = useMemo(() => {
    switch (which) {
      case 'job':
        return { kind: 'job', job: { id: 'pj-demo', status: 'queued', copies: 2, createdAt: Date.now(), updatedAt: Date.now(), title: 'INV-0042' } };
      case 'printers':
        return { kind: 'printers', status: { devices: [{ deviceId: 'd1', name: "Rishi's Pixel 8", platform: 'android', online: true, lastSeenAt: Date.now() }, { deviceId: 'd2', name: 'Shop tablet', platform: 'android', online: false, lastSeenAt: Date.now() - 86_400_000 }] } };
      case 'customer':
        // Exactly what get_document returns for a saved customer: no bill/profile/totals.
        return viewOf({ document: { id: 'customer:c7', kind: 'customer', data: { id: 'c7', name: 'Sharma Traders', phone: '98110 22334', address: '14 FC Road, Pune 411004', gstin: '27AAKFS5521L1Z2', stateCode: '27', updatedAt: 1 } } }, false, '');
      case 'product':
        return viewOf({ document: { id: 'product:p3', kind: 'product', data: { name: 'Steel almirah, 2-door', hsn: '9403', rate: 14500, gstRate: 18, unit: 'pcs' } } }, false, '');
      case 'waiting':
        return { kind: 'waiting' };
      case 'error':
        return { kind: 'error', text: 'This needs Seznik Professional. Upgrade in the Seznik app, then try again.' };
      default:
        return { kind: 'bill', result: billResult(BILL) };
    }
  }, [which]);

  const widget = <SeznikWidget view={live ? liveView : view} host={host} />;

  return (
    <div style={{ minHeight: '100vh', background: mode === 'fullscreen' ? undefined : 'var(--bg)', color: 'var(--text)', fontFamily: 'var(--font)' }}>
      {mode === 'fullscreen' ? (
        widget
      ) : (
        <div style={{ maxWidth: 760, margin: '0 auto', padding: '28px 16px 40px', display: 'grid', gap: 14 }}>
          <div style={{ fontSize: 12, color: 'var(--text-2)' }}>
            Dev harness · Seznik MCP App widget · fake host (modes: inline / <a href="?mode=full">full</a>, view=bill|job|printers|customer|product|waiting|error, phone=online|offline|none)
          </div>
          <div style={{ alignSelf: 'end', justifySelf: 'end', maxWidth: '80%', padding: '10px 14px', borderRadius: 16, background: 'var(--surface-2)', border: '1px solid var(--border)', fontSize: 14 }}>
            Make a GST invoice for Sharma Traders and print it.
          </div>
          {widget}
          <div style={{ fontSize: 14, lineHeight: 1.5 }}>
            <b>INV-0042</b> is ready. Check the page, change lines if needed, and approve the print.
          </div>
          {lines.length ? (
            <pre style={{ margin: 0, padding: 10, borderRadius: 10, background: '#0f1512', color: '#b4c2b9', fontSize: 11.5, whiteSpace: 'pre-wrap' }}>{lines.join('\n')}</pre>
          ) : null}
        </div>
      )}
    </div>
  );
}
