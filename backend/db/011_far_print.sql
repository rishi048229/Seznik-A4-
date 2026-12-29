-- Cloud files: people's own documents next to PDFs and photos. Only widens the list, so every existing row passes.
-- Never text/html or image/svg+xml: those can run scripts when opened from storage.
alter table blobs drop constraint if exists blobs_content_type_check;
alter table blobs add constraint blobs_content_type_check
  check (content_type in ('image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/json', 'application/pdf',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/csv', 'text/plain', 'application/octet-stream'));

-- Far print: the printer each signed-in device has connected right now, so the sender can pick one.
-- "Online" is not stored: it is whether the device has a live socket.
alter table devices add column if not exists printer_name text check (char_length(printer_name) <= 60);
alter table devices add column if not exists printer_state text check (printer_state in ('ready', 'printing'));
alter table devices add column if not exists auto_print boolean not null default false;
