-- Gives one login access to /admin. First create the user in Supabase:
-- Authentication > Users > Add user > Create new user (tick "Auto Confirm User").
-- Then put that email below and run this in the SQL Editor. Repeat for each person.
insert into public.admins (user_id)
select id from auth.users where email = 'dilshankavishka50@gmail.com'
on conflict do nothing
returning 'admin added' as result;
