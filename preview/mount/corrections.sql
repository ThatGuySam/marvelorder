CREATE TABLE IF NOT EXISTS corrections (
    id TEXT PRIMARY KEY,
    created INTEGER NOT NULL,
    sender TEXT NOT NULL,
    proposal TEXT NOT NULL,
    email TEXT,
    state TEXT NOT NULL,
    pr INTEGER UNIQUE,
    deployed TEXT
);
CREATE INDEX IF NOT EXISTS corrections_age ON corrections(created);
CREATE INDEX IF NOT EXISTS corrections_sender ON corrections(sender, created);
