-- Run once in Supabase → SQL Editor: renames the starting items' places to the FAST Chiniot-Faisalabad campus names
-- used everywhere in the app (CS Building, FSM Building, SFC Building, Labs, Library, Cafeteria, Boys Dhaba,
-- Girls Hostel, Boys Hostel).
update public.posts set place = 'CS Building'  where place = 'CS block';
update public.posts set place = 'Labs'         where place = 'Lab 3';
update public.posts set place = 'Boys Hostel'  where place = 'Main gate';
update public.posts set place = 'Girls Hostel' where place = 'Sports complex';
update public.posts set place = 'FSM Building' where place = 'Auditorium';
update public.posts set place = 'Boys Dhaba'   where title = 'Blue water bottle' and place = 'Cafeteria';
