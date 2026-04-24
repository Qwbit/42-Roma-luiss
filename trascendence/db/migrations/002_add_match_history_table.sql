-- Migration: Add match_history table for user statistics
-- This table stores individual match records for each user's personal history

CREATE TABLE IF NOT EXISTS match_history (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    opponent_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    opponent_type VARCHAR(20) NOT NULL CHECK (opponent_type IN ('human', 'ai', 'local')),
    opponent_alias VARCHAR(50),
    opponent_avatar_url VARCHAR(500),
    user_score INTEGER NOT NULL CHECK (user_score >= 0),
    opponent_score INTEGER NOT NULL CHECK (opponent_score >= 0),
    result VARCHAR(10) NOT NULL CHECK (result IN ('win', 'loss', 'draw')),
    match_type VARCHAR(20) DEFAULT 'friendly' CHECK (match_type IN ('tournament', 'friendly', 'ai', 'local')),
    duration_seconds INTEGER CHECK (duration_seconds >= 0),
    tournament_id INTEGER REFERENCES tournaments(id) ON DELETE SET NULL,
    played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_match_history_user ON match_history(user_id);
CREATE INDEX IF NOT EXISTS idx_match_history_played_at ON match_history(played_at DESC);
CREATE INDEX IF NOT EXISTS idx_match_history_tournament ON match_history(tournament_id);
CREATE INDEX IF NOT EXISTS idx_match_history_opponent ON match_history(opponent_id);
CREATE INDEX IF NOT EXISTS idx_match_history_result ON match_history(result);

-- Grant permissions
GRANT ALL PRIVILEGES ON match_history TO ft_transcendence_user;
GRANT ALL PRIVILEGES ON SEQUENCE match_history_id_seq TO ft_transcendence_user;

-- Migrate existing data from matches table to match_history
-- This creates historical records for completed matches
INSERT INTO match_history (
    user_id,
    opponent_id,
    opponent_type,
    opponent_alias,
    user_score,
    opponent_score,
    result,
    match_type,
    duration_seconds,
    tournament_id,
    played_at
)
SELECT
    m.player1_id as user_id,
    m.player2_id as opponent_id,
    CASE
        WHEN m.player2_id IS NULL THEN 'ai'
        WHEN m.match_type = 'local' THEN 'local'
        ELSE 'human'
    END as opponent_type,
    m.player2_alias as opponent_alias,
    m.player1_score as user_score,
    m.player2_score as opponent_score,
    CASE
        WHEN m.winner_id = m.player1_id THEN 'win'
        WHEN m.winner_id = m.player2_id THEN 'loss'
        ELSE 'draw'
    END as result,
    m.match_type,
    m.duration_seconds,
    m.tournament_id,
    COALESCE(m.completed_at, m.created_at) as played_at
FROM matches m
WHERE m.status = 'completed'
    AND m.player1_id IS NOT NULL
ON CONFLICT DO NOTHING;

-- Also add records for player2 (reverse perspective)
INSERT INTO match_history (
    user_id,
    opponent_id,
    opponent_type,
    opponent_alias,
    user_score,
    opponent_score,
    result,
    match_type,
    duration_seconds,
    tournament_id,
    played_at
)
SELECT
    m.player2_id as user_id,
    m.player1_id as opponent_id,
    'human' as opponent_type,
    m.player1_alias as opponent_alias,
    m.player2_score as user_score,
    m.player1_score as opponent_score,
    CASE
        WHEN m.winner_id = m.player2_id THEN 'win'
        WHEN m.winner_id = m.player1_id THEN 'loss'
        ELSE 'draw'
    END as result,
    m.match_type,
    m.duration_seconds,
    m.tournament_id,
    COALESCE(m.completed_at, m.created_at) as played_at
FROM matches m
WHERE m.status = 'completed'
    AND m.player2_id IS NOT NULL
    AND m.match_type != 'ai' -- Don't duplicate AI matches
ON CONFLICT DO NOTHING;

COMMIT;
