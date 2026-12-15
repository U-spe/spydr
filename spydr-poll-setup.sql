-- Spydr continuation poll
-- Run this once in the Supabase SQL Editor for project bxsiniqhswmiokqshcgi.

create table if not exists public.spydr_continuation_votes (
  id bigint generated always as identity primary key,
  voter_id text not null unique,
  choice text not null check (choice in ('yes', 'no')),
  created_at timestamptz not null default now()
);

alter table public.spydr_continuation_votes enable row level security;

drop policy if exists "Anyone can read continuation poll totals" on public.spydr_continuation_votes;
create policy "Anyone can read continuation poll totals"
  on public.spydr_continuation_votes
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Anyone can submit a continuation poll vote" on public.spydr_continuation_votes;
create policy "Anyone can submit a continuation poll vote"
  on public.spydr_continuation_votes
  for insert
  to anon, authenticated
  with check (choice in ('yes', 'no') and length(voter_id) between 8 and 100);

grant select, insert on public.spydr_continuation_votes to anon, authenticated;
grant usage, select on sequence public.spydr_continuation_votes_id_seq to anon, authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'spydr_continuation_votes'
  ) then
    alter publication supabase_realtime add table public.spydr_continuation_votes;
  end if;
end
$$;
