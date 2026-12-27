-- Run once in the SQL Editor, after focus.sql.
-- A record of every focus timer. It copies each change to the running timer and is never deleted with it.

create table public.focus_history (
  owner_id uuid not null references public.profiles (id) on delete cascade,
  started_at timestamptz not null,
  label text not null,
  minutes int not null,
  ends_at timestamptz not null,
  paused_left_ms bigint,
  times_left int not null default 0,
  primary key (owner_id, started_at)
);

alter table public.focus_history enable row level security;
revoke all on public.focus_history from anon, authenticated;

create function public.record_focus() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.focus_history (owner_id, started_at, label, minutes, ends_at, paused_left_ms)
  values (new.owner_id, new.started_at, new.label, new.minutes, new.ends_at, new.paused_left_ms)
  on conflict (owner_id, started_at) do update
    set ends_at = excluded.ends_at, paused_left_ms = excluded.paused_left_ms;
  return new;
end;
$$;

create trigger record_focus after insert or update on public.focus_sessions
for each row execute function public.record_focus();

-- Include a timer that already exists.
insert into public.focus_history (owner_id, started_at, label, minutes, ends_at, paused_left_ms)
select owner_id, started_at, label, minutes, ends_at, paused_left_ms from public.focus_sessions;

-- Every timer, for both of you. Time studied is the length minus what was still to go.
create function public.get_focus_history()
returns table (label text, minutes int, started_at timestamptz, studied_ms bigint, times_left int)
language sql stable security definer set search_path = '' as $$
  select h.label, h.minutes, h.started_at,
    greatest(0, h.minutes * 60000 - coalesce(h.paused_left_ms, greatest(0, (extract(epoch from h.ends_at - now()) * 1000)::bigint))),
    h.times_left
  from public.focus_history h
  where (public.has_role('owner') or public.has_role('partner'))
  order by h.started_at desc;
$$;

-- Counts a time he left the app while a timer was running.
create function public.note_focus_left() returns void
language sql security definer set search_path = '' as $$
  update public.focus_history h set times_left = h.times_left + 1
  from public.focus_sessions s
  where s.owner_id = auth.uid() and h.owner_id = s.owner_id and h.started_at = s.started_at
    and s.paused_left_ms is null and s.ends_at > now();
$$;

revoke execute on function public.record_focus(), public.get_focus_history(), public.note_focus_left() from public, anon;
grant execute on function public.get_focus_history(), public.note_focus_left() to authenticated;
