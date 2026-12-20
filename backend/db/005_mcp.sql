-- Seznik MCP server: AI apps (Claude, ChatGPT, Cursor, Gemini CLI, ...) use a user's Seznik A4 account.
-- Two ways in, both end up as one row in mcp_connections ("Connected AIs" on the website):
--   * OAuth 2.1 (authorization code + PKCE, dynamic client registration): Claude / ChatGPT custom connectors.
--   * Personal keys (sz_live_...): pasted into Cursor / Gemini CLI / Claude Code config.
-- Every secret (codes, access/refresh tokens, keys) is stored as sha256, never in clear.
-- Print jobs may now point at a synced document instead of a PDF (the phone renders and prints it).

-- ---------------------------------------------------------------------------------------------
-- OAuth clients (RFC 7591 dynamic registration). Not owned by a user: privileged access only.
-- ---------------------------------------------------------------------------------------------
create table if not exists oauth_clients (
  client_id     text primary key check (client_id ~ '^[A-Za-z0-9_-]{16,64}$'),
  client_name   text not null check (char_length(client_name) between 1 and 100),
  client_uri    text check (char_length(client_uri) <= 300),
  redirect_uris text[] not null check (cardinality(redirect_uris) between 1 and 10),
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz
);

-- A browser on its way through /oauth/authorize -> website consent page. Short lived, single use.
create table if not exists oauth_requests (
  id             text primary key check (id ~ '^[A-Za-z0-9_-]{20,64}$'),
  client_id      text not null references oauth_clients (client_id) on delete cascade,
  redirect_uri   text not null check (char_length(redirect_uri) <= 500),
  code_challenge text not null check (code_challenge ~ '^[A-Za-z0-9_-]{43,128}$'),
  state          text check (char_length(state) <= 500),
  scopes         text[] not null,
  resource       text check (char_length(resource) <= 300),
  status         text not null default 'pending' check (status in ('pending', 'approved', 'denied')),
  user_id        uuid references users (id) on delete cascade,
  created_at     timestamptz not null default now(),
  expires_at     timestamptz not null
);
create index if not exists oauth_requests_expiry_idx on oauth_requests (expires_at);

-- ---------------------------------------------------------------------------------------------
-- Connections: one approved AI app (kind = oauth) or one personal key (kind = key). Owner-only.
-- Revoking a connection kills its tokens (the token check joins on revoked_at).
-- ---------------------------------------------------------------------------------------------
create table if not exists mcp_connections (
  user_id      uuid not null references users (id) on delete cascade,
  id           uuid not null,
  kind         text not null check (kind in ('oauth', 'key')),
  name         text not null check (char_length(name) between 1 and 100),
  client_id    text references oauth_clients (client_id) on delete set null,
  scopes       text[] not null,
  key_hash     bytea,
  key_preview  text check (char_length(key_preview) <= 40),
  created_at   timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at   timestamptz,
  primary key (user_id, id),
  check ((kind = 'key') = (key_hash is not null))
);
create unique index if not exists mcp_connections_id_uq on mcp_connections (id);
create unique index if not exists mcp_connections_key_uq on mcp_connections (key_hash) where key_hash is not null;
create index if not exists mcp_connections_live_idx on mcp_connections (user_id, created_at desc) where revoked_at is null;

-- One-time authorization codes (5 minutes).
create table if not exists oauth_codes (
  code_hash      bytea primary key,
  user_id        uuid not null references users (id) on delete cascade,
  connection_id  uuid not null,
  client_id      text not null,
  redirect_uri   text not null,
  code_challenge text not null,
  scopes         text[] not null,
  resource       text,
  created_at     timestamptz not null default now(),
  expires_at     timestamptz not null,
  used_at        timestamptz,
  foreign key (user_id, connection_id) references mcp_connections (user_id, id) on delete cascade
);
create index if not exists oauth_codes_expiry_idx on oauth_codes (expires_at);

-- Access (1 hour) and refresh (60 days, rotated on every use) tokens.
create table if not exists oauth_tokens (
  token_hash    bytea primary key,
  user_id       uuid not null references users (id) on delete cascade,
  connection_id uuid not null,
  kind          text not null check (kind in ('access', 'refresh')),
  scopes        text[] not null,
  created_at    timestamptz not null default now(),
  expires_at    timestamptz not null,
  used_at       timestamptz,                 -- refresh tokens: set when rotated
  revoked_at    timestamptz,
  foreign key (user_id, connection_id) references mcp_connections (user_id, id) on delete cascade
);
create index if not exists oauth_tokens_conn_idx on oauth_tokens (user_id, connection_id) where revoked_at is null;
create index if not exists oauth_tokens_expiry_idx on oauth_tokens (expires_at);

-- What each AI did (tool name + a short summary, never secrets). Kept 90 days by the worker.
create table if not exists mcp_activity (
  user_id         uuid not null references users (id) on delete cascade,
  id              bigint generated always as identity,
  connection_id   uuid,
  connection_name text check (char_length(connection_name) <= 100),
  tool            text not null check (char_length(tool) <= 60),
  summary         text check (char_length(summary) <= 200),
  ok              boolean not null,
  at              timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists mcp_activity_recent_idx on mcp_activity (user_id, at desc);

-- ---------------------------------------------------------------------------------------------
-- Row level security, same rule as every other table: owner rows, or a privileged transaction.
-- Clients and pending requests have no owner yet, so only privileged transactions see them.
-- ---------------------------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['mcp_connections', 'oauth_codes', 'oauth_tokens', 'mcp_activity'] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format('drop policy if exists %I on %I', t || '_isolation', t);
    execute format(
      'create policy %I on %I using (user_id = app_user_id() or app_bypass()) with check (user_id = app_user_id() or app_bypass())',
      t || '_isolation', t);
  end loop;
  foreach t in array array['oauth_clients', 'oauth_requests'] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format('drop policy if exists %I on %I', t || '_privileged', t);
    execute format('create policy %I on %I using (app_bypass()) with check (app_bypass())', t || '_privileged', t);
  end loop;
end $$;

grant select, insert, update, delete on oauth_clients, oauth_requests, mcp_connections, oauth_codes, oauth_tokens, mcp_activity to seznik_app;
grant usage, select on all sequences in schema public to seznik_app;

-- ---------------------------------------------------------------------------------------------
-- Print jobs that name a synced document (kind "document") instead of carrying a PDF.
--   source = { "kind": "document", "collection": "documents", "id": "bill:<id>" }
-- A job has a PDF, a source, or both.
-- ---------------------------------------------------------------------------------------------
alter table print_jobs alter column pdf_sha256 drop not null;
alter table print_jobs alter column pdf_size drop not null;
alter table print_jobs add column if not exists source jsonb;
alter table print_jobs drop constraint if exists print_jobs_pdf_or_source;
alter table print_jobs add constraint print_jobs_pdf_or_source check (
  (pdf_sha256 is not null and pdf_size is not null) or (source is not null and jsonb_typeof(source) = 'object')
);
