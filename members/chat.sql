-- Spydr Members chat: 5-character join codes, member-only channels, private rooms.
-- Run the entire file in Supabase SQL Editor for project bxsiniqhswmiokqshcgi.
-- Expects public.messages to already contain user_email, content, channel, image_url and created_at.
create extension if not exists pgcrypto;
alter table public.messages add column if not exists sender_id uuid references auth.users(id) on delete set null;
alter table public.messages add column if not exists display_name text;
alter table public.messages add column if not exists room_id uuid;
create table if not exists public.member_chat_rooms(
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(trim(name)) between 1 and 48),
 join_code text,
 created_by uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
alter table public.member_chat_rooms add column if not exists join_code text;
do $$ declare r record; c text; begin
 for r in select id from public.member_chat_rooms where join_code is null loop
  loop c:=upper(substr(md5(gen_random_uuid()::text),1,5)); exit when not exists(select 1 from public.member_chat_rooms where join_code=c); end loop;
  update public.member_chat_rooms set join_code=c where id=r.id;
 end loop;
end $$;
create unique index if not exists member_chat_rooms_join_code_unique on public.member_chat_rooms(join_code);
alter table public.member_chat_rooms alter column join_code set not null;
create table if not exists public.member_chat_room_members(
 room_id uuid not null references public.member_chat_rooms(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 joined_at timestamptz not null default now(),
 primary key(room_id,user_id)
);
create index if not exists member_chat_room_members_user on public.member_chat_room_members(user_id);
alter table public.member_chat_rooms enable row level security;
alter table public.member_chat_room_members enable row level security;
alter table public.messages enable row level security;
drop policy if exists "Members can read rooms they belong to" on public.member_chat_rooms;
create policy "Members can read rooms they belong to" on public.member_chat_rooms for select to authenticated
 using(exists(select 1 from public.member_chat_room_members m where m.room_id=id and m.user_id=auth.uid()));
drop policy if exists "Members can read their room memberships" on public.member_chat_room_members;
create policy "Members can read their room memberships" on public.member_chat_room_members for select to authenticated
 using(user_id=auth.uid());
-- Remove older message policies because permissive policies are OR-combined.
do $$ declare p record; begin
 for p in select policyname from pg_policies where schemaname='public' and tablename='messages'
 loop execute format('drop policy if exists %I on public.messages',p.policyname); end loop;
end $$;
create policy "Members read allowed chat messages" on public.messages for select to authenticated using(
 exists(select 1 from public.member_profiles p where p.user_id=auth.uid())
 and (channel in('global','off-topic','dev-logs') or
  (room_id is not null and channel='room:'||room_id::text and exists(
   select 1 from public.member_chat_room_members m where m.room_id=messages.room_id and m.user_id=auth.uid()
  )))
);
create policy "Members send allowed chat messages" on public.messages for insert to authenticated with check(
 sender_id=auth.uid()
 and exists(select 1 from public.member_profiles p where p.user_id=auth.uid())
 and (channel in('global','off-topic','dev-logs') or
  (room_id is not null and channel='room:'||room_id::text and exists(
   select 1 from public.member_chat_room_members m where m.room_id=messages.room_id and m.user_id=auth.uid()
  )))
);
drop function if exists public.member_create_private_chat(text,uuid);
drop function if exists public.member_create_private_chat(text);
drop function if exists public.member_join_private_chat(text);
create or replace function public.member_create_private_chat(p_name text)
returns table(room_id uuid,join_code text)
language plpgsql security definer set search_path=public as $$
declare actor uuid:=auth.uid(); created_room uuid; generated_code text;
begin
 if actor is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from public.member_profiles where user_id=actor) then raise exception 'Members profile required'; end if;
 if p_name is null or char_length(trim(p_name)) not between 1 and 48 then raise exception 'Chat name must be 1–48 characters'; end if;
 loop
  generated_code:=upper(substr(md5(gen_random_uuid()::text),1,5));
  exit when not exists(select 1 from public.member_chat_rooms where member_chat_rooms.join_code=generated_code);
 end loop;
 insert into public.member_chat_rooms(name,join_code,created_by) values(trim(p_name),generated_code,actor) returning id into created_room;
 insert into public.member_chat_room_members(room_id,user_id) values(created_room,actor);
 return query select created_room,generated_code;
end $$;
create or replace function public.member_join_private_chat(p_code text)
returns uuid language plpgsql security definer set search_path=public as $$
declare actor uuid:=auth.uid(); target_room uuid;
begin
 if actor is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from public.member_profiles where user_id=actor) then raise exception 'Members profile required'; end if;
 if p_code is null or char_length(trim(p_code))<>5 then raise exception 'Join code must be exactly five characters'; end if;
 select id into target_room from public.member_chat_rooms where join_code=upper(trim(p_code));
 if target_room is null then raise exception 'That join code was not found'; end if;
 insert into public.member_chat_room_members(room_id,user_id) values(target_room,actor) on conflict do nothing;
 return target_room;
end $$;
revoke all on function public.member_create_private_chat(text) from public;
revoke all on function public.member_join_private_chat(text) from public;
grant execute on function public.member_create_private_chat(text) to authenticated;
grant execute on function public.member_join_private_chat(text) to authenticated;
