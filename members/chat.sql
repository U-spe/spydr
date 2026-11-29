-- Run this migration in the Supabase SQL Editor for bxsiniqhswmiokqshcgi.
-- Requires the existing public.messages table with user_email, content, channel, image_url and created_at.
create extension if not exists pgcrypto;
alter table public.messages add column if not exists sender_id uuid references auth.users(id) on delete set null;
alter table public.messages add column if not exists display_name text;
alter table public.messages add column if not exists room_id uuid;
create table if not exists public.member_chat_rooms(id uuid primary key default gen_random_uuid(),name text not null check(char_length(trim(name)) between 1 and 48),created_by uuid not null references auth.users(id) on delete cascade,created_at timestamptz not null default now());
create table if not exists public.member_chat_room_members(room_id uuid not null references public.member_chat_rooms(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,joined_at timestamptz not null default now(),primary key(room_id,user_id));
create index if not exists member_chat_room_members_user on public.member_chat_room_members(user_id);
alter table public.member_chat_rooms enable row level security;
alter table public.member_chat_room_members enable row level security;
alter table public.messages enable row level security;
drop policy if exists "Members can read rooms they belong to" on public.member_chat_rooms;
create policy "Members can read rooms they belong to" on public.member_chat_rooms for select to authenticated using(exists(select 1 from public.member_chat_room_members m where m.room_id=id and m.user_id=auth.uid()));
drop policy if exists "Members can read their room memberships" on public.member_chat_room_members;
create policy "Members can read their room memberships" on public.member_chat_room_members for select to authenticated using(user_id=auth.uid() or exists(select 1 from public.member_chat_room_members own where own.room_id=member_chat_room_members.room_id and own.user_id=auth.uid()));
do $$ declare p record; begin for p in select policyname from pg_policies where schemaname='public' and tablename='messages' loop execute format('drop policy if exists %I on public.messages',p.policyname); end loop; end $$;
create policy "Members read allowed chat messages" on public.messages for select to authenticated using(exists(select 1 from public.member_profiles p where p.user_id=auth.uid()) and (channel in('global','off-topic','dev-logs') or (room_id is not null and channel='room:'||room_id::text and exists(select 1 from public.member_chat_room_members m where m.room_id=messages.room_id and m.user_id=auth.uid()))));
create policy "Members send allowed chat messages" on public.messages for insert to authenticated with check(sender_id=auth.uid() and exists(select 1 from public.member_profiles p where p.user_id=auth.uid()) and (channel in('global','off-topic') or (room_id is not null and channel='room:'||room_id::text and exists(select 1 from public.member_chat_room_members m where m.room_id=messages.room_id and m.user_id=auth.uid()))));
create or replace function public.member_create_private_chat(p_name text,p_invited_user uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare actor uuid:=auth.uid(); room uuid;
begin
 if actor is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from public.member_profiles where user_id=actor) then raise exception 'Members profile required'; end if;
 if p_invited_user is null or p_invited_user=actor then raise exception 'Choose another member'; end if;
 if not exists(select 1 from public.member_profiles where user_id=p_invited_user) then raise exception 'That account is not a Spydr Member'; end if;
 if p_name is null or char_length(trim(p_name)) not between 1 and 48 then raise exception 'Chat name must be 1–48 characters'; end if;
 insert into public.member_chat_rooms(name,created_by) values(trim(p_name),actor) returning id into room;
 insert into public.member_chat_room_members(room_id,user_id) values(room,actor),(room,p_invited_user);
 return room;
end $$;
revoke all on function public.member_create_private_chat(text,uuid) from public;
grant execute on function public.member_create_private_chat(text,uuid) to authenticated;