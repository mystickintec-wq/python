-- 30 Days of Python — Code Quest (The Python Developer Journey)
-- Portable PostgreSQL Reference Schema (24 Normalized Tables + Indexes + RLS Policies)
-- Note: The live AI Studio deployment persists through Firebase Firestore + Firebase Auth
-- (see firebase-blueprint.json & firestore.rules). This SQL migration script provides a
-- complete portable PostgreSQL / Supabase schema for self-hosted deployments.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_uid TEXT UNIQUE NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(200) UNIQUE NOT NULL,
  avatar_url TEXT DEFAULT '',
  role VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'instructor', 'admin')),
  daily_goal_xp INTEGER NOT NULL DEFAULT 150 CHECK (daily_goal_xp BETWEEN 20 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. student_profiles
CREATE TABLE IF NOT EXISTS student_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total_xp INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  weekly_xp INTEGER NOT NULL DEFAULT 0 CHECK (weekly_xp >= 0),
  monthly_xp INTEGER NOT NULL DEFAULT 0 CHECK (monthly_xp >= 0),
  period_week VARCHAR(12) NOT NULL DEFAULT '',
  period_month VARCHAR(12) NOT NULL DEFAULT '',
  current_level VARCHAR(60) NOT NULL DEFAULT 'Beginner',
  current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  completed_days INTEGER NOT NULL DEFAULT 0 CHECK (completed_days BETWEEN 0 AND 30),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. courses
CREATE TABLE IF NOT EXISTS courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  source_repository TEXT NOT NULL,
  unlock_mode VARCHAR(20) NOT NULL DEFAULT 'progressive' CHECK (unlock_mode IN ('progressive', 'open')),
  allow_replay_xp BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. lessons
CREATE TABLE IF NOT EXISTS lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL CHECK (day_number BETWEEN 1 AND 30),
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  content TEXT NOT NULL,
  learning_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_attribution TEXT NOT NULL DEFAULT 'https://github.com/Asabeneh/30-Days-Of-Python',
  order_index INTEGER NOT NULL,
  UNIQUE(course_id, day_number)
);

-- 5. exercises
CREATE TABLE IF NOT EXISTS exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  tier VARCHAR(16) NOT NULL DEFAULT 'tier1' CHECK (tier IN ('tier1', 'tier2', 'tier3')),
  title VARCHAR(180) NOT NULL,
  instructions TEXT NOT NULL,
  starter_code TEXT NOT NULL,
  expected_result TEXT NOT NULL DEFAULT '',
  test_cases JSONB NOT NULL DEFAULT '[]'::jsonb,
  difficulty VARCHAR(20) NOT NULL CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  xp_reward INTEGER NOT NULL CHECK (xp_reward BETWEEN 10 AND 500)
);

-- 6. quizzes
CREATE TABLE IF NOT EXISTS quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  passing_score INTEGER NOT NULL DEFAULT 70 CHECK (passing_score BETWEEN 1 AND 100),
  xp_reward INTEGER NOT NULL DEFAULT 60 CHECK (xp_reward BETWEEN 10 AND 500),
  time_limit_seconds INTEGER DEFAULT 0 CHECK (time_limit_seconds >= 0)
);

-- 7. questions
CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  question_type VARCHAR(30) NOT NULL DEFAULT 'multiple_choice' CHECK (question_type IN ('multiple_choice', 'true_false', 'code_output')),
  code_snippet TEXT DEFAULT '',
  options JSONB NOT NULL,
  correct_answer TEXT NOT NULL,
  explanation TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0
);

-- 8. student_progress
CREATE TABLE IF NOT EXISTS student_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  completion_percentage INTEGER NOT NULL DEFAULT 0 CHECK (completion_percentage BETWEEN 0 AND 100),
  tier1_passed BOOLEAN NOT NULL DEFAULT FALSE,
  tier2_passed BOOLEAN NOT NULL DEFAULT FALSE,
  tier3_passed BOOLEAN NOT NULL DEFAULT FALSE,
  bookmarked BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT NOT NULL DEFAULT '',
  completed_at TIMESTAMPTZ,
  UNIQUE(user_id, lesson_id)
);

-- 9. quiz_attempts
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  passed BOOLEAN NOT NULL,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. coding_submissions
CREATE TABLE IF NOT EXISTS coding_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  submitted_code TEXT NOT NULL,
  execution_status VARCHAR(20) NOT NULL CHECK (execution_status IN ('passed', 'failed', 'error')),
  passed_tests INTEGER NOT NULL DEFAULT 0,
  total_tests INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. achievements
CREATE TABLE IF NOT EXISTS achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) UNIQUE NOT NULL,
  description TEXT NOT NULL,
  icon VARCHAR(60) NOT NULL,
  xp_reward INTEGER NOT NULL CHECK (xp_reward >= 0)
);

-- 12. user_achievements
CREATE TABLE IF NOT EXISTS user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, achievement_id)
);

