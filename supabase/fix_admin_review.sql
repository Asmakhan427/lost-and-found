-- Run once in Supabase → SQL Editor. Claims are now checked by the campus Lost & Found desk (admins), not by the finder,
-- so a finder can never hand an item to a friend. Flow:
--   claimant sends a claim (status 'sent')  →  desk compares it with the item and the finder's private detail
--   →  'approved' (claimant gets a pickup code)  or  'rejected' (claimant gets the reason)
--   →  claimant collects at the desk with student card + code  →  'collected', post becomes 'returned'.
-- The finder only hands the item in at the desk and is told when it has been returned. No phone numbers are shared.

-- 1. who is desk staff
create table if not exists public.admins (user_id uuid primary key references auth.users on delete cascade);
alter table public.admins enable row level security;
drop policy if exists "see own admin row" on public.admins;
create policy "see own admin row" on public.admins for select to authenticated using (user_id = auth.uid());
grant select on public.admins to authenticated;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid()) $$;

-- 2. the finder's private detail (e.g. "two keys inside, a torn corner") – only the finder and the desk can read it
create table if not exists public.post_secrets (
  post_id bigint primary key references public.posts on delete cascade,
  secret  text not null check (length(trim(secret)) between 3 and 300)
);
alter table public.post_secrets enable row level security;
drop policy if exists "finder adds secret" on public.post_secrets;
create policy "finder adds secret" on public.post_secrets for insert to authenticated
  with check (exists (select 1 from public.posts p where p.id = post_id and p.owner = auth.uid()));
drop policy if exists "finder or desk reads secret" on public.post_secrets;
create policy "finder or desk reads secret" on public.post_secrets for select to authenticated
  using (public.is_admin() or exists (select 1 from public.posts p where p.id = post_id and p.owner = auth.uid()));
grant select, insert on public.post_secrets to authenticated;

-- 3. claims: new states, pickup code, desk note, claimant email for the desk to contact
alter table public.claims drop constraint if exists claims_status_check;
alter table public.claims add constraint claims_status_check check (status in ('sent', 'approved', 'rejected', 'collected'));
alter table public.claims add column if not exists pickup_code text;
alter table public.claims add column if not exists desk_note text;
alter table public.claims add column if not exists claimant_email text;
alter table public.claims add column if not exists reviewed_at timestamptz;
create or replace function public.claim_email() returns trigger language plpgsql security definer set search_path = public as $$
begin
  select email into new.claimant_email from auth.users where id = new.claimant;
  return new;
end $$;
drop trigger if exists claim_email on public.claims;
create trigger claim_email before insert on public.claims for each row execute function public.claim_email();

-- only the claimant and the desk see a claim; only the desk can change it (the finder no longer can)
drop policy if exists "see own or received claims" on public.claims;
drop policy if exists "finder answers claims" on public.claims;
drop policy if exists "claimant or desk sees claim" on public.claims;
create policy "claimant or desk sees claim" on public.claims for select to authenticated using (claimant = auth.uid() or public.is_admin());
drop policy if exists "desk reviews claims" on public.claims;
create policy "desk reviews claims" on public.claims for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- the desk can also close a post (returned)
drop policy if exists "desk updates posts" on public.posts;
create policy "desk updates posts" on public.posts for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- 4. notifications: new claim → every desk admin (and a neutral note to the finder); review → claimant
create or replace function public.on_new_claim() returns trigger language plpgsql security definer set search_path = public as $$
declare p public.posts;
begin
  select * into p from public.posts where id = new.post_id;
  update public.posts set status = 'claimed' where id = new.post_id and status = 'open';
  insert into public.notifications (user_id, text, link)
    select a.user_id, 'New claim to check: ' || p.title, '/desk/claim/' || new.id from public.admins a;
  if p.owner is not null then
    insert into public.notifications (user_id, text, link) values (p.owner, 'Someone claimed your post: ' || p.title || '. The Lost & Found desk will check it.', '/activity');
  end if;
  insert into public.notifications (user_id, text, link) values (new.claimant, 'Your claim was sent to the Lost & Found desk: ' || p.title, '/activity?tab=claims');
  return new;
end $$;

create or replace function public.on_claim_review() returns trigger language plpgsql security definer set search_path = public as $$
declare p public.posts;
begin
  if new.status = old.status then return new; end if;
  select * into p from public.posts where id = new.post_id;
  new.reviewed_at := now();
  if new.status = 'approved' then
    new.pickup_code := coalesce(new.pickup_code, 'LF-' || lpad((floor(random() * 10000))::int::text, 4, '0'));
    insert into public.notifications (user_id, text, link) values (new.claimant,
      'Approved: collect ' || p.title || ' at the Lost & Found desk with your student card. Pickup code ' || new.pickup_code, '/activity?tab=claims');
  elsif new.status = 'rejected' then
    insert into public.notifications (user_id, text, link) values (new.claimant,
      'Your claim for ' || p.title || ' was not approved' || coalesce(': ' || new.desk_note, '.'), '/activity?tab=claims');
    update public.posts set status = 'open' where id = new.post_id and status = 'claimed'
      and not exists (select 1 from public.claims c where c.post_id = new.post_id and c.id <> new.id and c.status in ('sent', 'approved'));
  elsif new.status = 'collected' then
    update public.posts set status = 'returned' where id = new.post_id;
    insert into public.notifications (user_id, text, link) values (new.claimant, 'You collected ' || p.title || '. Glad it is back with you!', '/activity?tab=claims');
    if p.owner is not null then
      insert into public.notifications (user_id, text, link) values (p.owner, p.title || ' was returned to its owner. Thank you for handing it in!', '/activity');
    end if;
  end if;
  return new;
end $$;
drop trigger if exists claim_review on public.claims;
create trigger claim_review before update on public.claims for each row execute function public.on_claim_review();

-- 5. make someone desk staff (change the email, then run this line on its own):
-- insert into public.admins (user_id) select id from auth.users where email = 'desk.staff@cfd.nu.edu.pk';
