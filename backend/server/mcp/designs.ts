// Documents an AI makes for printing: notices, letters, applications, affidavits, certificates, worksheets...
// They are canvas designs (collection `designs`, id = the design id), built here with the app's own canvas code
// (shared/canvas, copied from src/lib/canvas by scripts/sync-shared.mjs), so the phone and the website open them
// in the canvas editor, edit them and print them like a design the person made. Writes go through pushItems().
import { z } from 'zod';
import type { Ctx } from '../context';
import { ApiError, E } from '../errors';
import { pushItems } from '../routes/sync';
import { AI_DOC_KINDS, fillTemplate, markdownToDesign, templateById, templateFields, TEMPLATES, type AiDocKind, type CreatedBy } from '../shared/canvas/ai-docs';
import type { Doc } from '../shared/canvas/types';
import { planAllows } from '../shared/plan';
import type { Principal } from './auth';
import type { ToolOut } from './schemas';

export const DESIGN = 'design:';
/** Same rule as the sync API's item ids. */
const ITEM_ID = /^[A-Za-z0-9_:.-]{1,64}$/;

/** Who writes, and the AI connection it is (recorded on the design as `createdBy`). */
export type DesignWriter = Pick<Principal, 'user' | 'deviceId' | 'connection'>;

export const THERMAL_NOTE =
  'Seznik prints on thermal paper, which can fade with time, heat and plastic sleeves. For an official paper someone must keep (government, legal, certificates), tell the person to print it on Seznik long-life paper or keep a photocopy.';

const KIND_LABEL: Record<AiDocKind, string> = {
  notice: 'Notice',
  letter: 'Letter',
  application: 'Application',
  affidavit: 'Affidavit',
  certificate: 'Certificate',
  worksheet: 'Worksheet',
  minutes: 'Minutes',
  circular: 'Circular',
  order: 'Order',
  other: 'Document',
};

const pageOptions = z
  .object({
    marginMm: z.number().min(8).max(30).optional().describe('Margin on every side in mm (default 18)'),
    fontSize: z.number().min(8).max(18).optional().describe('Body text size in points (default 12; 11 for worksheets)'),
    orientation: z.enum(['portrait', 'landscape']).optional().describe('Default portrait (A4)'),
    font: z.enum(['sans', 'serif']).optional().describe('Default: serif for letters, notices, orders and legal papers; sans otherwise'),
  })
  .strict();

export const createDocumentInput = z.object({
  title: z.string().trim().min(1).max(80).describe('Short name for the document in the Seznik app, e.g. "Water supply notice 24 Dec"'),
  kind: z.enum(AI_DOC_KINDS).describe('What it is; official kinds show a thermal-paper reminder before printing'),
  markdown: z
    .string()
    .min(1)
    .max(40_000)
    .describe(
      'The whole page in Markdown, including its heading: # / ## / ### headings (a single # is centred), paragraphs, - or 1. lists (indent 2 spaces to nest), - [ ] checkboxes, | tables |, **bold whole lines** or a "**Label:** value" line, --- for a line across the page, ::: center / ::: right ... ::: for centred or right-aligned blocks (dates, signatures), and <!-- pagebreak --> for a new page. Single line breaks are kept (write addresses one line each). Use ____ for blanks to fill in by hand.',
    ),
  language: z.enum(['en', 'hi']).optional().describe('hi for Hindi (Devanagari) text; default en'),
  page: pageOptions.optional(),
});

export const listTemplatesInput = z.object({
  query: z.string().trim().max(60).optional().describe('Words to match in the name, category, description or tags, e.g. "notice", "affidavit", "worksheet"'),
  category: z.string().trim().max(40).optional().describe('e.g. "Notices & orders", "Certificates", "Legal", "Study", "Kids", "Forms & registers"'),
  audience: z.enum(['government', 'advocate', 'police', 'student', 'kids', 'teacher', 'shop', 'everyday']).optional(),
  id: z.string().trim().max(60).optional().describe('One template id: returns all its text fields'),
});

export const createFromTemplateInput = z.object({
  templateId: z.string().trim().min(1).max(60).describe('An id from list_templates'),
  title: z.string().trim().max(80).optional().describe('Name for the new document (default: the template name)'),
  fields: z
    .record(z.string().regex(/^f\d{1,3}$/), z.string().max(4000))
    .describe('New text per field id from list_templates, e.g. {"f5": "Water supply will remain closed on 24 December..."}. Fields not given keep the template text.'),
});

const designLink = (ctx: Ctx, id: string) => `${ctx.cfg.websiteUrl}/canvas/${encodeURIComponent(id)}`;

/** The text of a design, page by page (what get_document returns for a design). */
export function designText(doc: Doc): string {
  return doc.pages
    .map((p, i) => {
      const lines = p.elements
        .filter((e) => e.type === 'text' && (e as any).text?.trim())
        .sort((a, b) => a.y - b.y || a.x - b.x)
        .map((e) => (e as any).text as string);
      return `${doc.pages.length > 1 ? `--- page ${i + 1} ---\n` : ''}${lines.join('\n')}`;
    })
    .join('\n');
}

