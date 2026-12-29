-- One row per answered survey. The id is random and made for this answer only.
CREATE TABLE answers (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  purpose TEXT NOT NULL,
  message TEXT,
  lang TEXT,
  country TEXT,
  live INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX answers_created ON answers (created_at);

-- One row per finished live session: how long and how many, never which room.
CREATE TABLE sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ended_at TEXT NOT NULL,
  minutes INTEGER NOT NULL,
  people INTEGER NOT NULL
);
CREATE INDEX sessions_ended ON sessions (ended_at);
