-- Run once in Supabase: SQL Editor → New query → paste → Run.
-- First create both accounts under Authentication → Users, then put their emails at the bottom.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- 'owner' studies (Pratik); 'partner' has Your Space (Shreya). One of each.
  role text not null unique check (role in ('owner', 'partner')),
  name text not null
);

alter table public.profiles enable row level security;

-- Signed-in people can read their own row. Nobody can add or change rows from the app.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

create policy "read own profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

insert into public.profiles (id, role, name)
select id, 'owner', 'Pratik' from auth.users where email = 'PRATIK_EMAIL_HERE'
union all
select id, 'partner', 'Shreya' from auth.users where email = 'SHREYA_EMAIL_HERE';
