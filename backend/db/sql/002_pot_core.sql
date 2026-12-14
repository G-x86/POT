CREATE TABLE IF NOT EXISTS courses (
  id text PRIMARY KEY,
  code text UNIQUE NOT NULL,
  title text NOT NULL,
  dept text NOT NULL,
  level text NOT NULL,
  instructor_id text REFERENCES users(id) ON DELETE SET NULL,
  instructor_name text NOT NULL,
  instructor_initials text NOT NULL,
  credits int NOT NULL DEFAULT 3,
  schedule text NOT NULL,
  location text NOT NULL,
  seats_total int NOT NULL DEFAULT 60,
  prerequisites jsonb NOT NULL DEFAULT '[]'::jsonb,
  description text NOT NULL DEFAULT '',
  rating numeric(2,1) NOT NULL DEFAULT 4.7,
  reviews_count int NOT NULL DEFAULT 0,
  tags jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS enrollments (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id text NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('enrolled','waitlisted')) DEFAULT 'enrolled',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, course_id)
);

CREATE TABLE IF NOT EXISTS rubrics (
  id text PRIMARY KEY,
  course_id text NOT NULL DEFAULT 'CS211',
  name text NOT NULL,
  note text NOT NULL DEFAULT '',
  version text NOT NULL DEFAULT 'v1.0',
  is_preset boolean NOT NULL DEFAULT false,
  criteria jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by text REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assignments (
  id text PRIMARY KEY,
  code text NOT NULL,
  course_id text NOT NULL DEFAULT 'CS211',
  title text NOT NULL,
  topic text NOT NULL DEFAULT 'General',
  goal text NOT NULL,
  statement text NOT NULL DEFAULT '',
  steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  constraints jsonb NOT NULL DEFAULT '[]'::jsonb,
  starter_prompt text NOT NULL DEFAULT '',
  starter_code text NOT NULL DEFAULT '',
  deadline timestamptz,
  phase text NOT NULL CHECK (phase IN ('draft','scheduled','open','closed','returned')) DEFAULT 'open',
  sort_order int NOT NULL DEFAULT 0,
  rubric_id text,
  rubric_version text NOT NULL DEFAULT 'v1.0',
  rubric_criteria jsonb NOT NULL DEFAULT '[]'::jsonb,
  socratic_config jsonb NOT NULL DEFAULT '{"challengeFirst":true,"intensity":"adaptive"}'::jsonb,
  material_meta jsonb,
  summary text NOT NULL DEFAULT '',
  max_rounds int NOT NULL DEFAULT 3,
  created_by text REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assignment_questions (
  id text PRIMARY KEY,
  assignment_id text NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  text text NOT NULL,
  type text NOT NULL CHECK (type IN ('socratic','concept','edge','reflect')) DEFAULT 'socratic',
  level text NOT NULL CHECK (level IN ('warmup','core','stretch')) DEFAULT 'core',
  sort_order int NOT NULL DEFAULT 0,
  asked_count int NOT NULL DEFAULT 0,
  breakthrough_count int NOT NULL DEFAULT 0,
  created_by text REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS canvas_sessions (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assignment_id text NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  messages jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes jsonb NOT NULL DEFAULT '[]'::jsonb,
  depth int NOT NULL DEFAULT 50,
  effort int NOT NULL DEFAULT 50,
  friction_count int NOT NULL DEFAULT 0,
  hints_used int NOT NULL DEFAULT 0,
  rounds_completed int NOT NULL DEFAULT 0,
  started_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, assignment_id)
);

CREATE TABLE IF NOT EXISTS submissions (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assignment_id text NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  depth int NOT NULL DEFAULT 70,
  effort int NOT NULL DEFAULT 75,
  score int NOT NULL DEFAULT 75,
  rubric_scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  feedback text NOT NULL DEFAULT '',
  turn_count int NOT NULL DEFAULT 0,
  dialogue jsonb NOT NULL DEFAULT '[]'::jsonb,
  graph_nodes jsonb NOT NULL DEFAULT '[]'::jsonb,
  code_snippet text NOT NULL DEFAULT '',
  pot_hash text NOT NULL UNIQUE,
  signature text NOT NULL,
  status text NOT NULL CHECK (status IN ('submitted','approved','graded','returned_for_revision')) DEFAULT 'submitted',
  triage_band text NOT NULL CHECK (triage_band IN ('green','growth','flagged')) DEFAULT 'growth',
  flag_reason text,
  weak_topic text,
  flag_confirmed boolean NOT NULL DEFAULT false,
  flag_deduction int NOT NULL DEFAULT 0,
  flag_deduct_reason text,
  instructor_comments jsonb NOT NULL DEFAULT '[]'::jsonb,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, assignment_id)
);

CREATE TABLE IF NOT EXISTS telemetry_logs (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assignment_id text,
  event_type text NOT NULL CHECK (event_type IN ('paste','keystrokes')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS remedial_quests (
  id text PRIMARY KEY,
  student_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assignment_id text,
  instructor_id text REFERENCES users(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('remedial','defense','targeted_push')) DEFAULT 'remedial',
  prompt text NOT NULL,
  weak_topic text,
  status text NOT NULL CHECK (status IN ('pending','resolved')) DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS resources (
  id text PRIMARY KEY,
  course_id text NOT NULL DEFAULT 'CS211',
  week int NOT NULL,
  week_title text NOT NULL,
  week_date text NOT NULL,
  week_status text NOT NULL DEFAULT 'upcoming',
  type text NOT NULL CHECK (type IN ('video','doc','slide','worksheet','assignment')),
  title text NOT NULL,
  duration text NOT NULL DEFAULT '—',
  size text NOT NULL DEFAULT '—',
  content_preview text NOT NULL DEFAULT '',
  sort_order int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS resource_progress (
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_id text NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, resource_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  tone text NOT NULL DEFAULT 'brand',
  assignment_id text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cycle_logs (
  id text PRIMARY KEY,
  assignment_id text NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  tone text NOT NULL DEFAULT 'blue',
  is_friction boolean NOT NULL DEFAULT false,
  created_by text REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_enrollments_user ON enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course ON enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_assignment_questions_aid ON assignment_questions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_canvas_sessions_user_aid ON canvas_sessions(user_id, assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_aid ON submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_user_aid ON submissions(user_id, assignment_id);
CREATE INDEX IF NOT EXISTS idx_telemetry_user_aid ON telemetry_logs(user_id, assignment_id);
CREATE INDEX IF NOT EXISTS idx_remedial_student ON remedial_quests(student_id, assignment_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read);
CREATE INDEX IF NOT EXISTS idx_cycle_logs_aid ON cycle_logs(assignment_id);