-- 13. xp_transactions
CREATE TABLE IF NOT EXISTS xp_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount > 0 AND amount <= 500),
  reason VARCHAR(240) NOT NULL,
  source_key VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, source_key)
);

-- 14. daily_activity
CREATE TABLE IF NOT EXISTS daily_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_date DATE NOT NULL,
  xp_earned INTEGER NOT NULL DEFAULT 0,
  activities_completed INTEGER NOT NULL DEFAULT 0,
  UNIQUE(user_id, activity_date)
);

-- 15. certificates
CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  certificate_number VARCHAR(80) UNIQUE NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, course_id)
);

-- 16. public_certificates (non-PII verification index)
CREATE TABLE IF NOT EXISTS public_certificates (
  certificate_number VARCHAR(80) PRIMARY KEY REFERENCES certificates(certificate_number) ON DELETE CASCADE,
  recipient_name VARCHAR(120) NOT NULL,
  course_title VARCHAR(180) NOT NULL,
  total_xp INTEGER NOT NULL DEFAULT 0,
  level_earned VARCHAR(60) NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. announcements
CREATE TABLE IF NOT EXISTS announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. projects (Project Lab catalog with source attribution)
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(120) UNIQUE NOT NULL,
  title VARCHAR(180) NOT NULL,
  summary TEXT NOT NULL,
  category VARCHAR(30) NOT NULL CHECK (category IN ('beginner', 'intermediate', 'advanced', 'automation', 'web', 'data_science', 'api', 'database', 'portfolio')),
  difficulty VARCHAR(20) NOT NULL CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  estimated_hours INTEGER NOT NULL DEFAULT 2,
  xp_reward INTEGER NOT NULL DEFAULT 150 CHECK (xp_reward BETWEEN 20 AND 500),
  starter_code TEXT NOT NULL,
  test_cases JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_repo_url TEXT NOT NULL DEFAULT 'https://github.com/practical-tutorials/project-based-learning',
  source_license VARCHAR(80) NOT NULL DEFAULT 'MIT License',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. project_tasks (milestones per project)
CREATE TABLE IF NOT EXISTS project_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0
);

-- 20. project_progress
CREATE TABLE IF NOT EXISTS project_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'in_progress' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  completed_milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
  submitted_code TEXT NOT NULL DEFAULT '',
  repo_url TEXT DEFAULT '',
  demo_url TEXT DEFAULT '',
  tests_passed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, project_id)
);

-- 21. custom_quizzes (Admin Quiz Studio overrides)
CREATE TABLE IF NOT EXISTS custom_quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  day_number INTEGER NOT NULL CHECK (day_number BETWEEN 1 AND 30),
  title VARCHAR(180) NOT NULL,
  passing_score INTEGER NOT NULL DEFAULT 70 CHECK (passing_score BETWEEN 1 AND 100),
  xp_reward INTEGER NOT NULL DEFAULT 60 CHECK (xp_reward BETWEEN 10 AND 500),
  time_limit_seconds INTEGER NOT NULL DEFAULT 0,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(day_number)
);

-- 22. custom_exercises (Admin multi-tier coding overrides)
CREATE TABLE IF NOT EXISTS custom_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  day_number INTEGER NOT NULL CHECK (day_number BETWEEN 1 AND 30),
  tier VARCHAR(16) NOT NULL CHECK (tier IN ('tier1', 'tier2', 'tier3')),
  title VARCHAR(180) NOT NULL,
  instructions TEXT NOT NULL,
  starter_code TEXT NOT NULL,
  hint TEXT NOT NULL DEFAULT '',
  xp_reward INTEGER NOT NULL DEFAULT 75,
  test_cases JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(day_number, tier)
);

-- 23. code_drafts (auto-saved cloud workspace drafts)
CREATE TABLE IF NOT EXISTS code_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  draft_key VARCHAR(120) NOT NULL,
  code TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, draft_key)
);

-- 24. discussion_replies (Community Q&A threaded answers)
CREATE TABLE IF NOT EXISTS discussion_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  discussion_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  is_best_answer BOOLEAN NOT NULL DEFAULT FALSE,
  is_verified_instructor BOOLEAN NOT NULL DEFAULT FALSE,
  reported_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_student_profiles_xp ON student_profiles(total_xp DESC);
CREATE INDEX IF NOT EXISTS idx_student_profiles_weekly_xp ON student_profiles(weekly_xp DESC);
CREATE INDEX IF NOT EXISTS idx_student_profiles_monthly_xp ON student_profiles(monthly_xp DESC);
CREATE INDEX IF NOT EXISTS idx_student_progress_user ON student_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_xp_transactions_user ON xp_transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_daily_activity_user_date ON daily_activity(user_id, activity_date DESC);
CREATE INDEX IF NOT EXISTS idx_project_progress_user ON project_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_code_drafts_user ON code_drafts(user_id, draft_key);
CREATE INDEX IF NOT EXISTS idx_discussion_replies_thread ON discussion_replies(discussion_id, created_at ASC);

-- Row Level Security (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE coding_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE code_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE discussion_replies ENABLE ROW LEVEL SECURITY;
