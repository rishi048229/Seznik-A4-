-- Node API additions: token versions, stream tickets, rate limits, row level security.
-- Runs after 001_init.sql through the DIRECT connection, as the database owner.

alter table users add column if not exists token_version integer not null default 0;

-- One-time tickets for the websocket (browsers cannot set headers on a WebSocket). Stored hashed.
create table if not exists stream_tickets (
  ticket_hash bytea primary key,
  user_id     uuid not null references users (id) on delete cascade,
  device_id   text not null,
  expires_at  timestamptz not null
);
create index if not exists stream_tickets_exp_idx on stream_tickets (expires_at);

-- Fixed-window counters shared by every API instance. Unlogged: losing them on a crash is harmless.
create unlogged table if not exists rate_limits (
  key          text primary key,
  window_start timestamptz not null,
  count        integer not null
);
create index if not exists rate_limits_window_idx on rate_limits (window_start);

-- ---------------------------------------------------------------------------------------------
-- Row level security: a bug in a route cannot read another user's rows.
--   The API connects as `seznik_app` (no BYPASSRLS) and, per request transaction, runs
--   set_config('app.user_id', <uuid>, true). Auth lookups and jobs use app.bypass = 'on' instead.
-- ---------------------------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'seznik_app') then
    create role seznik_app login;          -- set its password out of band (see backend/README.md)
  end if;
end $$;

create or replace function app_user_id() returns uuid language sql stable as
$$ select nullif(current_setting('app.user_id', true), '')::uuid $$;
create or replace function app_bypass() returns boolean language sql stable as
$$ select coalesce(current_setting('app.bypass', true), '') = 'on' $$;

do $$
declare t text;
begin
  foreach t in array array['items', 'blobs', 'item_blobs', 'devices', 'refresh_tokens', 'user_sync'] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format('drop policy if exists %I on %I', t || '_isolation', t);
    execute format(
      'create policy %I on %I using (user_id = app_user_id() or app_bypass()) with check (user_id = app_user_id() or app_bypass())',
      t || '_isolation', t);
  end loop;
end $$;

grant usage on schema public to seznik_app;
grant select, insert, update, delete on all tables in schema public to seznik_app;
grant usage, select on all sequences in schema public to seznik_app;
grant execute on all functions in schema public to seznik_app;
alter default privileges in schema public grant select, insert, update, delete on tables to seznik_app;
alter default privileges in schema public grant usage, select on sequences to seznik_app;
alter default privileges in schema public grant execute on functions to seznik_app;
