CREATE SCHEMA IF NOT EXISTS codeplay;
SET search_path TO codeplay, public;

CREATE TABLE IF NOT EXISTS courses (
    id text PRIMARY KEY,
    name text NOT NULL,
    description text NOT NULL
);
CREATE TABLE IF NOT EXISTS lessons (
    lesson_key text PRIMARY KEY,
    course_id text NOT NULL REFERENCES courses(id),
    position integer NOT NULL,
    title text NOT NULL,
    theory text NOT NULL,
    sample_code text NOT NULL,
    UNIQUE (course_id, position)
);
CREATE TABLE IF NOT EXISTS exercises (
    lesson_key text NOT NULL REFERENCES lessons(lesson_key) ON DELETE CASCADE,
    position integer NOT NULL,
    kind text NOT NULL CHECK (kind IN ('c','f','o','b','m')),
    content jsonb NOT NULL,
    PRIMARY KEY (lesson_key, position)
);
CREATE TABLE IF NOT EXISTS users (
    login text PRIMARY KEY,
    email text NOT NULL,
    salt bytea NOT NULL,
    password_hash bytea NOT NULL,
    display_name text NOT NULL,
    xp integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
    streak integer NOT NULL DEFAULT 0 CHECK (streak >= 0),
    daily_goal integer NOT NULL DEFAULT 20 CHECK (daily_goal IN (10,20,30,50)),
    avatar_color text NOT NULL DEFAULT '#6C5CE7',
    last_active date,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS lesson_progress (
    login text NOT NULL REFERENCES users(login) ON DELETE CASCADE,
    lesson_key text NOT NULL REFERENCES lessons(lesson_key),
    best_accuracy integer NOT NULL CHECK (best_accuracy BETWEEN 0 AND 100),
    latest_accuracy integer CHECK (latest_accuracy BETWEEN 0 AND 100),
    PRIMARY KEY (login, lesson_key)
);
CREATE TABLE IF NOT EXISTS daily_xp (
    login text NOT NULL REFERENCES users(login) ON DELETE CASCADE,
    activity_date date NOT NULL,
    xp integer NOT NULL CHECK (xp >= 0),
    PRIMARY KEY (login, activity_date)
);
CREATE TABLE IF NOT EXISTS game_records (
    login text NOT NULL REFERENCES users(login) ON DELETE CASCADE,
    game_id text NOT NULL CHECK (game_id IN ('snake','race','rush','memory')),
    score integer NOT NULL CHECK (score >= 0),
    PRIMARY KEY (login, game_id)
);
CREATE TABLE IF NOT EXISTS notes (
    login text NOT NULL REFERENCES users(login) ON DELETE CASCADE,
    note_id text NOT NULL,
    lesson_key text NOT NULL REFERENCES lessons(lesson_key),
    title text NOT NULL,
    body text NOT NULL,
    position integer NOT NULL,
    PRIMARY KEY (login, note_id)
);
CREATE TABLE IF NOT EXISTS app_settings (
    key text PRIMARY KEY,
    value text NOT NULL
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS coins integer NOT NULL DEFAULT 0 CHECK (coins >= 0);
ALTER TABLE users ADD COLUMN IF NOT EXISTS owned text[] NOT NULL DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS outfit jsonb NOT NULL DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS vocabulary jsonb NOT NULL DEFAULT '{}';

ALTER TABLE game_records DROP CONSTRAINT IF EXISTS game_records_game_id_check;
ALTER TABLE game_records ADD CONSTRAINT game_records_game_id_check
    CHECK (game_id IN ('snake','race','rush','memory','depot','patch','output','builder'));

CREATE TABLE IF NOT EXISTS game_rewards (
    login text NOT NULL REFERENCES users(login) ON DELETE CASCADE,
    round_id uuid NOT NULL,
    PRIMARY KEY (login, round_id)
);


CREATE TABLE IF NOT EXISTS language_games (
    login text NOT NULL REFERENCES users(login) ON DELETE CASCADE,
    language text NOT NULL CHECK (language IN ('python','js','sql','cpp','java')),
    kind text NOT NULL,
    score integer NOT NULL CHECK (score >= 0),
    PRIMARY KEY (login,language,kind)
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid='language_games'::regclass
          AND conname='language_games_kind_v2_check'
    ) THEN
        ALTER TABLE language_games DROP CONSTRAINT IF EXISTS language_games_kind_check;
        ALTER TABLE language_games ADD CONSTRAINT language_games_kind_v2_check
            CHECK (kind IN ('cards','cross','search','factory','bug','memory'));
    END IF;
END $$;
