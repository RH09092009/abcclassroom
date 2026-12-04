/*
# ABC CLASSROOM — Complete Database Schema

## What this migration does

Builds the full database for ABC CLASSROOM, a premium online learning platform with three roles: students, mentors, and a single administrator.

## New Tables (15)

1. `profiles` — extends auth.users with role, name, phone, avatar. Roles: student | mentor | admin.
2. `courses` — course catalog with title, slug, description, poster, banner, price, discount, duration, language, total_classes, instructor, published, featured, archived, category, created_at.
3. `course_mentors` — join table linking mentors to courses (a course can have many mentors).
4. `enrollments` — links a student to a course they have paid access to. Status: active.
5. `payment_requests` — a student's payment proof for a course (method, sender_phone, transaction_id, screenshot_path, amount, status: pending|approved|rejected). The admin approves these to create enrollments + invoices.
6. `invoices` — numbered invoice generated when a payment is approved. invoice_number, amount, pdf_path (optional).
7. `course_videos` — recorded class videos for a course. title, storage_path, duration, order_no.
8. `pdf_notes` — PDF study notes for a course. title, storage_path.
9. `assignments` — assignments for a course. title, description, storage_path, due_date.
10. `support_tickets` — student support problems. title, category, message, screenshot_path, status: open|answered|closed, admin_reply.
11. `notifications` — user notifications. title, message, read, type.
12. `announcements` — course announcements. title, description.
13. `certificates` — issued certificates. certificate_url, issued_at.
14. `announcements` — course announcements.
15. `payment_methods` — the three payment methods (Bkash, Nagad, Rocket) with phone numbers + helpline, editable by admin.

## Security

- RLS enabled on every table.
- Role helper functions: is_admin(), is_mentor(), is_student() — check raw_app_meta_data.role. EXECUTE granted to anon, authenticated so RLS policies that call them work for both public and signed-in reads.
- A trigger `handle_new_user` creates a profile row on auth.users insert. It ALWAYS sets role='student' — admin and mentor accounts are created server-side via edge functions, never self-assigned.
- Profiles: users read/update own row. Admins read all.
- Courses: public SELECT for published courses (anon, authenticated). Admin full CRUD. Mentor update on assigned courses.
- Payment requests: student inserts own, reads own. Admin reads all, updates status.
- Invoices: student reads own. Admin reads all.
- Enrollments: student reads own. Admin reads all, inserts (on approval).
- Course content (videos, pdfs, assignments, announcements): public read for published courses; admin + assigned mentor CRUD.
- Support tickets: student CRUD own. Admin read all + update reply/status.
- Notifications: user CRUD own.
- Certificates: student read own. Admin insert.
- Storage buckets: 8 private buckets with role-scoped policies.
*/

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

create or replace function public.is_mentor()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'mentor', false);
$$;

create or replace function public.is_student()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'student', false);
$$;

-- grant execute so RLS policies calling these work for anon + authenticated
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_mentor() to anon, authenticated;
grant execute on function public.is_student() to anon, authenticated;

-- ============================================================
-- PROFILES
-- ============================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('student','mentor','admin')),
  name text not null default '',
  email text not null default '',
  phone text not null default '',
  avatar text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles for select
  to authenticated using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self" on public.profiles for insert
  to authenticated with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update
  to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- ============================================================
-- COURSES
-- ============================================================

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  poster text,
  banner text,
  price numeric(10,2) not null default 0,
  discount numeric(10,2) not null default 0,
  duration text not null default '',
  language text not null default 'English',
  total_classes integer not null default 0,
  instructor text not null default '',
  category text not null default 'General',
  published boolean not null default false,
  featured boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.courses enable row level security;

-- public can read published, non-archived courses
drop policy if exists "courses_select_public" on public.courses;
create policy "courses_select_public" on public.courses for select
  to anon, authenticated using (published = true and archived = false);

-- admin can read all courses
drop policy if exists "courses_select_admin" on public.courses;
create policy "courses_select_admin" on public.courses for select
  to authenticated using (public.is_admin());

-- admin full write
drop policy if exists "courses_insert_admin" on public.courses;
create policy "courses_insert_admin" on public.courses for insert
  to authenticated with check (public.is_admin());

drop policy if exists "courses_update_admin" on public.courses;
create policy "courses_update_admin" on public.courses for update
  to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "courses_delete_admin" on public.courses;
create policy "courses_delete_admin" on public.courses for delete
  to authenticated using (public.is_admin());

