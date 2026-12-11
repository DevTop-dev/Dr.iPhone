-- FLAGGED database (Cloudflare D1 / SQLite). Safe to run repeatedly.
CREATE TABLE IF NOT EXISTS users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  username    TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  key_hash    TEXT    NOT NULL UNIQUE,      -- SHA-256 of the secret recovery key (100-bit random, so no slow hash needed)
  country     TEXT,
  created_at  INTEGER NOT NULL,
  streak      INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  last_day    TEXT,
  plays       INTEGER NOT NULL DEFAULT 0,
  total_score INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_users_streak ON users (streak DESC, last_day);

CREATE TABLE IF NOT EXISTS daily_results (
  user_id    INTEGER NOT NULL,
  day        TEXT    NOT NULL,
  score      INTEGER NOT NULL,
  correct    INTEGER NOT NULL,
  grid       TEXT    NOT NULL,
  country    TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);
CREATE INDEX IF NOT EXISTS idx_daily_top     ON daily_results (day, score DESC);
CREATE INDEX IF NOT EXISTS idx_daily_country ON daily_results (day, country, score DESC);

-- Score histogram per day: lets us show "better than 83% of players" without scanning every row.
CREATE TABLE IF NOT EXISTS day_hist (
  day    TEXT    NOT NULL,
  bucket INTEGER NOT NULL,
  n      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, bucket)
);

-- Crowd stats behind "63% of players fell for this one".
CREATE TABLE IF NOT EXISTS scenario_stats (
  id    TEXT    PRIMARY KEY,
  shown INTEGER NOT NULL DEFAULT 0,
  wrong INTEGER NOT NULL DEFAULT 0
);
