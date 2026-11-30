-- SVP manual moves on the App Rankings / Holistic Review boards, each with a
-- required note, plus the editable cut-line numbers. TEST tables only.

create table rctest_rank_moves (
  id uuid primary key default gen_random_uuid(),
  board text not null check (board in ('app', 'holistic')),
  -- application id for the 'app' board, candidate id for the 'holistic' board
  subject_key text not null,
  direction text not null check (direction in ('up', 'down')),
  note text not null,
  created_at timestamptz not null default now()
);

create index rctest_rank_moves_board_idx on rctest_rank_moves(board, created_at);

create table rctest_settings (
  key text primary key,
  value text not null
);

alter table rctest_rank_moves enable row level security;
alter table rctest_settings enable row level security;
create policy "anon full access rctest_rank_moves" on rctest_rank_moves for all to anon using (true) with check (true);
create policy "anon full access rctest_settings" on rctest_settings for all to anon using (true) with check (true);
