-- Run once in the SQL Editor, after schema.sql.
-- The app can't touch this table directly: it only calls the functions below, which check who is asking.

create table public.focus_sessions (
  owner_id uuid primary key references public.profiles (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 200),
  minutes int not null check (minutes between 1 and 240),
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  -- Set while stopped: milliseconds still to go.
  paused_left_ms bigint
);

alter table public.focus_sessions enable row level security;
revoke all on public.focus_sessions from anon, authenticated;

create function public.has_role(wanted text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = wanted);
$$;

-- Both of you can look. Time left is worked out here, so a phone with a wrong clock doesn't matter.
create function public.get_focus()
returns table (label text, minutes int, started_at timestamptz, ms_left bigint, paused boolean)
language sql stable security definer set search_path = '' as $$
  select f.label, f.minutes, f.started_at,
    coalesce(f.paused_left_ms, greatest(0, (extract(epoch from f.ends_at - now()) * 1000)::bigint)),
    f.paused_left_ms is not null
  from public.focus_sessions f
  where public.has_role('owner') or public.has_role('partner');
$$;

create function public.start_focus(label text, minutes int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('owner') then raise exception 'Only Pratik can start a timer.'; end if;
  insert into public.focus_sessions as f (owner_id, label, minutes, ends_at)
  values (auth.uid(), start_focus.label, start_focus.minutes, now() + make_interval(mins => start_focus.minutes))
  on conflict (owner_id) do update
    set label = excluded.label, minutes = excluded.minutes, started_at = now(), ends_at = excluded.ends_at, paused_left_ms = null
    -- A running timer can't be swapped for a shorter one.
    where f.paused_left_ms is not null or f.ends_at <= now();
  if not found then raise exception 'A timer is already running.'; end if;
end;
$$;

create function public.stop_focus() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('partner') then raise exception 'Only Shreya can stop the timer.'; end if;
  update public.focus_sessions
  set paused_left_ms = (extract(epoch from ends_at - now()) * 1000)::bigint
  where paused_left_ms is null and ends_at > now();
end;
$$;

create function public.resume_focus() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.focus_sessions
  set ends_at = now() + paused_left_ms * interval '1 millisecond', paused_left_ms = null
  where owner_id = auth.uid() and paused_left_ms is not null;
end;
$$;

-- Clears a timer that is stopped or finished, never a running one.
create function public.end_focus() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.focus_sessions
  where owner_id = auth.uid() and (paused_left_ms is not null or ends_at <= now());
end;
$$;

revoke execute on function
  public.has_role(text), public.get_focus(), public.start_focus(text, int),
  public.stop_focus(), public.resume_focus(), public.end_focus()
from public, anon;
grant execute on function
  public.get_focus(), public.start_focus(text, int),
  public.stop_focus(), public.resume_focus(), public.end_focus()
to authenticated;
