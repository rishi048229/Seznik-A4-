-- Free: 5 conversions and 5 edited-PDF saves a day. Plus and Business: no daily limit (1000000 is shown as "no limit").
-- Same numbers as src/lib/plan.ts TOOL_LIMITS.
update plans set limits = limits || '{"convert_per_day": 5, "pdf_edit_saves_per_day": 5}'::jsonb where id = 'free';
update plans set limits = limits || '{"convert_per_day": 1000000, "pdf_edit_saves_per_day": 1000000}'::jsonb where id in ('plus', 'business');
