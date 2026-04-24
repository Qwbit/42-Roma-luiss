-- Add match history table for tracking individual player match results
-- Migration 004: Add match history table

-- Create match history table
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
    match_type VARCHAR(20) DEFAULT 'friendly' CHECK (match_type IN ('tournament', 'friendly', 'ranked')),
    duration_seconds INTEGER DEFAULT 0 CHECK (duration_seconds >= 0),
    tournament_id INTEGER REFERENCES tournaments(id) ON DELETE SET NULL,
    played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_match_history_user ON match_history(user_id);
CREATE INDEX IF NOT EXISTS idx_match_history_opponent ON match_history(opponent_id);
CREATE INDEX IF NOT EXISTS idx_match_history_played_at ON match_history(played_at DESC);
CREATE INDEX IF NOT EXISTS idx_match_history_tournament ON match_history(tournament_id);

-- Grant permissions
GRANT ALL PRIVILEGES ON match_history TO ft_transcendence_user;
GRANT ALL PRIVILEGES ON SEQUENCE match_history_id_seq TO ft_transcendence_user;

-- Function to update user statistics from match history
CREATE OR REPLACE FUNCTION update_user_stats_from_match_history()
RETURNS TRIGGER AS $$
BEGIN
    -- Update stats when a new match is added
    INSERT INTO user_stats (
        user_id,
        total_matches,
        wins,
        losses,
        draws,
        total_score,
        total_score_against,
        last_match_at
    )
    VALUES (
        NEW.user_id,
        1,
        CASE WHEN NEW.result = 'win' THEN 1 ELSE 0 END,
        CASE WHEN NEW.result = 'loss' THEN 1 ELSE 0 END,
        CASE WHEN NEW.result = 'draw' THEN 1 ELSE 0 END,
        NEW.user_score,
        NEW.opponent_score,
        NEW.played_at
    )
    ON CONFLICT (user_id) DO UPDATE SET
        total_matches = user_stats.total_matches + 1,
        wins = user_stats.wins + CASE WHEN NEW.result = 'win' THEN 1 ELSE 0 END,
        losses = user_stats.losses + CASE WHEN NEW.result = 'loss' THEN 1 ELSE 0 END,
        draws = user_stats.draws + CASE WHEN NEW.result = 'draw' THEN 1 ELSE 0 END,
        total_score = user_stats.total_score + NEW.user_score,
        total_score_against = user_stats.total_score_against + NEW.opponent_score,
        current_win_streak = CASE
            WHEN NEW.result = 'win' THEN user_stats.current_win_streak + 1
            ELSE 0
        END,
        longest_win_streak = CASE
            WHEN NEW.result = 'win' THEN GREATEST(user_stats.longest_win_streak, user_stats.current_win_streak + 1)
            ELSE user_stats.longest_win_streak
        END,
        last_match_at = NEW.played_at,
        updated_at = CURRENT_TIMESTAMP;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update stats when match history is added
DROP TRIGGER IF EXISTS update_stats_on_match_insert ON match_history;
CREATE TRIGGER update_stats_on_match_insert
    AFTER INSERT ON match_history
    FOR EACH ROW
    EXECUTE FUNCTION update_user_stats_from_match_history();
