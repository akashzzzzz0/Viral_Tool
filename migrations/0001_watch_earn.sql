PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  duration_seconds INTEGER NOT NULL CHECK(duration_seconds BETWEEN 10 AND 7200),
  category TEXT NOT NULL DEFAULT 'General',
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS watch_sessions (
  id TEXT PRIMARY KEY,
  video_id INTEGER NOT NULL REFERENCES videos(id),
  started_at INTEGER NOT NULL,
  last_heartbeat INTEGER NOT NULL,
  last_position REAL NOT NULL DEFAULT 0,
  watched_seconds INTEGER NOT NULL DEFAULT 0,
  heartbeat_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'watching' CHECK(status IN ('watching','completed','expired','rejected'))
);

CREATE TABLE IF NOT EXISTS verified_views (
  id TEXT PRIMARY KEY,
  video_id INTEGER NOT NULL REFERENCES videos(id),
  session_id TEXT NOT NULL UNIQUE REFERENCES watch_sessions(id),
  watched_seconds INTEGER NOT NULL,
  verified_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_videos_active_created ON videos(active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_status_heartbeat ON watch_sessions(status, last_heartbeat);
CREATE INDEX IF NOT EXISTS idx_views_verified_at ON verified_views(verified_at DESC);
