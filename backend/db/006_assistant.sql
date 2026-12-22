-- Seznik Assistant: the in-app AI chat that uses each user's OWN AI key (Claude, Gemini or ChatGPT).
-- Seznik never has an AI key of its own. Keys are stored encrypted (AES-256-GCM, key from ASSISTANT_KEY_SECRET);
-- the database only ever sees ciphertext, the 12-byte IV, the 16-byte tag and a short preview like "sk-ant-…abcd".
-- Contract: backend/ASSISTANT.md.

-- One connected AI per user. Replacing the key replaces the row.
create table if not exists assistant_keys (
  user_id        uuid primary key references users (id) on delete cascade,
  provider       text not null check (provider in ('anthropic', 'gemini', 'openai')),
  key_ciphertext bytea not null check (octet_length(key_ciphertext) between 1 and 1024),
  key_iv         bytea not null check (octet_length(key_iv) = 12),
  key_tag        bytea not null check (octet_length(key_tag) = 16),
  key_preview    text not null check (char_length(key_preview) <= 40),
  models         text[] not null check (cardinality(models) between 1 and 300),
  model          text not null check (char_length(model) between 1 and 120),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- A chat. Bound to the provider and model it started with: history is stored in that provider's native format.
create table if not exists assistant_threads (
  user_id       uuid not null references users (id) on delete cascade,
  id            uuid not null,
  title         text not null check (char_length(title) between 1 and 60),
  provider      text not null check (provider in ('anthropic', 'gemini', 'openai')),
  model         text not null check (char_length(model) between 1 and 120),
  message_count integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (user_id, id)
);
create unique index if not exists assistant_threads_id_uq on assistant_threads (id);
create index if not exists assistant_threads_recent_idx on assistant_threads (user_id, updated_at desc);

-- One row per user message and per assistant answer.
--   native: the provider-native messages this row adds to the history, in order (a JSON array). For an answer that
--           used tools: assistant message, tool results, assistant message, ... Thinking blocks are kept unchanged.
--   text/tools/cards: what the apps show (GET thread reads only these).
create table if not exists assistant_messages (
  user_id    uuid not null,
  thread_id  uuid not null,
  id         uuid not null,
  seq        bigint generated always as identity,
  role       text not null check (role in ('user', 'assistant')),
  native     jsonb not null check (jsonb_typeof(native) = 'array'),
  text       text not null default '' check (char_length(text) <= 100000),
  tools      jsonb not null default '[]'::jsonb check (jsonb_typeof(tools) = 'array'),
  cards      jsonb not null default '[]'::jsonb check (jsonb_typeof(cards) = 'array'),
  created_at timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, thread_id) references assistant_threads (user_id, id) on delete cascade
);
create index if not exists assistant_messages_thread_idx on assistant_messages (user_id, thread_id, seq);

-- Monthly counters (calendar month in India time, "2026-12"). A user message counts when its stream starts.
create table if not exists assistant_usage (
  user_id       uuid not null references users (id) on delete cascade,
  month         text not null check (month ~ '^\d{4}-\d{2}$'),
  messages      integer not null default 0,
  input_tokens  bigint not null default 0,
  output_tokens bigint not null default 0,
  primary key (user_id, month)
);

-- Owner-only, like every other user table.
do $$
declare t text;
begin
  foreach t in array array['assistant_keys', 'assistant_threads', 'assistant_messages', 'assistant_usage'] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format('drop policy if exists %I on %I', t || '_isolation', t);
    execute format(
      'create policy %I on %I using (user_id = app_user_id() or app_bypass()) with check (user_id = app_user_id() or app_bypass())',
      t || '_isolation', t);
  end loop;
end $$;

grant select, insert, update, delete on assistant_keys, assistant_threads, assistant_messages, assistant_usage to seznik_app;
grant usage, select on all sequences in schema public to seznik_app;

-- 200 assistant messages a month on Plus and Business, none on Free.
update plans set limits = jsonb_set(limits, '{assistant_messages_month}', '200'::jsonb) where id in ('plus', 'business');
update plans set limits = jsonb_set(limits, '{assistant_messages_month}', '0'::jsonb) where id = 'free';
