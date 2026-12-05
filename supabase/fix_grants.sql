-- Run once in Supabase → SQL Editor. New Supabase projects don't give logged-in users access to new tables,
-- so the app got "permission denied for table posts". This grants logged-in students (role "authenticated")
-- access to the three tables; Row Level Security in schema.sql still decides which rows each student can see or change.
-- Visitors who are not logged in (role "anon") get nothing.
grant usage on schema public to authenticated;
grant select, insert, update on public.posts         to authenticated;
grant select, insert, update on public.claims        to authenticated;
grant select, update         on public.notifications to authenticated;
grant usage, select on all sequences in schema public to authenticated;
