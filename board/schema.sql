CREATE TABLE IF NOT EXISTS rigs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  algo TEXT NOT NULL,
  hardware TEXT NOT NULL,
  rate REAL NOT NULL,
  watts REAL,
  miner TEXT,
  day TEXT NOT NULL,
  hidden INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS counts (day TEXT NOT NULL, what TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, what));
-- Short-lived: rows from earlier days are deleted on the next report.
CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, day TEXT NOT NULL, n INTEGER NOT NULL);