export function designPayload(ctx: Ctx, doc: Doc) {
  return {
    document: {
      id: DESIGN + doc.id,
      kind: 'design' as const,
      name: doc.name,
      pages: doc.pages.length,
      size: doc.presetId,
      docKind: doc.createdBy?.docKind ?? null,
      templateId: doc.template?.id ?? doc.createdBy?.templateId ?? null,
    },
    links: { studio: designLink(ctx, doc.id) },
  };
}

function withCreator(doc: Doc, w: DesignWriter, at: number, extra: Partial<CreatedBy>): Doc {
  const createdBy: CreatedBy = { kind: 'ai', connectionId: w.connection.id, name: w.connection.name.slice(0, 60), at, ...extra };
  return { ...doc, createdAt: at, updatedAt: at, createdBy };
}

async function saveDesign(ctx: Ctx, w: DesignWriter, doc: Doc) {
  if (!ITEM_ID.test(doc.id)) throw new Error(`bad design id ${doc.id}`);
  const out = await pushItems(ctx, w.user, w.deviceId, [{ collection: 'designs', id: doc.id, updatedAt: doc.updatedAt, data: doc as unknown as Record<string, unknown> }]);
  const r = out.results[0];
  if (r?.status === 'ok') return;
  if (r?.reason === 'storage quota exceeded') throw E.conflict('Your Seznik cloud storage is full. Delete a few old designs and try again.', 'rejected');
  if (r?.reason?.includes('larger than 256 KB')) throw E.badRequest('This document is too long to save in one go. Split it into two documents.');
  throw E.conflict(`The document could not be saved (${r?.reason ?? 'unknown reason'}).`, 'rejected');
}

function savedText(ctx: Ctx, doc: Doc, what: string, notes: string[]) {
  const official = !!doc.official || !!doc.template?.audience?.some((a) => a === 'government' || a === 'advocate' || a === 'police');
  return [
    `Saved ${what} "${doc.name}" (${doc.pages.length} A4 page${doc.pages.length === 1 ? '' : 's'}), id ${DESIGN + doc.id}.`,
    'It is in the Seznik app now (Canvas, and "Use with your AI" > Made by your AI), ready to preview, edit and print.',
    `Open it on the website: ${designLink(ctx, doc.id)}`,
    ...notes,
    'To print it on the Seznik printer, ask me to print it (the Seznik app must be open on a phone connected to the printer).',
    ...(official ? [THERMAL_NOTE] : []),
  ].join('\n');
}

export async function runCreateDocument(ctx: Ctx, w: DesignWriter, args: z.infer<typeof createDocumentInput>): Promise<ToolOut> {
  const now = ctx.now();
  const built = markdownToDesign({ title: args.title, kind: args.kind, markdown: args.markdown, language: args.language, page: args.page });
  const doc = withCreator(built, w, now, { docKind: args.kind });
  await saveDesign(ctx, w, doc);
  return {
    text: savedText(ctx, doc, KIND_LABEL[args.kind].toLowerCase(), []),
    structured: designPayload(ctx, doc),
    summary: `created ${args.kind} "${doc.name}" (${doc.pages.length} p)`,
  };
}

/** Plus and Business open premium templates (shared/plan.ts, the same table as the apps). */
export const canUsePremium = (plan: string | null | undefined) => planAllows(plan, 'premium_templates');

export async function runListTemplates(ctx: Ctx, w: Pick<Principal, 'user'>, args: z.infer<typeof listTemplatesInput>): Promise<ToolOut> {
  const premiumOk = canUsePremium(w.user.plan);
  const q = args.query?.toLowerCase().split(/\s+/).filter(Boolean) ?? [];
  let list = TEMPLATES;
  if (args.id) list = list.filter((t) => t.id === args.id);
  if (args.category) list = list.filter((t) => t.category.toLowerCase() === args.category!.toLowerCase());
  if (args.audience) list = list.filter((t) => t.audience.includes(args.audience as any));
  if (q.length) list = list.filter((t) => q.every((word) => [t.id, t.label, t.category, t.blurb, ...(t.tags ?? []), ...t.audience].join(' ').toLowerCase().includes(word)));
  if (args.id && !list.length) throw new ApiError(404, 'not_found', `No template "${args.id}". Call list_templates without an id to see them all.`);
  const withFields = list.length <= 6;
  const templates = list.map((t) => ({
    id: t.id,
    name: t.label,
    category: t.category,
    audience: t.audience,
    premium: !!t.premium,
    available: !t.premium || premiumOk,
    pageSize: t.presetId,
    description: t.blurb,
    ...(withFields ? { fields: templateFields(t).map((f) => ({ id: f.id, page: f.page, text: f.text, fits: f.fits })) } : {}),
  }));
  const text = templates.length
    ? [
        `${templates.length} template${templates.length === 1 ? '' : 's'}${premiumOk ? '' : ' (premium ones need Seznik Professional)'}:`,
        ...templates.map((t) => {
          const head = `- ${t.id}: ${t.name} · ${t.category} · for ${t.audience.join(', ')}${t.premium ? ' · premium' : ''} · ${t.description}`;
          if (!('fields' in t) || !t.fields) return head;
          return [head, ...t.fields.map((f) => `    ${f.id}${f.page > 1 ? ` (page ${f.page})` : ''}, ~${f.fits} chars: ${JSON.stringify(f.text.length > 140 ? `${f.text.slice(0, 140)}…` : f.text)}`)].join('\n');
        }),
        withFields
          ? 'Fill a template with create_from_template: give the field ids you change and their new text (keep each about as long as it fits). Replace placeholders like ____ or (Name) with real details, or leave them as blanks to fill by hand.'
          : 'Call list_templates with an id (or a narrower query) to see a template\'s text fields.',
      ].join('\n')
    : 'No template matches. Try another word, or make the page from Markdown with create_document.';
  return { text, structured: { templates }, summary: `listed templates (${templates.length})` };
}

