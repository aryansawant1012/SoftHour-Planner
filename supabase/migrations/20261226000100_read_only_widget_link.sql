create table public.widget_links (
 user_id uuid primary key references auth.users(id) on delete cascade,
 digest bytea unique not null,
 profile_id text not null
);
alter table public.widget_links enable row level security;
revoke all on public.widget_links from public, anon, authenticated;
create function public.widget_pair(profile text, disable boolean default false)
returns text language plpgsql security definer set search_path='' as $$
declare k text := gen_random_uuid()::text || gen_random_uuid()::text;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if disable then delete from public.widget_links where user_id=auth.uid(); return null; end if;
 if not exists(select from public.planner_state s, jsonb_array_elements(s.content->'profiles') p
 where s.user_id=auth.uid() and p->>'id'=profile) then raise exception 'Sync profile first'; end if;
 insert into public.widget_links values(auth.uid(),sha256(convert_to(k,'UTF8')),profile)
 on conflict(user_id) do update set digest=excluded.digest,profile_id=excluded.profile_id;
 return k;
end $$;
revoke all on function public.widget_pair(text,boolean) from public,anon;
grant execute on function public.widget_pair(text,boolean) to authenticated;
create function public.widget_today(link text, local_day date)
returns jsonb language sql stable security definer set search_path='' as $$
 with source as (
 select p->'data'->'h' habits,p->'data'->'days'->to_char(local_day,'YYYY-MM-DD') d,p->'theme' theme
 from public.widget_links w join public.planner_state s using(user_id),
 jsonb_array_elements(s.content->'profiles') p
 where w.digest=sha256(convert_to(link,'UTF8')) and p->>'id'=w.profile_id
 and local_day between current_date-1 and current_date+1 limit 1
 )
 select jsonb_build_object('theme',theme,'tasks',coalesce(d->'tasks','[]'::jsonb),
 'events',coalesce(d->'events','[]'::jsonb),'total',jsonb_array_length(habits),
 'done',(select count(*) from jsonb_array_elements(habits) with ordinality h(item,i)
 where (d->'v'->>((i-1)::int))::numeric >= (item->>'g')::numeric),
 'water',(select jsonb_build_array(coalesce(d->'v'->((i-1)::int),'0'::jsonb),item->'g')
 from jsonb_array_elements(habits) with ordinality h(item,i) where lower(item->>'n') like '%water%' limit 1))
 from source
$$;
revoke all on function public.widget_today(text,date) from public;
grant execute on function public.widget_today(text,date) to anon,authenticated;