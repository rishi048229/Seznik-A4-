import { z } from 'zod';
import { E } from './errors';

/** Parse and validate. The message names the offending fields but never echoes their values. */
export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const r = schema.safeParse(value ?? {});
  if (r.success) return r.data;
  const where = r.error.issues
    .slice(0, 3)
    .map((i) => (i.path.length ? i.path.join('.') : 'body') + ': ' + i.code)
    .join('; ');
  throw E.badRequest(`Invalid request (${where})`);
}
