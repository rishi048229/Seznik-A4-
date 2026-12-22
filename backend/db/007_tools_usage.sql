-- PDF & Convert: daily limits for the document converters and the PDF editor (contract: backend/TOOLS-USAGE.md).
-- The conversions themselves run on the user's phone or browser; the server only counts them, per user per day
-- (calendar day in India time, "2026-12-22").

create table if not exists tool_usage (
  user_id    uuid not null references users (id) on delete cascade,
  day        text not null check (day ~ '^\d{4}-\d{2}-\d{2}$'),
  converts   integer not null default 0 check (converts >= 0),
  pdf_saves  integer not null default 0 check (pdf_saves >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- Owner-only, like every other user table.
alter table tool_usage enable row level security;
alter table tool_usage force row level security;
drop policy if exists tool_usage_isolation on tool_usage;
create policy tool_usage_isolation on tool_usage
  using (user_id = app_user_id() or app_bypass())
  with check (user_id = app_user_id() or app_bypass());

grant select, insert, update, delete on tool_usage to seznik_app;

-- Free 10 conversions and 5 edited-PDF saves a day; Plus 500 / 500; Business 2000 / 2000.
update plans set limits = limits || '{"convert_per_day": 10, "pdf_edit_saves_per_day": 5}'::jsonb where id = 'free';
update plans set limits = limits || '{"convert_per_day": 500, "pdf_edit_saves_per_day": 500}'::jsonb where id = 'plus';
update plans set limits = limits || '{"convert_per_day": 2000, "pdf_edit_saves_per_day": 2000}'::jsonb where id = 'business';