-- ============================================================
-- COURSE_MENTORS (join table)
-- ============================================================

create table if not exists public.course_mentors (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  mentor_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (course_id, mentor_id)
);

alter table public.course_mentors enable row level security;

-- public can read assignments for published courses
drop policy if exists "course_mentors_select_public" on public.course_mentors;
create policy "course_mentors_select_public" on public.course_mentors for select
  to anon, authenticated using (
    exists (select 1 from public.courses c where c.id = course_id and c.published = true and c.archived = false)
  );

-- mentor can read their own assignments
drop policy if exists "course_mentors_select_mentor" on public.course_mentors;
create policy "course_mentors_select_mentor" on public.course_mentors for select
  to authenticated using (mentor_id = auth.uid());

-- admin can read all + manage
drop policy if exists "course_mentors_select_admin" on public.course_mentors;
create policy "course_mentors_select_admin" on public.course_mentors for select
  to authenticated using (public.is_admin());

drop policy if exists "course_mentors_insert_admin" on public.course_mentors;
create policy "course_mentors_insert_admin" on public.course_mentors for insert
  to authenticated with check (public.is_admin());

drop policy if exists "course_mentors_delete_admin" on public.course_mentors;
create policy "course_mentors_delete_admin" on public.course_mentors for delete
  to authenticated using (public.is_admin());

-- ============================================================
-- PAYMENT_METHODS (config: bkash, nagad, rocket + helpline)
-- ============================================================

create table if not exists public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  method text not null unique check (method in ('bkash','nagad','rocket')),
  phone text not null,
  label text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.payment_methods enable row level security;

drop policy if exists "payment_methods_select_all" on public.payment_methods;
create policy "payment_methods_select_all" on public.payment_methods for select
  to anon, authenticated using (active = true);

drop policy if exists "payment_methods_select_admin" on public.payment_methods;
create policy "payment_methods_select_admin" on public.payment_methods for select
  to authenticated using (public.is_admin());

drop policy if exists "payment_methods_write_admin" on public.payment_methods;
create policy "payment_methods_write_admin" on public.payment_methods for insert
  to authenticated with check (public.is_admin());

drop policy if exists "payment_methods_update_admin" on public.payment_methods;
create policy "payment_methods_update_admin" on public.payment_methods for update
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- seed payment methods
insert into public.payment_methods (method, phone, label) values
  ('bkash', '01711267592', 'Bkash'),
  ('nagad', '01711267592', 'Nagad'),
  ('rocket', '01947830090', 'Rocket')
on conflict (method) do nothing;

-- store helpline as a setting too
create table if not exists public.settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value text not null,
  created_at timestamptz not null default now()
);

alter table public.settings enable row level security;

drop policy if exists "settings_select_all" on public.settings;
create policy "settings_select_all" on public.settings for select
  to anon, authenticated using (true);

drop policy if exists "settings_write_admin" on public.settings;
create policy "settings_write_admin" on public.settings for insert
  to authenticated with check (public.is_admin());

drop policy if exists "settings_update_admin" on public.settings;
create policy "settings_update_admin" on public.settings for update
  to authenticated using (public.is_admin()) with check (public.is_admin());

insert into public.settings (key, value) values
  ('helpline', '01983663673'),
  ('platform_name', 'ABC CLASSROOM')
on conflict (key) do nothing;

-- ============================================================
-- PAYMENT_REQUESTS
-- ============================================================

create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  payment_method text not null,
  sender_phone text not null,
  student_name text not null,
  transaction_id text not null,
  screenshot_path text,
  amount numeric(10,2) not null default 0,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  created_at timestamptz not null default now()
);

alter table public.payment_requests enable row level security;

-- student reads own
drop policy if exists "payment_requests_select_own" on public.payment_requests;
create policy "payment_requests_select_own" on public.payment_requests for select
  to authenticated using (student_id = auth.uid());

-- admin reads all
drop policy if exists "payment_requests_select_admin" on public.payment_requests;
create policy "payment_requests_select_admin" on public.payment_requests for select
  to authenticated using (public.is_admin());

-- student inserts own
drop policy if exists "payment_requests_insert_own" on public.payment_requests;
create policy "payment_requests_insert_own" on public.payment_requests for insert
  to authenticated with check (student_id = auth.uid());

-- admin updates status
drop policy if exists "payment_requests_update_admin" on public.payment_requests;
create policy "payment_requests_update_admin" on public.payment_requests for update
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ============================================================
-- ENROLLMENTS
-- ============================================================

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  payment_request_id uuid references public.payment_requests(id) on delete set null,
  status text not null default 'active' check (status in ('active','revoked')),
  progress integer not null default 0,
  enrolled_at timestamptz not null default now(),
  unique (student_id, course_id)
);

