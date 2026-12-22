-- Privater Speicher für Sicherungen der Spielstände. Jeder Nutzer sieht und ändert nur seinen eigenen Ordner (Ordnername = Nutzer-ID).
insert into storage.buckets (id, name, public, file_size_limit)
values ('saves', 'saves', false, 52428800)
on conflict (id) do nothing;

create policy "saves_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'saves' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "saves_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'saves' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "saves_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'saves' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "saves_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'saves' and (storage.foldername(name))[1] = auth.uid()::text);
