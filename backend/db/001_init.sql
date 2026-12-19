-- Seznik A4 cloud schema (PostgreSQL 15+, built for Neon).
-- Run through a DIRECT (non-pooled) connection. See backend/DESIGN.md for the reasoning.
--
-- Rules the schema enforces:
--   * every synced row is keyed by (user_id, collection, id): one user can never touch another's data
--   * every change gets a per-user, strictly increasing `seq`; clients pull "everything after my seq"
--   * deletes are tombstones (deleted = true) until the purge job removes them
--   * sizes and counts are tracked on write so quota checks are one row read

create extension if not exists citext;

-- ---------------------------------------------------------------------------------------------
-- Accounts and login
-- ---------------------------------------------------------------------------------------------

create table users (
  id                  uuid primary key default gen_random_uuid(),
  email               citext,
  email_verified_at   timestamptz,
  phone               text check (phone ~ '^\+[1-9][0-9]{7,14}$'),   -- E.164
  phone_verified_at   timestamptz,
  password_hash       text,                                           -- argon2id; null for Google/phone-only users
  display_name        text,
  locale              text not null default 'en',
  plan                text not null default 'free' check (plan in ('free', 'plus', 'business')),
  plan_expires_at     timestamptz,                                    -- null = no expiry (free) or managed by subscription
  storage_quota_bytes bigint not null default 104857600,              -- 100 MB, overridden by the plan
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  deleted_at          timestamptz,                                    -- set when the user asks to delete; purge job finishes it
  check (email is not null or phone is not null)
);
-- Unique among live accounts only, so a deleted account's email can sign up again.
create unique index users_email_uq on users (email) where deleted_at is null and email is not null;
create unique index users_phone_uq on users (phone) where deleted_at is null and phone is not null;

-- Google (and any later provider) login: one row per linked identity.
create table auth_identities (
  user_id    uuid not null references users (id) on delete cascade,
  provider   text not null check (provider in ('google')),
  subject    text not null,                                           -- the provider's stable user id
  email      citext,
  created_at timestamptz not null default now(),
  primary key (provider, subject)
);
create index auth_identities_user_idx on auth_identities (user_id);

-- Refresh tokens are stored hashed and rotated on every use. `family_id` lets us revoke the whole
-- chain if an old (already used) token shows up again, which means it was stolen.
create table refresh_tokens (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users (id) on delete cascade,
  family_id   uuid not null,
  device_id   text not null,
  token_hash  bytea not null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  used_at     timestamptz,
  revoked_at  timestamptz
);
create unique index refresh_tokens_hash_uq on refresh_tokens (token_hash);
create index refresh_tokens_user_idx on refresh_tokens (user_id) where revoked_at is null;
create index refresh_tokens_family_idx on refresh_tokens (family_id);

-- One-time codes for email verification, password reset and phone login. Codes are hashed.
create table otp_challenges (
  id           uuid primary key default gen_random_uuid(),
  target       text not null,                                         -- email or E.164 phone
  channel      text not null check (channel in ('email', 'sms')),
  purpose      text not null check (purpose in ('verify', 'login', 'reset')),
  code_hash    bytea not null,
  attempts     smallint not null default 0,
  max_attempts smallint not null default 5,
  expires_at   timestamptz not null,
  consumed_at  timestamptz,
  created_at   timestamptz not null default now()
);
-- Used for "at most N codes per target per hour" and to find the live challenge.
create index otp_target_idx on otp_challenges (target, created_at desc);

-- A signed-in install (phone or browser). last_pulled_seq lets the purge job know how far back
-- tombstones must be kept so a sleeping device can still learn about deletes.
create table devices (
  user_id         uuid not null references users (id) on delete cascade,
  device_id       text not null check (device_id ~ '^[A-Za-z0-9_-]{1,64}$'),
  platform        text not null check (platform in ('android', 'ios', 'web')),
  name            text,
  app_version     text,
  push_token      text,                                               -- optional silent-push token
  last_pulled_seq bigint not null default 0,
  created_at      timestamptz not null default now(),
  last_seen_at    timestamptz not null default now(),
  primary key (user_id, device_id)
);

-- ---------------------------------------------------------------------------------------------
-- Sync
-- ---------------------------------------------------------------------------------------------

create type collection_kind as enum ('documents', 'designs', 'settings', 'recents');

-- One hot row per user. A push locks it, so concurrent pushes from two devices run one after the
-- other and `seq` order always equals commit order (no pull can miss a change).
create table user_sync (
  user_id      uuid primary key references users (id) on delete cascade,
  seq          bigint not null default 0,
  purge_floor  bigint not null default 0,                             -- tombstones at or below this were removed
  items_count  integer not null default 0,
  items_bytes  bigint not null default 0,
  blobs_bytes  bigint not null default 0,
  updated_at   timestamptz not null default now()
);

create table items (
  user_id           uuid not null references users (id) on delete cascade,
  collection        collection_kind not null,
  id                text not null check (id ~ '^[A-Za-z0-9_:.-]{1,64}$'),
  rev               integer not null default 1,
  seq               bigint not null,
  client_updated_at bigint not null,                                   -- ms, the editing device's clock; drives last-writer-wins
  server_updated_at timestamptz not null default now(),
  deleted           boolean not null default false,
  device_id         text not null,
  -- Small, queryable summary the server derives on write (title, kind, number, total, date...).
  -- Lists and searches read this and never touch `data`.
  meta              jsonb not null default '{}',
  data              jsonb,                                             -- null for tombstones and for bodies stored as a photo-style blob
  data_blob         text check (data_blob ~ '^[0-9a-f]{64}$'),
  size_bytes        integer not null default 0,
  primary key (user_id, collection, id)
) with (fillfactor = 85);                                              -- updates are common: leave room for HOT updates

