create table public.jobs (
  id text primary key,
  owner uuid not null default auth.uid() references auth.users(id),
  s date not null,
  e date not null,
  n text not null default '',
  tel text not null default '',
  fee numeric not null check (fee >= 0),
  dep numeric not null check (dep >= 0 and dep <= fee),
  check (e >= s)
);

alter table public.jobs enable row level security;

revoke all on public.jobs from anon;
grant select, insert, delete on public.jobs to authenticated;

create policy "sadece kendi kayitlari" on public.jobs
  for all to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()));
