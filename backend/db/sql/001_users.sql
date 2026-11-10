CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  name text NOT NULL,
  initials text NOT NULL,
  role text NOT NULL CHECK (role IN ('student', 'instructor')),
  student_id text,
  major text,
  department text,
  title text,
  avatar text,
  integrity_score integer NOT NULL DEFAULT 100,
  enrolled_courses jsonb NOT NULL DEFAULT '[]'::jsonb,
  teaching_courses jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
