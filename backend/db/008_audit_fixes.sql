-- Production-audit fixes (2026-12-23). Additive only: the old API version keeps working while this deploys.
--
--   * durable_counters: money budgets (SMS / email) that must survive a Neon restart (rate_limits is unlogged).
--   * refresh_tokens.parent_id / grace_used_at: a refresh whose response was lost can be retried once (API-09).
--   * mcp_connections.expires_at: personal keys expire (API-03 / API-28).
--   * blob_deletions: stored files that could not be deleted are retried instead of forgotten (API-19).
--   * audit_log retention index (API-19) and the worker's scan indexes.
--   * sync_push(): a write that names the version it edited is accepted only if that is still the latest (API-08).

-- ---------------------------------------------------------------------------------------------
-- Durable fixed-window counters (same shape as rate_limits, but WAL-logged).
-- ---------------------------------------------------------------------------------------------
create table if not exists durable_counters (
  key          text primary key,
  window_start timestamptz not null,
  count        integer not null
);
create index if not exists durable_counters_window_idx on durable_counters (window_start);

-- ---------------------------------------------------------------------------------------------
-- Refresh token chain: which token a token was rotated from, and whether its one grace retry was spent.
-- ---------------------------------------------------------------------------------------------
alter table refresh_tokens add column if not exists parent_id uuid;
alter table refresh_tokens add column if not exists grace_used_at timestamptz;
create index if not exists refresh_tokens_parent_idx on refresh_tokens (parent_id) where parent_id is not null;
create index if not exists refresh_tokens_expiry_idx on refresh_tokens (expires_at);

-- ---------------------------------------------------------------------------------------------
-- Personal keys (sz_live_...) get an expiry. Existing keys: one year from today.
-- ---------------------------------------------------------------------------------------------
alter table mcp_connections add column if not exists expires_at timestamptz;
update mcp_connections set expires_at = now() + interval '365 days' where kind = 'key' and expires_at is null and revoked_at is null;

-- ---------------------------------------------------------------------------------------------
-- Stored files whose delete failed (Spaces error) or that belong to a purged account. The worker retries them.
-- ---------------------------------------------------------------------------------------------
create table if not exists blob_deletions (
  key        text primary key check (char_length(key) <= 200),
  attempts   integer not null default 0,
  last_error text check (char_length(last_error) <= 200),
  created_at timestamptz not null default now(),
  next_at    timestamptz not null default now()
);
create index if not exists blob_deletions_next_idx on blob_deletions (next_at);

-- ---------------------------------------------------------------------------------------------
-- Indexes for the worker's periodic scans (they were sequential scans).
-- ---------------------------------------------------------------------------------------------
create index if not exists audit_log_created_idx on audit_log (created_at);
create index if not exists blobs_created_idx on blobs (created_at);
create index if not exists users_deleted_idx on users (deleted_at) where deleted_at is not null;
create index if not exists items_tombstone_idx on items (server_updated_at) where deleted;

-- ---------------------------------------------------------------------------------------------
-- Push: conflict detection by revision instead of device clocks.
--
-- base_rev in p_items is now null when the client did not say which version it edited (older apps for a brand-new
-- item, first uploads). Rules for an item that already exists:
--   documents / designs with a base_rev: accepted only when base_rev = the current rev (or the current version was
--     written by this same device). Anything else is a conflict, whatever the clocks say; the client keeps its edit
--     as a copy and takes the server version.
--   no base_rev, or settings / recents: as before (base matches, or the client clock is newer).
-- A retry of a write already applied (same device, same client time) still succeeds without a change.
-- ---------------------------------------------------------------------------------------------
create or replace function sync_push(p_user uuid, p_device text, p_items jsonb)
returns table (ord int, out_collection collection_kind, out_id text, status text, out_rev int, out_seq bigint)
language plpgsql
as $$
declare
  it        jsonb;
  cur       items%rowtype;
  v_coll    collection_kind;
  v_id      text;
  v_cts     bigint;
  v_base    int;
  v_del     boolean;
  v_size    int;
  v_seq     bigint;
  v_quota   bigint;
  v_used    bigint;
  v_n       int := 0;
  v_blob    text;
  v_stale   boolean;
