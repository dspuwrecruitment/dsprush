-- Interview feedback + Holistic Review — TEST tables only (rctest_ prefix, no
-- foreign keys to real tables). Safe to run after 0005.

-- GPA and "rushed prior" come from the application sheet and are visible to
-- RC reviewers too (only name and email are hidden from them).
alter table rctest_applications
  add column if not exists gpa text,
  add column if not exists rushed_prior text;

-- One row per submitted interview. candidate_key is the Test candidate's id
-- (e.g. 'demo-7'); the Test candidates live in the app, not the database.
create table rctest_interviews (
  id uuid primary key default gen_random_uuid(),
  candidate_key text not null,
  interviewer text not null,
  interview_type text not null check (interview_type in ('personal', 'professional')),
  contribution int not null check (contribution between 1 and 5),
  collaboration int not null check (collaboration between 1 and 5),
  answer_quality int not null check (answer_quality between 1 and 5),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index rctest_interviews_candidate_idx on rctest_interviews(candidate_key);

alter table rctest_interviews enable row level security;
create policy "anon full access rctest_interviews" on rctest_interviews for all to anon using (true) with check (true);
