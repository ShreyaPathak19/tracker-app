-- Run once in the SQL Editor, after schema.sql.
-- Pratik's saved data, in two parts so the database can keep one of them private.

create table public.app_data (
  owner_id uuid not null references public.profiles (id) on delete cascade,
  -- 'shared': courses, tasks, study and gym days. 'private': weight and goals.
  section text not null check (section in ('shared', 'private')),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner_id, section)
);

-- The database stamps every save, so a phone's clock can't matter.
create function public.stamp_app_data() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;

create trigger stamp_app_data before insert or update on public.app_data
for each row execute function public.stamp_app_data();

alter table public.app_data enable row level security;
revoke all on public.app_data from anon, authenticated;
grant select, insert, update on public.app_data to authenticated;

create function public.is_partner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'partner');
$$;
revoke execute on function public.is_partner() from public, anon;
grant execute on function public.is_partner() to authenticated;

create policy "owner reads own" on public.app_data for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "partner reads shared" on public.app_data for select to authenticated
  using (section = 'shared' and public.is_partner());
create policy "owner adds own" on public.app_data for insert to authenticated
  with check (owner_id = (select auth.uid()) and not public.is_partner());
create policy "owner changes own" on public.app_data for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and not public.is_partner());
