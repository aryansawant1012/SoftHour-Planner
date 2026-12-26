-- New dedicated project only. See docs/DEPLOYMENT.md before running.
begin;
create schema if not exists planner_private;
revoke all on schema planner_private from public,anon,authenticated;
create table planner_private.owner_email(email text primary key);
-- Populate the allowlist privately in the SQL editor after provisioning.
create function planner_private.is_owner() returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from auth.users u join planner_private.owner_email e on lower(u.email)=e.email where u.id=auth.uid() and u.email_confirmed_at is not null and u.deleted_at is null)
$$;
revoke all on function planner_private.is_owner() from public,anon;
grant usage on schema planner_private to authenticated;
grant execute on function planner_private.is_owner() to authenticated;
create table public.planner_state(user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade, revision bigint not null default 1, content jsonb not null check(jsonb_typeof(content)='object' and content->>'format'='SoftHour-1'),updated_at timestamptz not null default now());
alter table public.planner_state enable row level security;
revoke all on public.planner_state from public,anon,authenticated;
grant select,insert,update on public.planner_state to authenticated;
create policy own_planner on public.planner_state for all to authenticated using ((select auth.uid())=user_id and (select planner_private.is_owner())) with check((select auth.uid())=user_id and (select planner_private.is_owner()));
create table planner_private.versions(user_id uuid, revision bigint,content jsonb, saved_at timestamptz,primary key(user_id,revision));
create function planner_private.archive() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.revision<>old.revision+1 or new.user_id<>old.user_id then raise exception 'Stale version'; end if;
 insert into planner_private.versions values(old.user_id,old.revision,old.content,old.updated_at);
 delete from planner_private.versions where user_id=old.user_id and revision<=old.revision-30;
 new.updated_at=now(); return new;
end $$;
revoke all on function planner_private.archive() from public,anon,authenticated;
create trigger keep_versions before update on public.planner_state for each row execute function planner_private.archive();
create function planner_private.allow_signup() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from planner_private.owner_email where email=lower(new.email)) then raise exception 'Invite only'; end if;return new;
end $$;
revoke all on function planner_private.allow_signup() from public,anon,authenticated;
create trigger planner_signup before insert on auth.users for each row execute function planner_private.allow_signup();
alter publication supabase_realtime add table public.planner_state;
commit;
