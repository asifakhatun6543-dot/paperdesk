CREATE TABLE tool_ratings (
 tool TEXT NOT NULL,
 voter TEXT NOT NULL,
 stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
 message TEXT NOT NULL CHECK (length(message) <= 400),
 updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY (tool,voter)
);
