-- Starter (free) and Professional (plus). Same numbers as src/lib/plan.ts (a test checks).
-- Professional: 500 a day for EACH converter, 500 edited PDF saves a day, 300 MB, 3000 far prints a month.
update plans set name = 'Starter' where id = 'free';
update plans set name = 'Professional', price_inr_monthly = 199,
  limits = limits || '{"convert_per_day": 500, "pdf_edit_saves_per_day": 500, "storage_bytes": 314572800, "far_prints_per_month": 3000}'::jsonb
 where id = 'plus';
update plans set limits = limits || '{"far_prints_per_month": 1000000}'::jsonb where id = 'business';
update users set storage_quota_bytes = 314572800 where plan = 'plus';

-- Conversions of the day for each converter: {"word-to-pdf": 3}.
alter table tool_usage add column if not exists by_tool jsonb not null default '{}'::jsonb;

create table if not exists far_print_usage (
  user_id uuid not null references users (id) on delete cascade,
  month   text not null check (month ~ '^\d{4}-\d{2}$'),                -- India time
  jobs    integer not null default 0 check (jobs >= 0),
  primary key (user_id, month)
);
alter table far_print_usage enable row level security;
alter table far_print_usage force row level security;
drop policy if exists far_print_usage_isolation on far_print_usage;
create policy far_print_usage_isolation on far_print_usage
  using (user_id = app_user_id() or app_bypass())
  with check (user_id = app_user_id() or app_bypass());
grant select, insert, update, delete on far_print_usage to seznik_app;
