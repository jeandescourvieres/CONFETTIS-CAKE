-- Bucket public pour les fonds de cartes (paysages / thèmes générés une fois par l'IA)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('card-backgrounds', 'card-backgrounds', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "card-backgrounds: lecture publique" on storage.objects;
create policy "card-backgrounds: lecture publique"
  on storage.objects for select
  using (bucket_id = 'card-backgrounds');
