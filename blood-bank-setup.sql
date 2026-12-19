-- Run once in Supabase → SQL Editor

create table if not exists donor_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  date_of_birth date not null,
  blood_group text not null check (blood_group in ('A+','A-','B+','B-','O+','O-','AB+','AB-','Unknown')),
  will_donate boolean not null default false,
  phone text,
  location text,
  consent_public boolean not null default false,
  is_blocked boolean not null default false,   -- admin can set true to hide/ban a listing
  updated_at timestamptz not null default now()
);

alter table donor_profiles enable row level security;

create policy "donor own read"   on donor_profiles for select using (auth.uid() = user_id);
create policy "donor own insert" on donor_profiles for insert with check (auth.uid() = user_id and is_blocked = false);
create policy "donor own update" on donor_profiles for update
  using (auth.uid() = user_id and is_blocked = false)
  with check (auth.uid() = user_id and is_blocked = false);
create policy "admin all" on donor_profiles for all
  using (exists (select 1 from admin_users a where a.user_id = auth.uid()))
  with check (exists (select 1 from admin_users a where a.user_id = auth.uid()));

-- Public view: ONLY safe columns (never date of birth), only consenting adult donors
create or replace view public_blood_donors as
select full_name as name, blood_group, phone, location
from donor_profiles
where will_donate and consent_public and not is_blocked
  and phone is not null and location is not null
  and blood_group <> 'Unknown'
  and date_of_birth <= (current_date - interval '18 years');

grant select on public_blood_donors to anon, authenticated;