begin
  -- Lock this user's sync row: pushes from several devices are serialised here.
  select s.seq into v_seq from user_sync s where s.user_id = p_user for update;
  if not found then
    insert into user_sync (user_id) values (p_user) on conflict do nothing;
    select s.seq into v_seq from user_sync s where s.user_id = p_user for update;
  end if;
  select u.storage_quota_bytes into v_quota from users u where u.id = p_user;
  select s.items_bytes + s.blobs_bytes into v_used from user_sync s where s.user_id = p_user;

  for it in select value from jsonb_array_elements(p_items) loop
    v_n := v_n + 1;
    v_coll := (it ->> 'collection')::collection_kind;
    v_id   := it ->> 'id';
    v_cts  := (it ->> 'client_updated_at')::bigint;
    v_base := (it ->> 'base_rev')::int;
    v_del  := coalesce((it ->> 'deleted')::boolean, false);
    v_size := coalesce((it ->> 'size_bytes')::int, 0);

    select * into cur from items i where i.user_id = p_user and i.collection = v_coll and i.id = v_id for update;

    if found and cur.client_updated_at = v_cts and cur.device_id = p_device then
      -- A retry of a write we already applied: succeed without changing anything.
      return query select v_n, v_coll, v_id, 'ok'::text, cur.rev, cur.seq;
      continue;
    end if;

    if found then
      if v_base is not null and v_coll in ('documents', 'designs') then
        -- The latest version came from this same device: its edits are a straight line (a lost push response
        -- followed by another edit is not a conflict with itself).
        v_stale := v_base <> cur.rev and cur.device_id <> p_device;
      else
        v_stale := not (coalesce(v_base, 0) = cur.rev or v_cts > cur.client_updated_at);
      end if;
      if v_stale then
        return query select v_n, v_coll, v_id, 'conflict'::text, cur.rev, cur.seq;
        continue;
      end if;
    end if;

    if not v_del and v_used + v_size - coalesce(cur.size_bytes, 0) > v_quota then
      return query select v_n, v_coll, v_id, 'quota'::text, coalesce(cur.rev, 0), coalesce(cur.seq, 0::bigint);
      continue;
    end if;

    v_seq := v_seq + 1;

    if found then
      update items i set
        rev = cur.rev + 1, seq = v_seq, client_updated_at = v_cts, server_updated_at = now(),
        deleted = v_del, device_id = p_device,
        meta = case when v_del then '{}'::jsonb else coalesce(it -> 'meta', '{}'::jsonb) end,
        data = case when v_del then null else it -> 'data' end,
        data_blob = case when v_del then null else it ->> 'data_blob' end,
        size_bytes = case when v_del then 0 else v_size end
      where i.user_id = p_user and i.collection = v_coll and i.id = v_id;
      v_used := v_used - cur.size_bytes + case when v_del then 0 else v_size end;
      update user_sync s set items_count = s.items_count + (case when cur.deleted and not v_del then 1 when not cur.deleted and v_del then -1 else 0 end) where s.user_id = p_user;
      return query select v_n, v_coll, v_id, 'ok'::text, cur.rev + 1, v_seq;
    else
      insert into items (user_id, collection, id, rev, seq, client_updated_at, deleted, device_id, meta, data, data_blob, size_bytes)
      values (p_user, v_coll, v_id, 1, v_seq, v_cts, v_del, p_device,
              case when v_del then '{}'::jsonb else coalesce(it -> 'meta', '{}'::jsonb) end,
              case when v_del then null else it -> 'data' end,
              case when v_del then null else it ->> 'data_blob' end,
              case when v_del then 0 else v_size end);
      v_used := v_used + case when v_del then 0 else v_size end;
      update user_sync s set items_count = s.items_count + (case when v_del then 0 else 1 end) where s.user_id = p_user;
      return query select v_n, v_coll, v_id, 'ok'::text, 1, v_seq;
    end if;

    -- Re-point this item's blob references (blobs must already be registered and confirmed).
    delete from item_blobs b where b.user_id = p_user and b.collection = v_coll and b.item_id = v_id;
    if not v_del and it ? 'blobs' then
      for v_blob in select jsonb_array_elements_text(it -> 'blobs') loop
        insert into item_blobs (user_id, collection, item_id, sha256) values (p_user, v_coll, v_id, v_blob) on conflict do nothing;
      end loop;
    end if;
  end loop;

  update user_sync s set seq = v_seq, items_bytes = greatest(0, v_used - s.blobs_bytes), updated_at = now() where s.user_id = p_user;
end;
$$;