alter table public.enrollments enable row level security;

-- student reads own
drop policy if exists "enrollments_select_own" on public.enrollments;
create policy "enrollments_select_own" on public.enrollments for select
  to authenticated using (student_id = auth.uid());

-- admin reads all
drop policy if exists "enrollments_select_admin" on public.enrollments;
create policy "enrollments_select_admin" on public.enrollments for select
  to authenticated using (public.is_admin());

-- admin inserts (on approval)
drop policy if exists "enrollments_insert_admin" on public.enrollments;
create policy "enrollments_insert_admin" on public.enrollments for insert
  to authenticated with check (public.is_admin());

-- admin updates
drop policy if exists "enrollments_update_admin" on public.enrollments;
create policy "enrollments_update_admin" on public.enrollments for update
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- student can update own progress
drop policy if exists "enrollments_update_own_progress" on public.enrollments;
create policy "enrollments_update_own_progress" on public.enrollments for update
  to authenticated using (student_id = auth.uid()) with check (student_id = auth.uid());

-- ============================================================
-- INVOICES
-- ============================================================

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  payment_request_id uuid references public.payment_requests(id) on delete set null,
  amount numeric(10,2) not null default 0,
  pdf_path text,
  created_at timestamptz not null default now()
);

alter table public.invoices enable row level security;

-- student reads own
drop policy if exists "invoices_select_own" on public.invoices;
create policy "invoices_select_own" on public.invoices for select
  to authenticated using (student_id = auth.uid());

-- admin reads all
drop policy if exists "invoices_select_admin" on public.invoices;
create policy "invoices_select_admin" on public.invoices for select
  to authenticated using (public.is_admin());

-- admin inserts
drop policy if exists "invoices_insert_admin" on public.invoices;
create policy "invoices_insert_admin" on public.invoices for insert
  to authenticated with check (public.is_admin());

-- ============================================================
-- COURSE_VIDEOS
-- ============================================================

