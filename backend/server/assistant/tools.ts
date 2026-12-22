// The assistant's tools: the same inputs and the same logic as the MCP tools (mcp/schemas.ts). There is no print tool:
// printing is the Print button on a bill card.
import { z } from 'zod';
import type { Ctx } from '../context';
import { ApiError } from '../errors';
import { writeLimit } from '../gate';
import type { Writer } from '../mcp/documents';
import {
  TOOL_TEXT,
  createBillInput,
  getDocumentInput,
  listCustomersInput,
  runCreateBill,
  runGetDocument,
  runListCustomers,
  runSearchDocuments,
  runUpdateBill,
  searchDocumentsInput,
  updateBillInput,
  type BillPayload,
} from '../mcp/schemas';
import type { ToolDef } from './providers/types';

export type Card = { kind: 'bill' } & BillPayload;
export interface ToolOutcome { content: string; label: string; card?: Card }

interface AssistantTool<S extends z.ZodType = z.ZodType> {
  name: string;
  description: string;
  schema: S;
  running: string;
  failed: string;
  write: boolean;
  run(ctx: Ctx, w: Writer, args: z.infer<S>): Promise<ToolOutcome>;
}

const tool = <S extends z.ZodType>(t: AssistantTool<S>) => t as unknown as AssistantTool;
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const card = (b: BillPayload | undefined): Card | undefined => (b ? { kind: 'bill', ...b } : undefined);

export const ASSISTANT_TOOLS: AssistantTool[] = [
  tool({
    name: 'search_documents',
    description: TOOL_TEXT.search_documents.description,
    schema: searchDocumentsInput,
    running: 'Searching bills and customers',
    failed: 'Search failed',
    write: false,
    async run(ctx, w, args) {
      const out = await runSearchDocuments(ctx, w.user.id, args);
      return { content: out.text, label: out.count ? `Found ${plural(out.count, 'result')}` : 'Nothing found' };
    },
  }),
  tool({
    name: 'get_document',
    description: TOOL_TEXT.get_document.description,
    schema: getDocumentInput,
    running: 'Opening a document',
    failed: 'Could not open it',
    write: false,
    async run(ctx, w, args) {
      const out = await runGetDocument(ctx, w.user.id, args);
      const label = out.bill ? `Opened ${out.bill.document.bill.number}` : out.summary.replace(/^opened/, 'Opened');
      return { content: out.text, label, card: card(out.bill) };
    },
  }),
  tool({
    name: 'list_customers',
    description: TOOL_TEXT.list_customers.description,
    schema: listCustomersInput,
    running: 'Looking up customers',
    failed: 'Could not list customers',
    write: false,
    async run(ctx, w, args) {
      const out = await runListCustomers(ctx, w.user.id, args);
      return { content: out.text, label: out.count ? `Found ${plural(out.count, 'customer')}` : 'No customers yet' };
    },
  }),
  tool({
    name: 'create_bill',
    description: TOOL_TEXT.create_bill.description,
    schema: createBillInput,
    running: 'Creating a bill',
    failed: 'Could not create the bill',
    write: true,
    async run(ctx, w, args) {
      const out = await runCreateBill(ctx, w, args);
      return { content: `${out.text}\nThe user sees this bill as a card with a Print button.`, label: `Created ${out.bill!.document.bill.number}`, card: card(out.bill) };
    },
  }),
  tool({
    name: 'update_bill',
    description: TOOL_TEXT.update_bill.description,
    schema: updateBillInput,
    running: 'Updating a bill',
    failed: 'Could not update the bill',
    write: true,
    async run(ctx, w, args) {
      const out = await runUpdateBill(ctx, w, args);
      return { content: out.text, label: `Updated ${out.bill!.document.bill.number}`, card: card(out.bill) };
    },
  }),
];

const BY_NAME = new Map(ASSISTANT_TOOLS.map((t) => [t.name, t]));

/** JSON Schema for each tool, built once from its zod schema. */
export const TOOL_DEFS: ToolDef[] = ASSISTANT_TOOLS.map((t) => {
  const { $schema: _drop, ...parameters } = z.toJSONSchema(t.schema) as Record<string, unknown>;
  return { name: t.name, description: t.description, parameters };
});

export const runningLabel = (name: string) => BY_NAME.get(name)?.running ?? 'Working';

/**
 * Validates the model's input with the tool's zod schema before running it. Invalid input never runs: the model gets
 * `{"INVALID_JSON": <raw input>}` back as an error result and can retry.
 */
export async function execTool(ctx: Ctx, w: Writer, name: string, args: unknown, raw: string): Promise<ToolOutcome & { ok: boolean }> {
  const t = BY_NAME.get(name);
  if (!t) return { ok: false, content: `Unknown tool "${name}".`, label: 'Unknown tool' };
  const parsed = t.schema.safeParse(args);
  if (!parsed.success) return { ok: false, content: JSON.stringify({ INVALID_JSON: raw }), label: t.failed };
  try {
    if (t.write) await writeLimit(ctx, w.user);
    return { ok: true, ...(await t.run(ctx, w, parsed.data)) };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, content: e.message, label: t.failed };
    ctx.logError(e, `assistant tool ${name} failed`);
    return { ok: false, content: 'Something went wrong in Seznik A4. Try again in a moment.', label: t.failed };
  }
}
