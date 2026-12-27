-- Run once in the SQL Editor, after data.sql.
-- Shreya's notes. Pratik can't read the table; get_notes() only hands him what is due.

create table public.notes (
  id text primary key,
  text text not null check (char_length(text) between 1 and 2000),
  delivery text not null check (delivery in ('now', 'once', 'daily', 'gymDays', 'workout', 'study', 'streak')),
  "time" time,
  from_day date,
  -- When it last reached his Home screen, in epoch milliseconds.
  delivered_at bigint,
  created_at timestamptz not null default now()
);

alter table public.notes enable row level security;
revoke all on public.notes from anon, authenticated;
grant select, insert, delete on public.notes to authenticated;
grant update (text) on public.notes to authenticated;

create policy "partner manages notes" on public.notes for all to authenticated
  using (public.is_partner())
  with check (public.is_partner());

-- tz is the time zone of the phone asking, so "7:30" means 7:30 where he is.
-- Milestone notes are sent ahead, because his phone is what notices the milestone.
create function public.get_notes(tz text) returns setof public.notes
language sql stable security definer set search_path = '' as $$
  select n.* from public.notes n
  where public.is_partner()
    or (
      exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
      and (
        n.delivery in ('now', 'workout', 'study', 'streak')
        or n.delivered_at is not null
        or (now() at time zone tz) >= coalesce(n.from_day, (n.created_at at time zone tz)::date) + coalesce(n."time", '00:00')
      )
    )
  order by n.created_at desc;
$$;

create function public.mark_delivered(note_id text, at_ms bigint) returns void
language sql security definer set search_path = '' as $$
  update public.notes set delivered_at = at_ms
  where id = note_id
    and exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
    and coalesce(delivered_at, 0) < at_ms;
$$;

revoke execute on function public.get_notes(text), public.mark_delivered(text, bigint) from public, anon;
grant execute on function public.get_notes(text), public.mark_delivered(text, bigint) to authenticated;
