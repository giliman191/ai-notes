-- AI Notes — schema bază de date
-- Rulează acest script în SQL Editor din dashboard-ul Supabase.

create table notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  prompt text not null,
  response text not null,
  created_at timestamptz default now()
);

alter table notes enable row level security;

create policy "Users can view their own notes"
  on notes for select
  using (auth.uid() = user_id);

create policy "Users can insert their own notes"
  on notes for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own notes"
  on notes for delete
  using (auth.uid() = user_id);

create index notes_user_id_created_at_idx on notes(user_id, created_at desc);
