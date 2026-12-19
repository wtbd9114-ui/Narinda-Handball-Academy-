-- Run once in Supabase -> SQL Editor (after blood-bank-setup.sql)
create or replace function is_admin() returns boolean language sql stable security definer as
$$ select exists (select 1 from admin_users where user_id = auth.uid()) $$;
create or replace function is_member() returns boolean language sql stable security definer as
$$ select exists (select 1 from players where user_id = auth.uid() and is_active)
     or exists (select 1 from coaches where user_id = auth.uid() and is_approved) $$;

create table if not exists member_contacts (user_id uuid primary key references auth.users(id) on delete cascade, email text, phone text, updated_at timestamptz default now());
create table if not exists training_sessions (id bigserial primary key, team text default 'all', day text, time text, venue text, note text, created_at timestamptz default now());
create table if not exists gallery_items (id bigserial primary key, url text not null, kind text default 'image', caption text, created_at timestamptz default now());
create table if not exists join_requests (id bigserial primary key, name text not null check (char_length(name) <= 80), age int, gender text, guardian_phone text check (char_length(guardian_phone) <= 20), message text check (char_length(message) <= 500), created_at timestamptz default now());
create table if not exists chat_messages (id bigserial primary key, user_id uuid not null default auth.uid(), sender_name text, body text not null check (char_length(body) <= 1000), created_at timestamptz default now());

alter table member_contacts enable row level security; alter table training_sessions enable row level security;
alter table gallery_items enable row level security; alter table join_requests enable row level security; alter table chat_messages enable row level security;

create policy "contact own" on member_contacts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "contact admin read" on member_contacts for select using (is_admin());
create policy "training public read" on training_sessions for select using (true);
create policy "training admin" on training_sessions for all using (is_admin()) with check (is_admin());
create policy "gallery public read" on gallery_items for select using (true);
create policy "gallery admin" on gallery_items for all using (is_admin()) with check (is_admin());
create policy "join anyone insert" on join_requests for insert with check (true);
create policy "join admin" on join_requests for select using (is_admin());
create policy "join admin delete" on join_requests for delete using (is_admin());
create policy "chat members read" on chat_messages for select using (is_member() or is_admin());
create policy "chat members write" on chat_messages for insert with check ((is_member() or is_admin()) and user_id = auth.uid());
create policy "chat admin delete" on chat_messages for delete using (is_admin());

alter publication supabase_realtime add table chat_messages;