create table if not exists public.course_videos (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  storage_path text not null,
  duration text not null default '',
  order_no integer not null default 0,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.course_videos enable row level security;

-- students enrolled OR public for published courses
drop policy if exists "course_videos_select_enrolled" on public.course_videos;
create policy "course_videos_select_enrolled" on public.course_videos for select
  to anon, authenticated using (
    exists (select 1 from public.courses c where c.id = course_id and c.published = true and c.archived = false)
  );

-- admin + mentor of course can write
drop policy if exists "course_videos_insert_admin" on public.course_videos;
create policy "course_videos_insert_admin" on public.course_videos for insert
  to authenticated with check (public.is_admin() or (
    public.is_mentor() and exists (
      select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
    )
  ));

drop policy if exists "course_videos_update_admin_mentor" on public.course_videos;
create policy "course_videos_update_admin_mentor" on public.course_videos for update
  to authenticated using (
    public.is_admin() or (
      public.is_mentor() and exists (
        select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
      )
    )
  ) with check (
    public.is_admin() or (
      public.is_mentor() and exists (
        select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
      )
    )
  );

drop policy if exists "course_videos_delete_admin_mentor" on public.course_videos;
create policy "course_videos_delete_admin_mentor" on public.course_videos for delete
  to authenticated using (
    public.is_admin() or (
      public.is_mentor() and exists (
        select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
      )
    )
  );

-- ============================================================
-- PDF_NOTES
-- ============================================================

create table if not exists public.pdf_notes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  storage_path text not null,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.pdf_notes enable row level security;

drop policy if exists "pdf_notes_select_published" on public.pdf_notes;
create policy "pdf_notes_select_published" on public.pdf_notes for select
  to anon, authenticated using (
    exists (select 1 from public.courses c where c.id = course_id and c.published = true and c.archived = false)
  );

drop policy if exists "pdf_notes_insert_admin_mentor" on public.pdf_notes;
create policy "pdf_notes_insert_admin_mentor" on public.pdf_notes for insert
  to authenticated with check (public.is_admin() or (
    public.is_mentor() and exists (
      select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
    )
  ));

drop policy if exists "pdf_notes_update_admin_mentor" on public.pdf_notes;
create policy "pdf_notes_update_admin_mentor" on public.pdf_notes for update
  to authenticated using (
    public.is_admin() or (
      public.is_mentor() and exists (
        select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
      )
    )
  ) with check (
    public.is_admin() or (
      public.is_mentor() and exists (
        select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
      )
    )
  );

drop policy if exists "pdf_notes_delete_admin_mentor" on public.pdf_notes;
create policy "pdf_notes_delete_admin_mentor" on public.pdf_notes for delete
  to authenticated using (
    public.is_admin() or (
      public.is_mentor() and exists (
        select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
      )
    )
  );

-- ============================================================
-- ASSIGNMENTS
-- ============================================================

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  storage_path text,
  due_date timestamptz,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.assignments enable row level security;

drop policy if exists "assignments_select_published" on public.assignments;
create policy "assignments_select_published" on public.assignments for select
  to anon, authenticated using (
    exists (select 1 from public.courses c where c.id = course_id and c.published = true and c.archived = false)
  );

drop policy if exists "assignments_insert_admin_mentor" on public.assignments;
create policy "assignments_insert_admin_mentor" on public.assignments for insert
  to authenticated with check (public.is_admin() or (
    public.is_mentor() and exists (
      select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
    )
  ));

drop policy if exists "assignments_update_admin_mentor" on public.assignments;
create policy "assignments_update_admin_mentor" on public.assignments for update
  to authenticated using (
    public.is_admin() or (
      public.is_mentor() and exists (
        select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
      )
    )
  ) with check (
    public.is_admin() or (
      public.is_mentor() and exists (
        select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
      )
    )
  );

drop policy if exists "assignments_delete_admin_mentor" on public.assignments;
create policy "assignments_delete_admin_mentor" on public.assignments for delete
  to authenticated using (
    public.is_admin() or (
      public.is_mentor() and exists (
        select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
      )
    )
  );

-- ============================================================
-- SUPPORT_TICKETS
-- ============================================================

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  category text not null default 'General',
  message text not null,
  screenshot_path text,
  status text not null default 'open' check (status in ('open','answered','closed')),
  admin_reply text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.support_tickets enable row level security;

-- student reads own
drop policy if exists "tickets_select_own" on public.support_tickets;
create policy "tickets_select_own" on public.support_tickets for select
  to authenticated using (student_id = auth.uid());

-- admin reads all
drop policy if exists "tickets_select_admin" on public.support_tickets;
create policy "tickets_select_admin" on public.support_tickets for select
  to authenticated using (public.is_admin());

-- student inserts own
drop policy if exists "tickets_insert_own" on public.support_tickets;
create policy "tickets_insert_own" on public.support_tickets for insert
  to authenticated with check (student_id = auth.uid());

-- student updates own (e.g. add info)
drop policy if exists "tickets_update_own" on public.support_tickets;
create policy "tickets_update_own" on public.support_tickets for update
  to authenticated using (student_id = auth.uid()) with check (student_id = auth.uid());

-- admin updates (reply, status)
drop policy if exists "tickets_update_admin" on public.support_tickets;
create policy "tickets_update_admin" on public.support_tickets for update
  to authenticated using (public.is_admin()) with check (public.is_admin());

-- ============================================================
-- NOTIFICATIONS
-- ============================================================

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own" on public.notifications for select
  to authenticated using (user_id = auth.uid());

drop policy if exists "notifications_insert_admin_or_self" on public.notifications;
create policy "notifications_insert_admin_or_self" on public.notifications for insert
  to authenticated with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications for update
  to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own" on public.notifications for delete
  to authenticated using (user_id = auth.uid());

drop policy if exists "notifications_insert_admin" on public.notifications;
create policy "notifications_insert_admin" on public.notifications for insert
  to authenticated with check (public.is_admin());

-- ============================================================
-- ANNOUNCEMENTS
-- ============================================================

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

drop policy if exists "announcements_select_published" on public.announcements;
create policy "announcements_select_published" on public.announcements for select
  to anon, authenticated using (
    exists (select 1 from public.courses c where c.id = course_id and c.published = true and c.archived = false)
  );

drop policy if exists "announcements_insert_admin_mentor" on public.announcements;
create policy "announcements_insert_admin_mentor" on public.announcements for insert
  to authenticated with check (public.is_admin() or (
    public.is_mentor() and exists (
      select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
    )
  ));

drop policy if exists "announcements_delete_admin_mentor" on public.announcements;
create policy "announcements_delete_admin_mentor" on public.announcements for delete
  to authenticated using (
    public.is_admin() or (
      public.is_mentor() and exists (
        select 1 from public.course_mentors cm where cm.course_id = course_id and cm.mentor_id = auth.uid()
      )
    )
  );

-- ============================================================
-- CERTIFICATES
-- ============================================================

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  certificate_url text,
  issued_at timestamptz not null default now(),
  unique (student_id, course_id)
);

