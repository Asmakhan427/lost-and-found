-- Lost & Found – optional demo refresh for the real database (run in Supabase → SQL Editor before recording the demo).
-- 1. Moves the campus-desk seed items (owner is null) to the last few days, so Home shows "Found today" and Search has fresh dates.
-- 2. Adds three lost reports (posted by the desk), so the "Lost items" tab in Search is not empty.
-- Students' own posts are never touched. Safe to run again.

update public.posts set date = current_date - (case title
    when 'Black wallet' then 0 when 'Charger (USB-C)' then 0 when 'Blue water bottle' then 0 when 'Umbrella' then 1
    when 'Grey hoodie' then 1 when 'ID card holder' then 2 when 'Car keys' then 3 else 2 end)
where owner is null and kind = 'found';

-- the "new post" trigger writes a notification to the owner; these desk rows have no owner, so pause it while inserting
alter table public.posts disable trigger new_post;
insert into public.posts (kind, title, category, place, date, time, description, status, owner)
select * from (values
  ('lost', 'Blue RFID card holder',         'Student RFID card', 'CS Building', current_date - 1, '10:15 AM', 'Blue holder with a FAST lanyard and a metro card.', 'open', null::uuid),
  ('lost', 'Silver keychain with two keys', 'Keys',              'Cafeteria',   current_date,     '1:30 PM',  'Small Eiffel-tower charm on the ring.',             'open', null),
  ('lost', 'Black earbuds case',            'Charger or cable',  'Library',     current_date - 2, '4:00 PM',  null,                                                'open', null)
) v where not exists (select 1 from public.posts where kind = 'lost' and owner is null);
alter table public.posts enable trigger new_post;
