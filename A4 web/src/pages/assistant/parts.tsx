import { Morph, Check, CircleAlert, CircleSlash, ExternalLink, Eye, LoaderCircle, Printer } from '~/components/icons/glyph';
import { motion } from 'motion/react';
import { Fragment, useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';

import { billIdOf, type Card, type ToolStatus } from '@/lib/assistant/types';
import { billHtml, billTitle } from '@/lib/bills/bill-html';
import { rupees } from '@/lib/bills/gst';
import { BillPreview } from '~/mcp-app/BillPreview';
import { providerMark } from '~/lib/assistant/text';

/* ------------------------------------------------------------ provider mark */

/** A neutral two-letter mark per provider (not a company logo). */
export function ProviderMark({ id, size = 28 }: { id?: string; size?: number }) {
  return (
    <span className="asst-mark" data-p={id ?? ''} style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }} aria-hidden>
      {providerMark(id)}
    </span>
  );
}

/* ----------------------------------------------------------------- markdown */

/** **bold** and `code` inside one line. */
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|`([^`]+)`/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(m[1] !== undefined ? <b key={k++}>{m[1]}</b> : <code key={k++}>{m[2]}</code>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** The assistant's "markdown-ish plain text": paragraphs, line breaks, - lists, 1. lists, **bold**, `code`. Never HTML. */
const BULLET = /^\s*[-*•]\s+/;
const NUMBER = /^\s*\d+[.)]\s+/;

type Block = { kind: 'p' | 'ul' | 'ol'; lines: string[] };

/** Paragraphs split on blank lines; inside them, runs of "- " or "1. " lines become lists. */
function blocksOf(text: string): Block[] {
  const out: Block[] = [];
  for (const para of text.replace(/\r\n/g, '\n').split(/\n{2,}/)) {
    let cur: Block | null = null;
    for (const line of para.split('\n')) {
      const kind: Block['kind'] = BULLET.test(line) ? 'ul' : NUMBER.test(line) ? 'ol' : 'p';
      if (kind === 'p' && !line.trim()) continue;
      if (!cur || cur.kind !== kind) {
        cur = { kind, lines: [] };
        out.push(cur);
      }
      cur.lines.push(kind === 'ul' ? line.replace(BULLET, '') : kind === 'ol' ? line.replace(NUMBER, '') : line);
    }
  }
  return out;
}

/** The assistant's "markdown-ish plain text": paragraphs, line breaks, - lists, 1. lists, **bold**, `code`. Never HTML. */
export function RichText({ text, caret }: { text: string; caret?: boolean }) {
  const blocks = blocksOf(text);
  const tail = caret ? <span className="asst-caret" aria-hidden /> : null;
  return (
    <div className="asst-rich">
      {blocks.map((block, i) => {
        const end = i === blocks.length - 1 ? tail : null;
        if (block.kind === 'p') {
          return (
            <p key={i}>
              {block.lines.map((l, j) => (
                <Fragment key={j}>
                  {j > 0 ? <br /> : null}
                  {inline(l)}
                </Fragment>
              ))}
              {end}
            </p>
          );
        }
        const List = block.kind;
        return (
          <List key={i}>
            {block.lines.map((l, j) => (
              <li key={j}>
                {inline(l)}
                {j === block.lines.length - 1 ? end : null}
              </li>
            ))}
          </List>
        );
      })}
      {blocks.length === 0 ? tail : null}
    </div>
  );
}

/* --------------------------------------------------------------- tool chip */

export type ToolChipData = { id: string; name: string; label: string; status: ToolStatus };

export function ToolChip({ tool, stopped }: { tool: ToolChipData; stopped?: boolean }) {
  const state = tool.status === 'running' && stopped ? 'stopped' : tool.status;
  return (
    <motion.li className="asst-tool" data-s={state} layout="position" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
      <span className="asst-tool-i" aria-hidden>
        {state === 'running' ? <LoaderCircle size={14} className="asst-spin" /> : state === 'done' ? <Check size={14} strokeWidth={2.6} /> : state === 'stopped' ? <CircleSlash size={14} /> : <CircleAlert size={14} />}
      </span>
      <span className="asst-tool-l">{tool.label}</span>
      <span className="sr-only">{state === 'running' ? 'working' : state === 'done' ? 'done' : state === 'stopped' ? 'stopped' : 'failed'}</span>
    </motion.li>
  );
}

/* ---------------------------------------------------------------- bill card */

const TYPE_LABEL = { tax: 'Tax invoice', supply: 'Bill of supply', estimate: 'Estimate' } as const;

/** The printable page for a card, exactly as Bills prints it. */
export function useCardHtml(card: Card | null): string {
  return useMemo(() => {
    if (!card) return '';
    const profile = { ...card.profile, signature: card.profile.signature ?? [], counters: card.profile.counters ?? {} };
    return billHtml(card.document.bill, profile);
  }, [card]);
}

export function cardName(card: Card): string {
  const b = card.document.bill;
  return `${billTitle(b)} ${b.number}${b.customer.name ? ` ${b.customer.name}` : ''}`;
}

export function billsHref(card: Card): string {
  return `/bills?bill=${encodeURIComponent(billIdOf(card))}`;
}

export function BillCard({ card, active, onPreview, onPrint, printing }: { card: Card; active: boolean; onPreview: () => void; onPrint: (html: string) => void; printing: boolean }) {
  const html = useCardHtml(card);
  const bill = card.document.bill;
  return (
    <motion.div className="asst-card" data-active={active} initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}>
      <button type="button" className="asst-card-thumb" onClick={onPreview} aria-label={`Preview ${bill.number}`}>
        <BillPreview html={html} maxWidth={86} />
      </button>
      <div className="asst-card-body">
        <span className="asst-card-kind">{TYPE_LABEL[bill.type] ?? 'Bill'}</span>
        <div className="asst-card-line">
          <b>{bill.number}</b>
          <strong>{rupees(card.totals.total)}</strong>
        </div>
        <span className="asst-card-cust">{bill.customer.name || 'No customer name'}</span>
        <span className="asst-card-meta">
          {bill.lines.length} {bill.lines.length === 1 ? 'item' : 'items'} · {bill.date.split('-').reverse().join('/')}
        </span>
        <div className="asst-card-actions">
          <button type="button" className="asst-btn asst-btn-primary asst-btn-sm" onClick={() => onPrint(html)} disabled={printing}>
            <Morph when={printing} on={LoaderCircle} off={Printer} size={14} /> Print
          </button>
          <button type="button" className="asst-btn asst-btn-sm" onClick={onPreview} aria-pressed={active}>
            <Eye size={14} /> Preview
          </button>
          <Link className="asst-btn asst-btn-sm asst-btn-ghost" to={billsHref(card)}>
            <ExternalLink size={14} /> Open in Bills
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
