-- Run once in Supabase -> SQL Editor (after extras-setup.sql)

-- Remove the open public chat if you ran the earlier version
drop table if exists public_chat;

-- Meeting room name: only approved players/coaches (and admin) can read it
create table if not exists meeting_room (id int primary key, room text not null);
alter table meeting_room enable row level security;
drop policy if exists "room members read" on meeting_room;
drop policy if exists "room admin" on meeting_room;
create policy "room members read" on meeting_room for select using (is_member() or is_admin());
create policy "room admin" on meeting_room for all using (is_admin()) with check (is_admin());
insert into meeting_room (id, room) values (1, 'NHA-' || substr(md5(random()::text), 1, 12)) on conflict (id) do nothing;
-- To change the room later: update meeting_room set room = 'MyNewSecretName123' where id = 1;
