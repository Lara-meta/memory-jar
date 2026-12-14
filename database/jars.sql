begin;
create table public.mj_jars (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users on delete cascade,
 name text not null check(length(trim(name)) between 1 and 45),
 personal boolean not null default false,
 unique(owner_id,name)
);
create unique index mj_one_private on public.mj_jars(owner_id) where personal;
create table public.mj_members (
 jar_id uuid references public.mj_jars on delete cascade,
 email text check(email=lower(trim(email)) and length(email) between 3 and 254),
 primary key(jar_id,email)
);
create table public.mj_notes (
 id uuid primary key default gen_random_uuid(),
 jar_id uuid not null references public.mj_jars on delete cascade,
 body text not null check(length(trim(body)) between 1 and 500),
 color text not null check(color in ('#FFE599','#D5E8D4','#FADBD8','#D6EAF8','#E8DAEF')),
 shape text not null check(shape in ('star','heart','scroll','slip')),
 created_at timestamptz not null default now(),
 unique(jar_id,created_at,body)
);
alter table public.mj_jars enable row level security;
alter table public.mj_notes enable row level security;
alter table public.mj_members enable row level security;
revoke all on public.mj_jars,public.mj_notes,public.mj_members from public,anon,authenticated;
grant select,insert on public.mj_jars to authenticated;
grant select,insert,delete on public.mj_members,public.mj_notes to authenticated;

-- Read only the caller's verified email. Avoid recursive policies on jars and members.
create function public.mj_invited(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.mj_members m join auth.users u
 on m.email=lower(u.email) where u.id=auth.uid() and u.email_confirmed_at is not null
 and m.jar_id=target)
$$;
revoke all on function public.mj_invited(uuid) from public,anon;
grant execute on function public.mj_invited(uuid) to authenticated;
create policy read_jar on public.mj_jars for select to authenticated using
 (owner_id=auth.uid() or (not personal and public.mj_invited(id)));
create policy create_jar on public.mj_jars for insert to authenticated with check
 (owner_id=auth.uid() and exists(select 1 where coalesce(auth.jwt()->>'email','')<>''));
create policy owner_members on public.mj_members for all to authenticated using
 (exists(select 1 from public.mj_jars j where j.id=jar_id and j.owner_id=auth.uid() and not j.personal));
create policy read_note on public.mj_notes for select to authenticated using
 (exists(select 1 from public.mj_jars j where j.id=jar_id));
create policy add_note on public.mj_notes for insert to authenticated with check
 (exists(select 1 from public.mj_jars j where j.id=jar_id));
create policy owner_clear on public.mj_notes for delete to authenticated using
 (exists(select 1 from public.mj_jars j where j.id=jar_id and j.owner_id=auth.uid()));
commit;
