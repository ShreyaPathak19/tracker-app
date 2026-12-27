-- Run once in the SQL Editor, after history.sql.
-- Time he is away from the app doesn't count, and you can see that he has left.

alter table public.focus_sessions add column seen_at timestamptz not null default now();
alter table public.focus_history add column seen_at timestamptz;

create or replace function public.record_focus() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.focus_history (owner_id, started_at, label, minutes, ends_at, paused_left_ms, seen_at)
  values (new.owner_id, new.started_at, new.label, new.minutes, new.ends_at, new.paused_left_ms, new.seen_at)
  on conflict (owner_id, started_at) do update
    set ends_at = excluded.ends_at, paused_left_ms = excluded.paused_left_ms, seen_at = excluded.seen_at;
  return new;
end;
$$;

-- Milliseconds still to go. If his app has been silent for 15 seconds, the clock stands where he left it.
create function public.focus_left_ms(ends_at timestamptz, seen_at timestamptz, paused_left_ms bigint) returns bigint
language sql stable set search_path = '' as $$
  select coalesce(paused_left_ms, greatest(0, (extract(epoch from
    ends_at - case when seen_at < now() - interval '15 seconds' and seen_at < ends_at - interval '15 seconds'
      then seen_at else now() end) * 1000)::bigint));
$$;

drop function public.get_focus();
create function public.get_focus()
returns table (label text, minutes int, started_at timestamptz, ms_left bigint, paused boolean, away boolean)
language sql stable security definer set search_path = '' as $$
  select f.label, f.minutes, f.started_at,
    public.focus_left_ms(f.ends_at, f.seen_at, f.paused_left_ms),
    f.paused_left_ms is not null,
    f.paused_left_ms is null and f.seen_at < now() - interval '15 seconds' and f.seen_at < f.ends_at - interval '15 seconds'
  from public.focus_sessions f
  where public.has_role('owner') or public.has_role('partner');
$$;

-- His app calls this while it is on screen, with any time it was away. It can only make a timer longer,
-- and never by more than the time the database itself heard nothing.
create function public.focus_seen(away_ms bigint, times int) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.focus_sessions;
begin
  select * into s from public.focus_sessions where owner_id = auth.uid() for update;
  if not found or s.paused_left_ms is not null then return; end if;
  if times > 0 then
    update public.focus_history set times_left = times_left + least(times, 100)
    where owner_id = s.owner_id and started_at = s.started_at;
  end if;
  update public.focus_sessions set
    ends_at = ends_at + greatest(0, least(away_ms, (extract(epoch from now() - s.seen_at) * 1000)::bigint)) * interval '1 millisecond',
    seen_at = now()
  where owner_id = s.owner_id;
end;
$$;

create or replace function public.start_focus(label text, minutes int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('owner') then raise exception 'Only Pratik can start a timer.'; end if;
  insert into public.focus_sessions as f (owner_id, label, minutes, ends_at)
  values (auth.uid(), start_focus.label, start_focus.minutes, now() + make_interval(mins => start_focus.minutes))
  on conflict (owner_id) do update
    set label = excluded.label, minutes = excluded.minutes, started_at = now(), ends_at = excluded.ends_at, paused_left_ms = null, seen_at = now()
    where f.paused_left_ms is not null or f.ends_at <= now();
  if not found then raise exception 'A timer is already running.'; end if;
end;
$$;

create or replace function public.stop_focus() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('partner') then raise exception 'Only Shreya can stop the timer.'; end if;
  update public.focus_sessions
  set paused_left_ms = public.focus_left_ms(ends_at, seen_at, null)
  where paused_left_ms is null and public.focus_left_ms(ends_at, seen_at, null) > 0;
end;
$$;

create or replace function public.resume_focus() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.focus_sessions
  set ends_at = now() + paused_left_ms * interval '1 millisecond', paused_left_ms = null, seen_at = now()
  where owner_id = auth.uid() and paused_left_ms is not null;
end;
$$;

create or replace function public.get_focus_history()
returns table (label text, minutes int, started_at timestamptz, studied_ms bigint, times_left int)
language sql stable security definer set search_path = '' as $$
  select h.label, h.minutes, h.started_at,
    greatest(0, h.minutes * 60000 - public.focus_left_ms(h.ends_at, coalesce(h.seen_at, h.ends_at), h.paused_left_ms)),
    h.times_left
  from public.focus_history h
  where (public.has_role('owner') or public.has_role('partner'))
  order by h.started_at desc;
$$;

revoke execute on function public.focus_left_ms(timestamptz, timestamptz, bigint), public.get_focus(), public.focus_seen(bigint, int) from public, anon;
grant execute on function public.get_focus(), public.focus_seen(bigint, int) to authenticated;
