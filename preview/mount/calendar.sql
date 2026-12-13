-- Apply once to ACCOUNT_DB. No account linkage or plaintext capabilities.
CREATE TABLE IF NOT EXISTS calendar_feeds (
    id TEXT PRIMARY KEY,
    read_digest TEXT NOT NULL UNIQUE,
    edit_digest TEXT NOT NULL UNIQUE,
    events TEXT NOT NULL,
    revision INTEGER NOT NULL DEFAULT 0,
    modified INTEGER NOT NULL
);

-- Retain counters for the current UTC window only. Sender keys rotate every window.
CREATE TABLE IF NOT EXISTS calendar_throttle (
    window INTEGER NOT NULL,
    sender TEXT NOT NULL,
    hits INTEGER NOT NULL,
    PRIMARY KEY (window, sender)
);
CREATE TABLE IF NOT EXISTS calendar_salt (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    value TEXT NOT NULL
);
INSERT OR IGNORE INTO calendar_salt (id, value) VALUES (1, lower(hex(randomblob(32))));