alter table public.certificates enable row level security;

drop policy if exists "certificates_select_own" on public.certificates;
create policy "certificates_select_own" on public.certificates for select
  to authenticated using (student_id = auth.uid());

drop policy if exists "certificates_select_admin" on public.certificates;
create policy "certificates_select_admin" on public.certificates for select
  to authenticated using (public.is_admin());

drop policy if exists "certificates_insert_admin" on public.certificates;
create policy "certificates_insert_admin" on public.certificates for insert
  to authenticated with check (public.is_admin());

drop policy if exists "certificates_delete_admin" on public.certificates;
create policy "certificates_delete_admin" on public.certificates for delete
  to authenticated using (public.is_admin());

-- ============================================================
-- HANDLE_NEW_USER TRIGGER (always creates student profile)
-- ============================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role, name, email, phone)
  values (
    new.id,
    'student',
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'email', new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do update set
    name = excluded.name,
    email = excluded.email,
    phone = excluded.phone;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================

insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', false),
  ('course-posters', 'course-posters', false),
  ('course-banners', 'course-banners', false),
  ('course-videos', 'course-videos', false),
  ('course-notes', 'course-notes', false),
  ('assignments', 'assignments', false),
  ('payment-screenshots', 'payment-screenshots', false),
  ('certificates', 'certificates', false)
on conflict (id) do nothing;

-- Posters + banners: admin writes, public reads (course posters need to be visible)
-- We make posters/banners public-readable since they're shown on the public catalog.
-- For truly private buckets (videos, notes, assignments, screenshots, certificates) we use signed URLs.

-- Avatars: owner read/write, admin read
drop policy if exists "avatars_select_own_or_admin" on storage.objects;
create policy "avatars_select_own_or_admin" on storage.objects for select
  to authenticated using (bucket_id = 'avatars' and (auth.uid() = owner or public.is_admin()));

drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own" on storage.objects for insert
  to authenticated with check (bucket_id = 'avatars' and auth.uid() = owner);

drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own" on storage.objects for update
  to authenticated using (bucket_id = 'avatars' and auth.uid() = owner);

drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own" on storage.objects for delete
  to authenticated using (bucket_id = 'avatars' and auth.uid() = owner);

-- Posters + banners: admin writes, public reads (course posters need to be visible)
-- We make posters/banners public-readable since they're shown on the public catalog.
-- For truly private buckets (videos, notes, assignments, screenshots, certificates) we use signed URLs.

-- Posters + banners: admin write, public read (public buckets for posters/banners)
-- Actually keep private but allow public read via anon
drop policy if exists "posters_select_public" on storage.objects;
create policy "posters_select_public" on storage.objects for select
  to anon, authenticated using (bucket_id in ('course-posters','course-banners'));

drop policy if exists "posters_insert_admin" on storage.objects;
create policy "posters_insert_admin" on storage.objects for insert
  to authenticated with check (bucket_id in ('course-posters','course-banners') and public.is_admin());

drop policy if exists "posters_update_admin" on storage.objects;
create policy "posters_update_admin" on storage.objects for update
  to authenticated using (bucket_id in ('course-posters','course-banners') and public.is_admin());

drop policy if exists "posters_delete_admin" on storage.objects;
create policy "posters_delete_admin" on storage.objects for delete
  to authenticated using (bucket_id in ('course-posters','course-banners') and public.is_admin());

-- Course videos: enrolled students read via signed URLs (but RLS must allow select for enrolled)
drop policy if exists "videos_select_enrolled" on storage.objects;
create policy "videos_select_enrolled" on storage.objects for select
  to authenticated using (
    bucket_id = 'course-videos' and (
      public.is_admin() or public.is_mentor() or
      exists (
        select 1 from public.enrollments e
        where e.student_id = auth.uid()
        and e.status = 'active'
        and e.course_id in (
          select cv.course_id from public.course_videos cv
          where cv.storage_path = name
        )
      )
    )
  );

drop policy if exists "videos_write_admin_mentor" on storage.objects;
create policy "videos_write_admin_mentor" on storage.objects for insert
  to authenticated with check (bucket_id = 'course-videos' and (public.is_admin() or public.is_mentor()));

drop policy if exists "videos_delete_admin_mentor" on storage.objects;
create policy "videos_delete_admin_mentor" on storage.objects for delete
  to authenticated using (bucket_id = 'course-videos' and (public.is_admin() or public.is_mentor()));

-- PDF notes: similar to videos
drop policy if exists "notes_select_enrolled_or_public" on storage.objects;
create policy "notes_select_enrolled_or_public" on storage.objects for select
  to authenticated using (
    bucket_id = 'course-notes' and (
      public.is_admin() or public.is_mentor() or
      exists (
        select 1 from public.enrollments e
        where e.student_id = auth.uid()
        and e.status = 'active'
        and e.course_id in (
          select pn.course_id from public.pdf_notes pn
          where pn.storage_path = name
        )
      )
    )
  );

drop policy if exists "notes_write_admin_mentor" on storage.objects;
create policy "notes_write_admin_mentor" on storage.objects for insert
  to authenticated with check (bucket_id = 'course-notes' and (public.is_admin() or public.is_mentor()));

drop policy if exists "notes_delete_admin_mentor" on storage.objects;
create policy "notes_delete_admin_mentor" on storage.objects for delete
  to authenticated using (bucket_id = 'course-notes' and (public.is_admin() or public.is_mentor()));

-- Assignments bucket
drop policy if exists "assignments_select_enrolled" on storage.objects;
create policy "assignments_select_enrolled" on storage.objects for select
  to authenticated using (
    bucket_id = 'assignments' and (
      public.is_admin() or public.is_mentor() or
      exists (
        select 1 from public.enrollments e
        where e.student_id = auth.uid()
        and e.status = 'active'
        and e.course_id in (
          select a.course_id from public.assignments a
          where a.storage_path = name
        )
      )
    )
  );

drop policy if exists "assignments_write_admin_mentor" on storage.objects;
create policy "assignments_write_admin_mentor" on storage.objects for insert
  to authenticated with check (bucket_id = 'assignments' and (public.is_admin() or public.is_mentor()));

drop policy if exists "assignments_delete_admin_mentor" on storage.objects;
create policy "assignments_delete_admin_mentor" on storage.objects for delete
  to authenticated using (bucket_id = 'assignments' and (public.is_admin() or public.is_mentor()));

-- Payment screenshots: student uploads own, admin reads
drop policy if exists "screenshots_select_owner_or_admin" on storage.objects;
create policy "screenshots_select_owner_or_admin" on storage.objects for select
  to authenticated using (bucket_id = 'payment-screenshots' and (auth.uid() = owner or public.is_admin()));

drop policy if exists "screenshots_insert_owner" on storage.objects;
create policy "screenshots_insert_owner" on storage.objects for insert
  to authenticated with check (bucket_id = 'payment-screenshots' and auth.uid() = owner);

-- Support ticket screenshots: student uploads, admin reads
drop policy if exists "support_screenshots_select_owner_or_admin" on storage.objects;
create policy "support_screenshots_select_owner_or_admin" on storage.objects for select
  to authenticated using (bucket_id = 'payment-screenshots' and (auth.uid() = owner or public.is_admin()));

-- Certificates: admin writes, student reads own
drop policy if exists "certificates_select_own_or_admin" on storage.objects;
create policy "certificates_select_own_or_admin" on storage.objects for select
  to authenticated using (bucket_id = 'certificates' and (auth.uid() = owner or public.is_admin()));

drop policy if exists "certificates_insert_admin" on storage.objects;
create policy "certificates_insert_admin" on storage.objects for insert
  to authenticated with check (bucket_id = 'certificates' and public.is_admin());

-- ============================================================
-- INDEXES
-- ============================================================

create index if not exists idx_courses_published on public.courses(published, archived);
create index if not exists idx_enrollments_student on public.enrollments(student_id);
create index if not exists idx_enrollments_course on public.enrollments(course_id);
create index if not exists idx_payments_student on public.payment_requests(student_id);
create index if not exists idx_payments_status on public.payment_requests(status);
create index if not exists idx_videos_course on public.course_videos(course_id);
create index if not exists idx_notes_course on public.pdf_notes(course_id);
create index if not exists idx_assignments_course on public.assignments(course_id);
create index if not exists idx_notifications_user on public.notifications(user_id, read);
create index if not exists idx_tickets_student on public.support_tickets(student_id);
create index if not exists idx_course_mentors_mentor on public.course_mentors(mentor_id);
create index if not exists idx_course_mentors_course on public.course_mentors(course_id);
