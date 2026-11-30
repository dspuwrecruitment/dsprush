-- Manual pairing of a test application to a Test candidate (e.g. 'demo-7').
-- Null means "auto-match by email, then name". Test table only.
alter table rctest_applications add column if not exists candidate_key text;
