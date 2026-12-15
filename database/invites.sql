-- Apply before disabling Confirm email. Preserves jars and notes.
begin;
create table if not exists public.mj_access (
 jar_id uuid references public.mj_jars on delete cascade,
 member_id uuid references auth.users on delete cascade,
 primary key(jar_id,member_id)
);
create table if not exists public.mj_invites (
 jar_id uuid primary key references public.mj_jars on delete cascade,
 digest bytea unique not null,
 expires_at timestamptz not null
);
alter table public.mj_access enable row level security;
alter table public.mj_invites enable row level security;
revoke all on public.mj_access,public.mj_invites,public.mj_members from public,anon,authenticated;
grant select,delete on public.mj_access to authenticated;
drop policy if exists manage_access on public.mj_access;
create policy manage_access on public.mj_access for all to authenticated using
 (exists(select from public.mj_jars j where j.id=jar_id and j.owner_id=auth.uid() and not j.personal));

-- Retire email grants. Owners re-invite friends using codes.
create or replace function public.mj_invited(target uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.mj_access where jar_id=target and member_id=auth.uid())
$$;

create or replace function public.mj_invite(target uuid, cancel_only boolean default false)
returns text language plpgsql security definer set search_path='' as $$
declare token text;
begin
 if not exists(select from public.mj_jars where id=target and owner_id=auth.uid() and not personal)
 then raise exception 'Select a shared jar you own.'; end if;
 if cancel_only then
   delete from public.mj_invites where jar_id=target;
   return null;
 end if;
 token:=replace(gen_random_uuid()::text,'-','');
 insert into public.mj_invites values(target,sha256(convert_to(token,'UTF8')),now()+interval '24 hours')
 on conflict(jar_id) do update set digest=excluded.digest,expires_at=excluded.expires_at;
 return token;
end
$$;
create or replace function public.mj_join(token text) returns uuid
language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if auth.uid() is null then raise exception 'Sign in first.'; end if;
 delete from public.mj_invites i where i.digest=sha256(convert_to(lower(trim(token)),'UTF8'))
 and i.expires_at>now() and exists(select from public.mj_jars j where j.id=i.jar_id and not j.personal and j.owner_id<>auth.uid())
 returning i.jar_id into target;
 if target is null then raise exception 'Invalid, used or expired invitation, or you own this jar.'; end if;
 insert into public.mj_access values(target,auth.uid());
 return target;
exception when unique_violation then raise exception 'You already belong to this jar.';
end
$$;
revoke all on function public.mj_invited(uuid),public.mj_invite(uuid,boolean),public.mj_join(text) from public,anon;
grant execute on function public.mj_invited(uuid),public.mj_invite(uuid,boolean),public.mj_join(text) to authenticated;
commit;
