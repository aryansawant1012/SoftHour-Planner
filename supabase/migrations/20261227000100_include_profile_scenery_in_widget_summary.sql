CREATE OR REPLACE FUNCTION public.widget_today(link text, local_day date)
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
 with source as (
 select s.user_id,w.digest,s.revision,p->'data'->'h' habits,p->'data'->'days'->to_char(local_day,'YYYY-MM-DD') d,p->'theme' theme,
 case p->'data'->>'scenery' when 'lake' then 'lake' when 'garden' then 'garden' else 'reef' end scenery
 from public.widget_links w join public.planner_state s using(user_id),
 jsonb_array_elements(s.content->'profiles') p
 where w.digest=sha256(convert_to(link,'UTF8')) and p->>'id'=w.profile_id
 and local_day between current_date-1 and current_date+1 limit 1
 ), receipt as (
 update public.widget_links w set fetched_at=statement_timestamp(), fetched_revision=s.revision,fetched_day=local_day,fetched_digest=s.digest
 from source s where w.user_id=s.user_id and w.digest=s.digest
 and coalesce(nullif(current_setting('request.headers',true),'')::jsonb->>'user-agent','') ilike 'ScriptableWidgetExtension%'
 and (w.fetched_at is null or w.fetched_at<statement_timestamp())
 )
 select jsonb_build_object('theme',theme,'scenery',scenery,'tasks',coalesce(d->'tasks','[]'::jsonb),
 'events',coalesce(d->'events','[]'::jsonb),'total',jsonb_array_length(habits),
 'done',(select count(*) from jsonb_array_elements(habits) with ordinality h(item,i)
 where (d->'v'->>((i-1)::int))::numeric >= (item->>'g')::numeric),
 'water',(select jsonb_build_array(coalesce(d->'v'->((i-1)::int),'0'::jsonb),item->'g')
 from jsonb_array_elements(habits) with ordinality h(item,i) where lower(item->>'n') like '%water%' limit 1))
 from source
$function$
;
