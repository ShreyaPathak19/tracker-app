-- Run once in the SQL Editor. Lets the history go back further than 60 days.

create or replace function public.get_focus_history()
returns table (label text, minutes int, started_at timestamptz, studied_ms bigint, times_left int)
language sql stable security definer set search_path = '' as $$
  select h.label, h.minutes, h.started_at,
    greatest(0, h.minutes * 60000 - coalesce(h.paused_left_ms, greatest(0, (extract(epoch from h.ends_at - now()) * 1000)::bigint))),
    h.times_left
  from public.focus_history h
  where (public.has_role('owner') or public.has_role('partner'))
  order by h.started_at desc;
$$;
