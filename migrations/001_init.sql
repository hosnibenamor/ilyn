CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'viewer' CHECK (role IN ('viewer','admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_idx ON users (lower(email));

CREATE TABLE sessions (
  id text PRIMARY KEY,                 -- sha256 of the cookie token
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_idx ON sessions (user_id);

CREATE TABLE plans (
  code text PRIMARY KEY,
  name text NOT NULL,
  price_dirham integer NOT NULL,       -- 1 LYD = 1000 dirham
  interval_days integer NOT NULL,
  max_streams integer NOT NULL,
  max_quality text NOT NULL,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE series (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  origin text NOT NULL CHECK (origin IN ('ly','ar')),
  country text NOT NULL DEFAULT '',
  genre text NOT NULL DEFAULT '',
  year integer,
  poster_url text,
  backdrop_url text,
  scene text NOT NULL DEFAULT 'city',
  palette text[] NOT NULL DEFAULT ARRAY['#ffb36b','#b8452f','#3a1414'],
  is_featured boolean NOT NULL DEFAULT false,
  is_new boolean NOT NULL DEFAULT false,
  rank integer,
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE seasons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id uuid NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  number integer NOT NULL,
  UNIQUE (series_id, number)
);

CREATE TABLE episodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id uuid NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  number integer NOT NULL,
  title text NOT NULL,
  synopsis text NOT NULL DEFAULT '',
  duration_sec integer NOT NULL DEFAULT 0,
  video_url text,                      -- HLS (.m3u8) or MP4 playback URL
  published boolean NOT NULL DEFAULT true,
  UNIQUE (season_id, number)
);

CREATE TABLE subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  plan_code text NOT NULL REFERENCES plans(code),
  current_period_start timestamptz NOT NULL,
  current_period_end timestamptz NOT NULL,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_code text NOT NULL REFERENCES plans(code),
  amount_dirham integer NOT NULL,
  currency text NOT NULL DEFAULT 'LYD',
  provider text NOT NULL CHECK (provider IN ('libyana','almadar','card')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','awaiting_otp','paid','failed','expired')),
  phone text,
  provider_ref text,
  attempts integer NOT NULL DEFAULT 0,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
CREATE INDEX payments_user_idx ON payments (user_id, created_at DESC);

CREATE TABLE watch_progress (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  episode_id uuid NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  position_sec integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, episode_id)
);

CREATE TABLE my_list (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  series_id uuid NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, series_id)
);

CREATE TABLE stream_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  episode_id uuid REFERENCES episodes(id) ON DELETE SET NULL,
  last_seen timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, device_id)
);

INSERT INTO plans (code, name, price_dirham, interval_days, max_streams, max_quality) VALUES
  ('monthly', 'الاشتراك الشهري', 25000, 30, 2, '1080p'),
  ('yearly',  'الاشتراك السنوي', 250000, 365, 4, '2160p');
