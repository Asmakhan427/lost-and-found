-- Lost & Found – "Ask for detail" (S-13 Desk → claimant). Run once in Supabase → SQL Editor, after fix_admin_review.sql.
-- 1. When the desk writes a question in desk_note on a claim that is still 'sent', the claimant gets a notification.
-- 2. The claimant may add to the detail of their OWN claim while it is still 'sent' (they cannot change its status or the note).
--    When they do, every desk admin is told.

create or replace function public.on_claim_question() returns trigger language plpgsql security definer set search_path = public as $$
declare p record; a record;
begin
  select * into p from public.posts where id = new.post_id;
  -- desk asked a question
  if new.status = 'sent' and new.desk_note is distinct from old.desk_note and new.desk_note is not null and public.is_admin() then
    insert into public.notifications (user_id, text, link)
    values (new.claimant, 'The desk needs more detail for ' || p.title || ': ' || replace(new.desk_note, 'More detail needed: ', ''), '/activity?tab=claims');
  end if;
  -- claimant answered
  if not public.is_admin() and new.claimant = auth.uid() then
    new.status := old.status;                 -- a claimant can never approve their own claim
    new.pickup_code := old.pickup_code;
    if new.detail is distinct from old.detail then
      new.desk_note := null;
      for a in select user_id from public.admins loop
        insert into public.notifications (user_id, text, link) values (a.user_id, 'A student added detail to their claim: ' || p.title, '/desk/claim/' || new.id);
      end loop;
    else
      new.desk_note := old.desk_note;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists claim_question on public.claims;
create trigger claim_question before update on public.claims for each row execute function public.on_claim_question();

drop policy if exists "claimant adds detail" on public.claims;
create policy "claimant adds detail" on public.claims for update to authenticated
  using (claimant = auth.uid() and status = 'sent')
  with check (claimant = auth.uid() and status = 'sent' and length(trim(detail)) between 10 and 400);
