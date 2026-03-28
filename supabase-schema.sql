-- ============================================================
-- AttendTrack — Supabase Database Schema (v2)
-- Run this entire script in your Supabase SQL Editor.
-- ============================================================

-- Drop old tables if migrating from v1
drop table if exists public.attendance cascade;
drop table if exists public.enrollments cascade;
drop table if exists public.classes cascade;
drop table if exists public.users cascade;
drop table if exists public.instructors cascade;
drop table if exists public.students cascade;

-- ============================================================
-- 1. INSTRUCTORS TABLE
-- ============================================================
create table public.instructors (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  instructor_id text not null unique,
  created_at timestamptz default now()
);

-- ============================================================
-- 2. STUDENTS TABLE
-- ============================================================
create table public.students (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  student_id text not null unique,
  created_at timestamptz default now()
);

-- ============================================================
-- 3. CLASSES TABLE
-- ============================================================
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references public.instructors(id) on delete cascade,
  class_name text not null,
  schedule text,
  class_code text not null unique,
  created_at timestamptz default now()
);

-- ============================================================
-- 4. ENROLLMENTS TABLE
-- ============================================================
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  created_at timestamptz default now(),
  unique(class_id, student_id)
);

-- ============================================================
-- 5. ATTENDANCE TABLE
-- ============================================================
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  date date not null,
  status text not null check (status in ('Present', 'Late', 'Absent', 'Excused')),
  note text,
  created_at timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.instructors enable row level security;
alter table public.students enable row level security;
alter table public.classes enable row level security;
alter table public.enrollments enable row level security;
alter table public.attendance enable row level security;

-- INSTRUCTORS
create policy "Instructors: insert own row"
  on public.instructors for insert with check (auth.uid() = id);
create policy "Instructors: read all (authenticated)"
  on public.instructors for select using (auth.role() = 'authenticated');
create policy "Instructors: update own row"
  on public.instructors for update using (auth.uid() = id);

-- STUDENTS
create policy "Students: insert own row"
  on public.students for insert with check (auth.uid() = id);
create policy "Students: read all (authenticated)"
  on public.students for select using (auth.role() = 'authenticated');
create policy "Students: update own row"
  on public.students for update using (auth.uid() = id);

-- CLASSES
create policy "Classes: read (authenticated)"
  on public.classes for select using (auth.role() = 'authenticated');
create policy "Classes: instructor insert"
  on public.classes for insert with check (
    exists (select 1 from public.instructors where id = auth.uid())
    and instructor_id = auth.uid()
  );
create policy "Classes: instructor update own"
  on public.classes for update using (instructor_id = auth.uid());
create policy "Classes: instructor delete own"
  on public.classes for delete using (instructor_id = auth.uid());

-- ENROLLMENTS
create policy "Enrollments: read (authenticated)"
  on public.enrollments for select using (auth.role() = 'authenticated');
create policy "Enrollments: student self-enroll"
  on public.enrollments for insert with check (
    exists (select 1 from public.students where id = auth.uid())
    and student_id = auth.uid()
  );
create policy "Enrollments: instructor or student delete"
  on public.enrollments for delete using (
    student_id = auth.uid()
    or exists (
      select 1 from public.classes
      where id = enrollments.class_id and instructor_id = auth.uid()
    )
  );

-- ATTENDANCE
create policy "Attendance: read (authenticated)"
  on public.attendance for select using (auth.role() = 'authenticated');
create policy "Attendance: instructor insert"
  on public.attendance for insert with check (
    exists (
      select 1 from public.classes
      where id = attendance.class_id and instructor_id = auth.uid()
    )
  );
create policy "Attendance: instructor update"
  on public.attendance for update using (
    exists (
      select 1 from public.classes
      where id = attendance.class_id and instructor_id = auth.uid()
    )
  );
create policy "Attendance: instructor delete"
  on public.attendance for delete using (
    exists (
      select 1 from public.classes
      where id = attendance.class_id and instructor_id = auth.uid()
    )
  );
