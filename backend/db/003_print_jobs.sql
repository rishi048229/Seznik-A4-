-- Print from anywhere: a signed-in device (the website or another phone) sends a rendered A4 PDF to the
-- user's phones, the phone that takes it prints it on its connected Seznik printer and reports back.
--
--  queued    -> received (a phone took it) | cancelled
--  received  -> printing | failed | cancelled (dismissed on the phone) | queued (handed back)
--  printing  -> done | failed
--  failed    -> queued (send again)
-- Only the phone that took a job (claimed_by) may move it on from received/printing.
-- A job lives 24 hours; the worker deletes expired rows (the PDF blob is collected like any unreferenced blob).

-- Print files are PDF blobs (up to 16 MB, checked by the API).
alter table blobs drop constraint if exists blobs_content_type_check;
alter table blobs add constraint blobs_content_type_check
  check (content_type in ('image/png', 'image/jpeg', 'image/webp', 'application/json', 'application/pdf'));

create table if not exists print_jobs (
  user_id        uuid not null references users (id) on delete cascade,
  id             uuid not null,
  source_device  text not null check (source_device ~ '^[A-Za-z0-9_-]{1,64}$'),
  source_name    text check (char_length(source_name) <= 60),
  target_device  text check (target_device ~ '^[A-Za-z0-9_-]{1,64}$'),     -- null: any of my phones
  title          text not null check (char_length(title) between 1 and 120),
  page_count     int  not null check (page_count between 1 and 200),
  pdf_sha256     text not null check (pdf_sha256 ~ '^[a-f0-9]{64}$'),
  pdf_size       bigint not null check (pdf_size > 0),
  copies         int  not null default 1 check (copies between 1 and 20),
  status         text not null default 'queued'
                   check (status in ('queued', 'received', 'printing', 'done', 'failed', 'cancelled')),
  error          text check (char_length(error) <= 200),
  claimed_by     text check (claimed_by ~ '^[A-Za-z0-9_-]{1,64}$'),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  expires_at     timestamptz not null,
  primary key (user_id, id)
);

-- The phone's "anything for me?" query and the sender's recent list: newest first, per user.
create index if not exists print_jobs_recent_idx on print_jobs (user_id, created_at desc);
-- Open jobs only (small partial index): queued/received/printing.
create index if not exists print_jobs_open_idx on print_jobs (user_id, created_at)
  where status in ('queued', 'received', 'printing');
-- Cleanup by expiry, and "is this PDF still needed" for the blob collector.
create index if not exists print_jobs_expiry_idx on print_jobs (expires_at);
create index if not exists print_jobs_blob_idx on print_jobs (user_id, pdf_sha256);

alter table print_jobs enable row level security;
alter table print_jobs force row level security;
drop policy if exists print_jobs_isolation on print_jobs;
create policy print_jobs_isolation on print_jobs
  using (user_id = app_user_id() or app_bypass())
  with check (user_id = app_user_id() or app_bypass());

grant select, insert, update, delete on print_jobs to seznik_app;
