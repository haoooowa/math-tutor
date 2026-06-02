-- PostgreSQL schema for math_tutor
-- Applied directly via psql, bypassing drizzle-kit CJS/ESM conflict

-- Enums
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('parent', 'tutor', 'admin');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE grade_level AS ENUM ('1','2','3','4','5','6','7','8','9','10','11','12');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE semester AS ENUM ('上', '下');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE math_category AS ENUM ('number_and_algebra', 'geometry', 'statistics_probability', 'comprehensive_practice');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE question_type AS ENUM ('single_choice', 'multi_choice', 'fill_blank', 'calculation', 'proof', 'application', 'true_false');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE difficulty_label AS ENUM ('basic', 'medium', 'advanced', 'challenge');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE cognitive_level AS ENUM ('remember', 'understand', 'apply', 'analyze', 'create');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE exam_frequency AS ENUM ('rare', 'occasional', 'frequent', 'core');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE question_source AS ENUM ('curated', 'ai_generated', 'exam_paper', 'textbook');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE assessment_type AS ENUM ('diagnostic', 'chapter_check', 'unit_test');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE assessment_status AS ENUM ('in_progress', 'completed', 'evaluated');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE plan_status AS ENUM ('active', 'completed', 'paused');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE content_type AS ENUM ('ppt', 'question_walkthrough', 'exam_paper', 'review');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE student_feedback AS ENUM ('easy', 'appropriate', 'difficult');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE exam_paper_type AS ENUM ('midterm', 'final', 'entrance_exam', 'monthly', 'practice');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE ppt_source AS ENUM ('curated', 'ai_generated');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE sync_action AS ENUM ('completed_question', 'completed_assessment', 'viewed_ppt');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Tables
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  role user_role NOT NULL DEFAULT 'parent',
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  grade grade_level NOT NULL,
  school VARCHAR(200),
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS knowledge_points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(20) NOT NULL UNIQUE,
  name_zh VARCHAR(200) NOT NULL,
  parent_id UUID,
  grade_level grade_level NOT NULL,
  semester semester NOT NULL,
  category math_category NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  knowledge_point_id UUID NOT NULL REFERENCES knowledge_points(id) ON DELETE RESTRICT,
  type question_type NOT NULL,
  stem TEXT NOT NULL,
  stem_image_urls JSONB,
  answer TEXT NOT NULL,
  options JSONB,
  difficulty NUMERIC(4,2) NOT NULL DEFAULT 0.00,
  discrimination NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  guessing NUMERIC(4,2) NOT NULL DEFAULT 0.00,
  difficulty_label difficulty_label NOT NULL DEFAULT 'medium',
  cognitive_level cognitive_level NOT NULL DEFAULT 'understand',
  solution_steps JSONB,
  estimated_time_seconds INTEGER NOT NULL DEFAULT 120,
  exam_frequency exam_frequency NOT NULL DEFAULT 'occasional',
  tags JSONB,
  source question_source NOT NULL DEFAULT 'curated',
  reviewed BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  type assessment_type NOT NULL DEFAULT 'diagnostic',
  grade_level grade_level NOT NULL,
  status assessment_status NOT NULL DEFAULT 'in_progress',
  started_at TIMESTAMP NOT NULL DEFAULT now(),
  completed_at TIMESTAMP,
  metadata JSONB
);

CREATE TABLE IF NOT EXISTS assessment_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE RESTRICT,
  student_answer TEXT NOT NULL,
  is_correct BOOLEAN,
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  attempt_number INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS assessment_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL UNIQUE REFERENCES assessments(id) ON DELETE CASCADE,
  overall_score NUMERIC(5,2) NOT NULL,
  topic_scores JSONB NOT NULL DEFAULT '{}',
  knowledge_gaps JSONB NOT NULL DEFAULT '[]',
  recommended_strategies JSONB NOT NULL DEFAULT '[]',
  raw_irt_theta NUMERIC(8,6),
  generated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tutoring_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  assessment_result_id UUID NOT NULL REFERENCES assessment_results(id),
  plan_data JSONB NOT NULL DEFAULT '{}',
  status plan_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tutoring_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  tutoring_plan_id UUID REFERENCES tutoring_plans(id) ON DELETE SET NULL,
  content_type content_type NOT NULL,
  content_ref_id UUID NOT NULL,
  notes TEXT,
  student_feedback student_feedback,
  duration_minutes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS exam_papers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(300) NOT NULL,
  grade_level grade_level NOT NULL,
  type exam_paper_type NOT NULL DEFAULT 'practice',
  year INTEGER,
  region VARCHAR(100),
  total_score INTEGER NOT NULL DEFAULT 100,
  duration_minutes INTEGER NOT NULL DEFAULT 120,
  paper_structure JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ppts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  knowledge_point_id UUID NOT NULL REFERENCES knowledge_points(id) ON DELETE RESTRICT,
  title VARCHAR(300) NOT NULL,
  description TEXT,
  grade_level grade_level NOT NULL,
  file_url VARCHAR(500) NOT NULL,
  page_count INTEGER NOT NULL DEFAULT 1,
  slide_structure JSONB,
  source ppt_source NOT NULL DEFAULT 'curated',
  reviewed BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS offline_sync_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  device_id VARCHAR(100) NOT NULL,
  action sync_action NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  synced BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);
