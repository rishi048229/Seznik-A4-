-- Plus gives 200 MB of cloud storage (synced documents, designs, settings and photos together).
-- Each user's quota is copied from their plan when the plan changes, so existing Plus users are updated too.
update plans
   set limits = jsonb_set(limits, '{storage_bytes}', '209715200'::jsonb)
 where id = 'plus';

update users
   set storage_quota_bytes = 209715200
 where plan = 'plus';