-- THE pull index. "All changes after seq N for user U" is one index range scan, in order.
create unique index items_pull_idx on items (user_id, seq);

-- Listing a collection newest first (web lists, "recent designs"), without reading `data`.
create index items_list_idx on items (user_id, collection, client_updated_at desc) include (id, rev) where not deleted;

-- Optional search over the summary (title/number/customer). Enable per-field expression indexes
-- below for the fields you actually filter on; keep this GIN for ad-hoc filters.
create index items_meta_gin on items using gin (meta jsonb_path_ops) where not deleted;

-- Example hot-field index: bills by date. Add similar ones only when a screen needs them.
create index items_bill_date_idx on items (user_id, (meta ->> 'date') desc) where collection = 'documents' and meta ->> 'kind' = 'bill' and not deleted;

-- Photos and oversized bodies, stored in object storage (DigitalOcean Spaces) under
-- <user_id>/b/<sha256>. Content-addressed: the same photo is stored once per user.
create table blobs (
  user_id      uuid not null references users (id) on delete cascade,
  sha256       text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  size_bytes   integer not null check (size_bytes > 0),
  content_type text not null check (content_type in ('image/png', 'image/jpeg', 'image/webp', 'application/json')),
  created_at   timestamptz not null default now(),
  confirmed_at timestamptz,                                            -- set once the upload is verified in storage
  primary key (user_id, sha256)
);

-- Which items use which blob, so unused blobs can be deleted and usage is exact.
create table item_blobs (
  user_id    uuid not null,
  collection collection_kind not null,
  item_id    text not null,
  sha256     text not null,
  primary key (user_id, collection, item_id, sha256),
  foreign key (user_id, sha256) references blobs (user_id, sha256) on delete cascade,
  foreign key (user_id, collection, item_id) references items (user_id, collection, id) on delete cascade
);
create index item_blobs_sha_idx on item_blobs (user_id, sha256);

-- ---------------------------------------------------------------------------------------------
-- Plans, subscriptions, payments
-- ---------------------------------------------------------------------------------------------

create table plans (
  id                text primary key,
  name              text not null,
  price_inr_monthly integer,                                           -- null = not for sale yet (set real prices later)
  limits            jsonb not null                                     -- {"storage_bytes":..,"items":..,"designs":..,"devices":..,"sync":true}
);

insert into plans (id, name, price_inr_monthly, limits) values
  ('free',     'Free',     0,    '{"sync": false, "storage_bytes": 0,          "items": 0,     "devices": 1}'),
  ('plus',     'Plus',     null, '{"sync": true,  "storage_bytes": 2147483648, "items": 20000, "devices": 5}'),
  ('business', 'Business', null, '{"sync": true,  "storage_bytes": 10737418240,"items": 100000,"devices": 20}');

create table subscriptions (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references users (id) on delete cascade,
  provider             text not null check (provider in ('razorpay', 'play')),
  provider_ref         text not null,                                  -- Razorpay subscription id / Play purchase token hash
  plan_id              text not null references plans (id),
  status               text not null check (status in ('active', 'past_due', 'canceled', 'expired')),
  current_period_end   timestamptz not null,
  cancel_at_period_end boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (provider, provider_ref)
);
create index subscriptions_user_idx on subscriptions (user_id, status);

-- Every webhook is recorded once. A repeated delivery hits the primary key and is ignored.
create table payment_events (
  provider     text not null,
  event_id     text not null,
  type         text not null,
  payload      jsonb not null,
  received_at  timestamptz not null default now(),
  processed_at timestamptz,
  primary key (provider, event_id)
);

-- Security trail (sign-ins, password changes, account deletion, plan changes). No tokens or codes.
create table audit_log (
  id         bigint generated always as identity primary key,
  user_id    uuid references users (id) on delete set null,
  action     text not null,
  ip         inet,
  user_agent text,
  created_at timestamptz not null default now()
);
create index audit_user_idx on audit_log (user_id, created_at desc);

-- ---------------------------------------------------------------------------------------------
-- Push: the whole batch in one round trip, atomic, last-writer-wins per backend/API.md
-- ---------------------------------------------------------------------------------------------
--
-- p_items is a JSON array of
--   { collection, id, base_rev, client_updated_at, deleted, meta, data, data_blob, size_bytes, blobs[] }
-- Returns one row per input item, in order: status 'ok' | 'conflict' | 'quota'.
-- The caller (API) has already validated shapes and sizes. This function owns concurrency + rules.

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
    v_base := coalesce((it ->> 'base_rev')::int, 0);
    v_del  := coalesce((it ->> 'deleted')::boolean, false);
    v_size := coalesce((it ->> 'size_bytes')::int, 0);

    select * into cur from items i where i.user_id = p_user and i.collection = v_coll and i.id = v_id for update;

    if found and cur.client_updated_at = v_cts and cur.device_id = p_device then
      -- A retry of a write we already applied: succeed without changing anything.
      return query select v_n, v_coll, v_id, 'ok'::text, cur.rev, cur.seq;
      continue;
    end if;

    if found and not (v_base = cur.rev or v_cts > cur.client_updated_at) then
      return query select v_n, v_coll, v_id, 'conflict'::text, cur.rev, cur.seq;
      continue;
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

-- Tidy updated_at on users.
create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger users_touch before update on users for each row execute function touch_updated_at();
create trigger subscriptions_touch before update on subscriptions for each row execute function touch_updated_at();
