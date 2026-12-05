-- Run once in Supabase → SQL Editor: lets campus emails such as f240649@cfd.nu.edu.pk sign up
-- (the first version only accepted addresses ending exactly in @nu.edu.pk).
create or replace function public.check_uni_email() returns trigger language plpgsql security definer as $$
begin
  if new.email is null or lower(new.email) !~ '@([a-z0-9-]+\.)?nu\.edu\.pk$' then
    raise exception 'Use your university email (ending in nu.edu.pk).';
  end if;
  return new;
end $$;
