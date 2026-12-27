-- 2026-12 third audit pass. Additive (the old API version keeps working while this deploys).
--   * otp_challenges: codes that confirm a signed-in owner (delete account, set a first password).
--   * oauth_tokens.parent_hash / grace_used_at: an AI app that lost a refresh reply can retry once.
--   * refresh_tokens.family_started_at: a sign-in lasts at most a year, however often it is refreshed.
--   * two items indexes no query uses: they only slowed every save down.

alter table otp_challenges drop constraint if exists otp_challenges_purpose_check;
alter table otp_challenges add constraint otp_challenges_purpose_check check (purpose in ('verify', 'login', 'reset', 'confirm'));

alter table oauth_tokens add column if not exists parent_hash bytea;
alter table oauth_tokens add column if not exists grace_used_at timestamptz;
create index if not exists oauth_tokens_parent_idx on oauth_tokens (parent_hash) where parent_hash is not null;

-- Existing sign-ins start their year today.
alter table refresh_tokens add column if not exists family_started_at timestamptz not null default now();

drop index if exists items_meta_gin;
drop index if exists items_bill_date_idx;
