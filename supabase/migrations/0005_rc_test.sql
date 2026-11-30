-- Recruitment Committee (RC) review flow — TEST tables only.
-- Everything is prefixed rctest_ and has no foreign keys to the real tables
-- (candidates / submitters / comments), so nothing real can be affected.

create extension if not exists pgcrypto;

create table rctest_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- One row per application. Name/email are SVP-only; RC members never fetch them.
-- `code` is the anonymous id RC members see.
create table rctest_applications (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  first_name text not null default '',
  last_name text not null default '',
  email text,
  year_in_school text,
  grad_date text,
  major text,
  involvements text,
  q_communities text,
  q_goal text,
  q_why text,
  created_at timestamptz not null default now()
);

-- Conflict of interest: this RC member must not review this application.
create table rctest_conflicts (
  member_id uuid not null references rctest_members(id) on delete cascade,
  application_id uuid not null references rctest_applications(id) on delete cascade,
  primary key (member_id, application_id)
);

create table rctest_assignments (
  member_id uuid not null references rctest_members(id) on delete cascade,
  application_id uuid not null references rctest_applications(id) on delete cascade,
  primary key (member_id, application_id)
);

-- rating is 1-5 or null (a note saved before scoring). note is optional.
create table rctest_reviews (
  member_id uuid not null references rctest_members(id) on delete cascade,
  application_id uuid not null references rctest_applications(id) on delete cascade,
  rating int check (rating between 1 and 5),
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (member_id, application_id)
);

alter table rctest_members enable row level security;
alter table rctest_applications enable row level security;
alter table rctest_conflicts enable row level security;
alter table rctest_assignments enable row level security;
alter table rctest_reviews enable row level security;

-- Same model as the rest of the app: shared anon key, password gate at the UI.
create policy "anon full access rctest_members" on rctest_members for all to anon using (true) with check (true);
create policy "anon full access rctest_applications" on rctest_applications for all to anon using (true) with check (true);
create policy "anon full access rctest_conflicts" on rctest_conflicts for all to anon using (true) with check (true);
create policy "anon full access rctest_assignments" on rctest_assignments for all to anon using (true) with check (true);
create policy "anon full access rctest_reviews" on rctest_reviews for all to anon using (true) with check (true);