export async function runCreateFromTemplate(ctx: Ctx, w: DesignWriter, args: z.infer<typeof createFromTemplateInput>): Promise<ToolOut> {
  const tpl = templateById(args.templateId);
  if (!tpl) throw new ApiError(404, 'not_found', `No template "${args.templateId}". Use list_templates to find one.`);
  if (tpl.premium && !canUsePremium(w.user.plan)) {
    throw E.planRequired(
      `"${tpl.label}" is a premium template: it needs Seznik Professional. Pick a template that is not premium (list_templates shows "premium"), or make the page from Markdown with create_document.`,
    );
  }
  const now = ctx.now();
  const filled = fillTemplate(tpl, args.fields, args.title);
  const doc = withCreator(filled.doc, w, now, { templateId: tpl.id });
  await saveDesign(ctx, w, doc);
  const notes = [
    ...(filled.unknown.length ? [`These field ids are not in this template and were skipped: ${filled.unknown.join(', ')}.`] : []),
    ...(filled.overflow.length ? [`Some text now runs to the bottom edge of ${filled.overflow.join(', ')}: shorten the longest fields, or the person can fix it in the canvas.`] : []),
  ];
  return {
    text: savedText(ctx, doc, `from the "${tpl.label}" template`, notes),
    structured: { ...designPayload(ctx, doc), template: { id: tpl.id, name: tpl.label }, skippedFields: filled.unknown, overflow: filled.overflow },
    summary: `created from template ${tpl.id}`,
  };
}

/** A design by "design:<id>" or its bare id. */
export async function findDesign(ctx: Ctx, userId: string, ref: string): Promise<{ id: string; rev: number; updatedAt: number; doc: Doc } | null> {
  const raw = ref.trim().startsWith(DESIGN) ? ref.trim().slice(DESIGN.length) : ref.trim();
  if (!ITEM_ID.test(raw)) return null;
  const r = await ctx.db.tx(
    (q) => q.query(`select id, rev, client_updated_at, data from items where user_id = $1 and collection = 'designs' and id = $2 and not deleted`, [userId, raw]),
    { userId },
  );
  const row = r.rows[0];
  if (!row?.data || typeof row.data !== 'object' || !Array.isArray(row.data.pages)) return null;
  return { id: row.id, rev: Number(row.rev), updatedAt: Number(row.client_updated_at), doc: { ...row.data, id: row.id } as Doc };
}

/** Designs matching words in their name (newest first). */
export async function searchDesigns(ctx: Ctx, userId: string, query: string | undefined, limit: number) {
  const params: unknown[] = [userId];
  let where = `user_id = $1 and collection = 'designs' and not deleted and data is not null`;
  if (query?.trim()) {
    params.push('%' + query.trim().replace(/[\\%_]/g, (c) => '\\' + c) + '%');
    where += ` and coalesce(data->>'name', '') ilike $${params.length}`;
  }
  params.push(limit);
  const r = await ctx.db.tx(
    (q) =>
      q.query(
        `select id, client_updated_at, data->>'name' as name, jsonb_array_length(case when jsonb_typeof(data->'pages') = 'array' then data->'pages' else '[]'::jsonb end) as pages,
                data->'createdBy'->>'name' as by
           from items where ${where} order by client_updated_at desc limit $${params.length}`,
        params,
      ),
    { userId },
  );
  return r.rows.map((row: any) => ({ id: DESIGN + row.id, kind: 'design' as const, name: String(row.name ?? ''), pages: Number(row.pages) || 0, madeBy: row.by ?? null, updatedAt: Number(row.client_updated_at) }));
}
