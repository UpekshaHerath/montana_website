-- Montana LearnHub database. Run once in Supabase: SQL Editor > New query > paste > Run.
-- Everyone can read. Only people listed in public.admins can write.

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.settings (
  id boolean primary key default true check (id),
  about_heading text not null,
  about_body text not null,
  vision text not null default '',
  mission text not null default '',
  director_name text not null default '',
  director_role text not null default '',
  director_message text not null default '',
  director_photo text,
  phone text not null default '',
  whatsapp text not null default '',
  email text not null default '',
  address text not null default ''
);

create table public.streams (
  slug text primary key,
  name text not null check (name <> ''),
  line text not null default '',
  position int not null
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name <> '')
);
create unique index subjects_name_key on public.subjects (lower(name));

create table public.stream_subjects (
  stream_slug text references public.streams (slug) on delete cascade,
  subject_id uuid references public.subjects (id) on delete cascade,
  position int not null,
  primary key (stream_slug, subject_id)
);

create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name <> ''),
  degree text not null default '',
  bio text not null default '',
  photo text,
  position int not null
);

create table public.teacher_subjects (
  teacher_id uuid references public.teachers (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete cascade,
  primary key (teacher_id, subject_id)
);
create index teacher_subjects_subject on public.teacher_subjects (subject_id);

-- ---------- access rules ----------

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

alter table public.admins enable row level security; -- no policies: only is_admin() and the dashboard can see it

do $$
declare t text;
begin
  foreach t in array array['settings', 'streams', 'subjects', 'stream_subjects', 'teachers', 'teacher_subjects'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "read" on public.%I for select using (true)', t);
    execute format('create policy "admin insert" on public.%I for insert to authenticated with check (public.is_admin())', t);
    execute format('create policy "admin update" on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using (public.is_admin())', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- ---------- reading: the whole site in one call ----------

create function public.get_site() returns json
language sql stable set search_path = ''
as $$
  select json_build_object(
    'settings', (select to_json(s) from public.settings s),
    'streams', (
      select coalesce(json_agg(json_build_object(
        'slug', st.slug, 'name', st.name, 'line', st.line,
        'subjects', (
          select coalesce(json_agg(json_build_object('id', su.id, 'name', su.name) order by ss.position), '[]')
          from public.stream_subjects ss join public.subjects su on su.id = ss.subject_id
          where ss.stream_slug = st.slug
        )
      ) order by st.position), '[]') from public.streams st
    ),
    'teachers', (
      select coalesce(json_agg(json_build_object(
        'id', t.id, 'name', t.name, 'degree', t.degree, 'bio', t.bio, 'photo', t.photo,
        'subjects', (select coalesce(json_agg(ts.subject_id), '[]') from public.teacher_subjects ts where ts.teacher_id = t.id)
      ) order by t.position), '[]') from public.teachers t
    )
  )
$$;

-- ---------- writing: each call is one transaction, checked by the rules above ----------

create function public.require_admin() returns void
language plpgsql stable set search_path = ''
as $$ begin
  if not public.is_admin() then raise exception 'not an admin' using errcode = '42501'; end if;
end $$;

create function public.save_teacher(p_id uuid, p_name text, p_degree text, p_bio text, p_photo text, p_subjects uuid[])
returns uuid language plpgsql set search_path = ''
as $$
declare v_id uuid := p_id;
begin
  perform public.require_admin();
  if v_id is null then
    insert into public.teachers (name, degree, bio, photo, position)
    values (p_name, p_degree, p_bio, p_photo, (select coalesce(max(position), 0) + 1 from public.teachers))
    returning id into v_id;
  else
    update public.teachers set name = p_name, degree = p_degree, bio = p_bio, photo = p_photo where id = v_id;
    if not found then raise exception 'teacher not found'; end if;
  end if;
  delete from public.teacher_subjects where teacher_id = v_id;
  insert into public.teacher_subjects (teacher_id, subject_id) select distinct v_id, unnest(p_subjects);
  return v_id;
end $$;

create function public.delete_teacher(p_id uuid) returns void
language plpgsql set search_path = ''
as $$ begin
  perform public.require_admin();
  delete from public.teachers where id = p_id;
end $$;

create function public.move_teacher(p_id uuid, p_up boolean) returns void
language plpgsql set search_path = ''
as $$
declare a public.teachers; b public.teachers;
begin
  perform public.require_admin();
  lock table public.teachers in share row exclusive mode;
  select * into a from public.teachers where id = p_id;
  if p_up then select * into b from public.teachers where position < a.position order by position desc limit 1;
  else select * into b from public.teachers where position > a.position order by position limit 1;
  end if;
  if b.id is null then return; end if;
  update public.teachers set position = b.position where id = a.id;
  update public.teachers set position = a.position where id = b.id;
end $$;

-- p_subjects: [{"id": "...", "name": "Physics"}] in display order. With an id the subject is renamed;
-- without one an existing subject of that name is reused (so Physics can sit in two streams) or created.
create function public.save_stream(p_slug text, p_name text, p_line text, p_subjects jsonb) returns void
language plpgsql set search_path = ''
as $$
declare r record; v_id uuid;
begin
  perform public.require_admin();
  update public.streams set name = p_name, line = p_line where slug = p_slug;
  if not found then raise exception 'stream not found'; end if;
  delete from public.stream_subjects where stream_slug = p_slug;
  for r in select x.value ->> 'id' as id, x.value ->> 'name' as name, x.ordinality as n
           from jsonb_array_elements(p_subjects) with ordinality x loop
    if r.id is not null then
      v_id := r.id::uuid;
      update public.subjects set name = r.name where id = v_id and name <> r.name;
    else
      select id into v_id from public.subjects where lower(name) = lower(r.name);
      if v_id is null then insert into public.subjects (name) values (r.name) returning id into v_id; end if;
    end if;
    insert into public.stream_subjects values (p_slug, v_id, r.n);
  end loop;
end $$;

create function public.save_settings(p jsonb) returns void
language plpgsql set search_path = ''
as $$ begin
  perform public.require_admin();
  update public.settings set
    about_heading = p ->> 'about_heading', about_body = p ->> 'about_body', vision = p ->> 'vision', mission = p ->> 'mission',
    director_name = p ->> 'director_name', director_role = p ->> 'director_role', director_message = p ->> 'director_message',
    director_photo = p ->> 'director_photo',
    phone = p ->> 'phone', whatsapp = p ->> 'whatsapp', email = p ->> 'email', address = p ->> 'address'
  where id;
end $$;

revoke execute on function public.save_teacher, public.delete_teacher, public.move_teacher, public.save_stream, public.save_settings from public, anon;
grant execute on function public.save_teacher, public.delete_teacher, public.move_teacher, public.save_stream, public.save_settings to authenticated;
grant execute on function public.get_site, public.is_admin, public.require_admin to anon, authenticated;

-- ---------- photos of teachers and the director ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('teachers', 'teachers', true, 1048576, array['image/jpeg']);
create policy "admin reads teacher photos" on storage.objects for select to authenticated using (bucket_id = 'teachers' and public.is_admin());
create policy "admin adds teacher photos" on storage.objects for insert to authenticated with check (bucket_id = 'teachers' and public.is_admin());
create policy "admin removes teacher photos" on storage.objects for delete to authenticated using (bucket_id = 'teachers' and public.is_admin());

-- ---------- starting content (edit it later in /admin) ----------

insert into public.settings (about_heading, about_body, vision, mission, director_role, director_message, phone, address) values (
  'About Montana LearnHub',
  'We teach one thing: the Advanced Level. Every classroom, timetable and lesson here is planned around the exam you are preparing for.',
  'Every student walks into the exam hall knowing what to do.',
  'Clear teaching, steady practice and honest feedback, from the first unit to the last paper.',
  'Director, Montana LearnHub',
  'The door is open to students and parents. Come in, talk through your subjects and your target, and leave with a plan.',
  '033 222 4325', 'Gampaha (3XVR+HP)'
);
insert into public.streams (slug, name, line, position) values
  ('physical-science', 'Physical Science', 'Work from first principles until the hard structured questions feel familiar.', 1),
  ('biological-science', 'Biological Science', 'Build the diagrams, the vocabulary and the recall that a long Biology paper asks for.', 2),
  ('commerce', 'Commerce', 'Balance the accounts, read the market and explain both clearly in an essay.', 3),
  ('technology', 'Technology', 'See how things are made, then learn the science and the systems underneath.', 4),
  ('arts', 'Arts', 'Read widely, argue well and write answers an examiner wants to finish.', 5);
with x (slug, name, n) as (values
  ('physical-science', 'Combined Mathematics', 1), ('physical-science', 'Physics', 2), ('physical-science', 'Chemistry', 3),
  ('biological-science', 'Biology', 1), ('biological-science', 'Physics', 2), ('biological-science', 'Chemistry', 3),
  ('commerce', 'Accounting', 1), ('commerce', 'Business Studies', 2), ('commerce', 'Economics', 3),
  ('technology', 'Engineering Technology', 1), ('technology', 'Science for Technology', 2), ('technology', 'ICT', 3),
  ('arts', 'Languages', 1), ('arts', 'Geography', 2), ('arts', 'Political Science', 3), ('arts', 'Logic', 4)
), added as (
  insert into public.subjects (name) select distinct name from x returning id, name
)
insert into public.stream_subjects select x.slug, added.id, x.n from x join added using (name);
