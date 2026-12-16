-- The four tables the reader's server writes on rung 7: who has signed in, their course list, the
-- public course catalogue, and content locks.
--
-- Ladder change: upstream these tables predate supabase/migrations. Production has them; a test
-- database gets them from tests/data/schema/supabase-legacy-tables.sql (users, courses) and from
-- src/platform/rbac/sql/002_content_locks.sql (locks), and the profiles table has no definition in
-- the repository at all. The ladder starts from an empty database, so a migration creates them, in
-- the shapes those files and the server's queries (src/apps/reader/src/lib/server/api/store.ts) use.
-- Row-level security is on from the first statement that creates each table: no moment exists in
-- which the public key could reach a row.

CREATE TABLE IF NOT EXISTS public."tutors-connect-users" (
  github_id text PRIMARY KEY,
  email text,
  full_name text,
  avatar_url text,
  online_status text,
  date_last_accessed timestamptz,
  sentiment text
);
ALTER TABLE public."tutors-connect-users" ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public."tutors-connect-profiles" (
  "tutorId" text PRIMARY KEY,
  profile jsonb NOT NULL DEFAULT '[]'::jsonb
);
ALTER TABLE public."tutors-connect-profiles" ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public."tutors-connect-courses" (
  course_id text PRIMARY KEY,
  visited_at timestamptz NOT NULL DEFAULT now(),
  visit_count bigint,
  course_record json
);
ALTER TABLE public."tutors-connect-courses" ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.tutors_content_locks (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id   text NOT NULL,
  lo_route    text NOT NULL,
  locked      boolean NOT NULL DEFAULT true,
  locked_by   text NOT NULL,
  locked_at   timestamptz NOT NULL DEFAULT now(),

  UNIQUE (course_id, lo_route)
);
ALTER TABLE public.tutors_content_locks ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_content_locks_course_id
  ON public.tutors_content_locks (course_id);
