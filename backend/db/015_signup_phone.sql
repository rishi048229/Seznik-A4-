-- Create account asks for an email and a mobile number. The number waits here until its SMS code is right; only then
-- it becomes `phone`. While it waits, the account cannot be opened. Existing accounts have nothing here.
alter table users add column if not exists pending_phone text check (pending_phone ~ '^\+91[6-9][0-9]{9}$');
