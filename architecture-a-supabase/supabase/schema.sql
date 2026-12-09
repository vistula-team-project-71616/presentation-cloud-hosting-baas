-- Architecture A: the table and its Row Level Security policies.
-- Run this once in the Supabase dashboard: SQL Editor → New query → Run.
--
-- The browser calls the database API directly, so these policies are the ONLY
-- thing between a user and the rows of other users. There is no backend code
-- of ours that could check anything.

create table public.tasks (
    id          bigint generated always as identity primary key,
    -- the owner of the row; filled by the database from the user's token
    user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
    title       text not null check (char_length(btrim(title)) between 1 and 100),
    description text check (char_length(description) <= 1000),
    status      text not null default 'TODO' check (status in ('TODO', 'IN_PROGRESS', 'DONE')),
    due_date    date,
    created_at  timestamptz not null default now()
);

create index tasks_user_id_idx on public.tasks (user_id);

-- Without this line every row would be readable and writable by anyone who has
-- the publishable key, and the publishable key is public.
alter table public.tasks enable row level security;

-- With Row Level Security on and no policy, nobody gets anything.
-- Each policy below opens exactly one operation, for signed-in users, on their own rows.

create policy "Users read their own tasks"
    on public.tasks for select
    to authenticated
    using ((select auth.uid()) = user_id);

create policy "Users add tasks for themselves"
    on public.tasks for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

create policy "Users change their own tasks"
    on public.tasks for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

create policy "Users delete their own tasks"
    on public.tasks for delete
    to authenticated
    using ((select auth.uid()) = user_id);
