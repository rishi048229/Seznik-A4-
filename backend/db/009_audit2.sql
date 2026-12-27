-- 2026-12 second audit.
-- GIF photos: the apps send them as image/gif, and the refused upload used to stop all of a device's sending.
-- Safe on live data: it only widens the list, so every existing row passes.
alter table blobs drop constraint if exists blobs_content_type_check;
alter table blobs add constraint blobs_content_type_check
  check (content_type in ('image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/json', 'application/pdf'));
