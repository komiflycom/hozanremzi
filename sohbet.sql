-- Supabase > SQL Editor'da bir kez çalıştırın. Sohbet dosyaları için GİZLİ depo.
insert into storage.buckets (id, name, public) values ('chats','chats',false) on conflict (id) do update set public=false;
drop policy if exists "sohbet oku" on storage.objects;
drop policy if exists "sohbet ekle" on storage.objects;
drop policy if exists "sohbet sil" on storage.objects;
create policy "sohbet oku" on storage.objects for select to authenticated using (bucket_id='chats' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "sohbet ekle" on storage.objects for insert to authenticated with check (bucket_id='chats' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "sohbet sil" on storage.objects for delete to authenticated using (bucket_id='chats' and (storage.foldername(name))[1]=(select auth.uid())::text);
