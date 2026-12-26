-- Extra locks for an existing database. Safe to run more than once: SQL Editor > New query > paste > Run.

-- The admin list is never read or changed through the API; only is_admin() (security definer) and the dashboard see it.
revoke all on table public.admins from anon, authenticated;

-- Writes only ever come from the admin RPCs and admin policies. Make sure no default privilege reopens them.
revoke execute on function public.save_teacher, public.delete_teacher, public.move_teacher, public.save_stream, public.save_settings
  from public, anon;

-- Length limits in the database too, matching the admin forms, so nothing oversized gets in by another route.
alter table public.settings
  drop constraint if exists settings_lengths,
  add constraint settings_lengths check (
    length(about_heading) <= 60 and length(about_body) <= 420 and length(vision) <= 200 and length(mission) <= 200
    and length(director_name) <= 80 and length(director_role) <= 80 and length(director_message) <= 420
    and length(phone) <= 30 and length(whatsapp) <= 30 and length(email) <= 120 and length(address) <= 160
    and (director_photo is null or director_photo ~ '^[0-9a-f-]{36}\.jpg$')
  );
alter table public.teachers
  drop constraint if exists teachers_lengths,
  add constraint teachers_lengths check (
    length(name) <= 80 and length(degree) <= 160 and length(bio) <= 400
    and (photo is null or photo ~ '^[0-9a-f-]{36}\.jpg$')
  );
alter table public.streams drop constraint if exists streams_lengths, add constraint streams_lengths check (length(name) <= 40 and length(line) <= 160);
alter table public.subjects drop constraint if exists subjects_lengths, add constraint subjects_lengths check (length(name) <= 60);
