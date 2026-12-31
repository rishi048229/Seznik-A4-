-- Professional (plan id 'plus') on the website: a Razorpay subscription that renews by itself (UPI Autopay, card, eMandate).

-- Razorpay's own plan ids, made by the server the first time each price is sold with a key.
create table if not exists billing_plans (
  key_id   text not null,
  period   text not null check (period in ('month', 'year')),
  amount   integer not null check (amount > 0),                          -- paise, GST included
  plan_ref text not null,
  primary key (key_id, period, amount)
);

create table if not exists billing_subscriptions (
  id            text primary key,                                        -- Razorpay subscription id
  user_id       uuid not null references users (id) on delete cascade,
  period        text not null check (period in ('month', 'year')),
  amount        integer not null check (amount > 0),                     -- paise charged each time, GST included
  gst           integer not null default 0 check (gst >= 0),             -- the part of `amount` that is GST
  status        text not null default 'created' check (status in ('created', 'active', 'past_due', 'ended')),
  cancel_at_end boolean not null default false,
  period_end    timestamptz,                                             -- paid until; the next charge is then
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists billing_subscriptions_user_idx on billing_subscriptions (user_id, created_at desc);

create table if not exists billing_payments (
  id              text primary key,                                      -- Razorpay payment id
  subscription_id text not null references billing_subscriptions (id) on delete cascade,
  user_id         uuid not null references users (id) on delete cascade,
  amount          integer not null,
  gst             integer not null,
  paid_until      timestamptz not null,
  paid_at         timestamptz not null default now()
);
create index if not exists billing_payments_user_idx on billing_payments (user_id, paid_at desc);

-- Read and written by the server's own payment code only (privileged), never through a person's own session.
alter table billing_subscriptions enable row level security;
alter table billing_subscriptions force row level security;
drop policy if exists billing_subscriptions_server on billing_subscriptions;
create policy billing_subscriptions_server on billing_subscriptions using (app_bypass()) with check (app_bypass());
alter table billing_payments enable row level security;
alter table billing_payments force row level security;
drop policy if exists billing_payments_server on billing_payments;
create policy billing_payments_server on billing_payments using (app_bypass()) with check (app_bypass());
