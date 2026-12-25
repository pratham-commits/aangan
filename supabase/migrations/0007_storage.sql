insert into storage.buckets (id, name, public)
values
  ('audio', 'audio', false),
  ('images', 'images', false),
  ('scans', 'scans', false),
  ('system', 'system', false)
on conflict (id) do nothing;
