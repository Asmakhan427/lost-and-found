-- Run once in Supabase → SQL Editor. Fixes "Couldn't send your claim".
-- Cause: the rule "a found post needs a photo" was a CHECK constraint. Postgres also checks it when an existing row
-- is UPDATED, so marking a seed item (no photo) as "claimed" failed, and the claim failed with it.
-- Fix: check the photo only when a new found post is created.
alter table public.posts drop constraint if exists found_needs_photo;

create or replace function public.require_found_photo() returns trigger language plpgsql as $$
begin
  if new.kind = 'found' and (new.photo is null or length(new.photo) < 100) then
    raise exception 'Add a photo so the owner can recognise the item.';
  end if;
  return new;
end $$;
drop trigger if exists found_photo on public.posts;
create trigger found_photo before insert on public.posts for each row execute function public.require_found_photo();
