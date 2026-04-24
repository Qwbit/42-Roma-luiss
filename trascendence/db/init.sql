-- ft_transcendence Database Schema
-- PostgreSQL initialization script
-- User ft_transcendence_user is created automatically by POSTGRES_USER env var

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    display_name VARCHAR(50) UNIQUE NOT NULL,
    avatar_url VARCHAR(500),
    oauth_provider VARCHAR(50),
    oauth_id VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    is_online BOOLEAN DEFAULT false,
    last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    CONSTRAINT valid_email CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CONSTRAINT valid_display_name CHECK (display_name ~ '^[A-Za-z0-9_-]{3,30}$'),
    CONSTRAINT oauth_consistency CHECK (
        (oauth_provider IS NULL AND oauth_id IS NULL AND password_hash IS NOT NULL) OR
        (oauth_provider IS NOT NULL AND oauth_id IS NOT NULL)
    )
);

-- Friends relationships
CREATE TABLE friendships (
    id SERIAL PRIMARY KEY,
    requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    addressee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'blocked')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    UNIQUE(requester_id, addressee_id),
    CHECK (requester_id != addressee_id)
);

-- Tournaments
CREATE TABLE tournaments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'cancelled')),
    max_participants INTEGER DEFAULT 16 CHECK (max_participants > 0 AND max_participants <= 64),
    current_participants INTEGER DEFAULT 0,
    tournament_type VARCHAR(20) DEFAULT 'single_elimination' CHECK (tournament_type IN ('single_elimination', 'double_elimination', 'round_robin')),
    bracket_data JSONB,
    settings JSONB DEFAULT '{}',
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,

    -- Constraints
    CHECK (current_participants <= max_participants),
    CHECK (started_at IS NULL OR started_at >= created_at),
    CHECK (completed_at IS NULL OR completed_at >= started_at)
);

-- Tournament participants
CREATE TABLE tournament_participants (
    id SERIAL PRIMARY KEY,
    tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    alias VARCHAR(50) NOT NULL,
    position INTEGER,
    seed INTEGER,
    eliminated_at TIMESTAMP,
    final_position INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    UNIQUE(tournament_id, user_id),
    UNIQUE(tournament_id, alias),
    CHECK (alias ~ '^[A-Za-z0-9_-]{2,20}$'),
    CHECK (position IS NULL OR position > 0),
    CHECK (seed IS NULL OR seed > 0)
);

-- Matches
CREATE TABLE matches (
    id SERIAL PRIMARY KEY,
    tournament_id INTEGER REFERENCES tournaments(id) ON DELETE CASCADE,
    player1_id INTEGER REFERENCES users(id),
    player2_id INTEGER REFERENCES users(id),
    player1_alias VARCHAR(50) NOT NULL,
    player2_alias VARCHAR(50) NOT NULL,
    player1_score INTEGER DEFAULT 0 CHECK (player1_score >= 0),
    player2_score INTEGER DEFAULT 0 CHECK (player2_score >= 0),
    winner_id INTEGER REFERENCES users(id),
    winner_alias VARCHAR(50),
    match_type VARCHAR(20) DEFAULT 'tournament' CHECK (match_type IN ('tournament', 'friendly', 'ai', 'local')),
    round_number INTEGER DEFAULT 1 CHECK (round_number > 0),
    match_number INTEGER DEFAULT 1 CHECK (match_number > 0),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'abandoned', 'cancelled')),
    game_data JSONB DEFAULT '{}',
    duration_seconds INTEGER CHECK (duration_seconds >= 0),
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    CHECK (player1_alias != player2_alias),
    CHECK (player1_id IS NULL OR player2_id IS NULL OR player1_id != player2_id),
    CHECK (started_at IS NULL OR started_at >= created_at),
    CHECK (completed_at IS NULL OR completed_at >= started_at),
    CHECK (winner_id IS NULL OR winner_id IN (player1_id, player2_id)),
    CHECK (
        status != 'completed' 
        OR winner_id IS NOT NULL 
        OR (winner_alias IS NOT NULL AND LENGTH(TRIM(winner_alias)) > 0)
    )
);

-- User statistics
CREATE TABLE user_stats (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    total_matches INTEGER DEFAULT 0 CHECK (total_matches >= 0),
    wins INTEGER DEFAULT 0 CHECK (wins >= 0),
    losses INTEGER DEFAULT 0 CHECK (losses >= 0),
    draws INTEGER DEFAULT 0 CHECK (draws >= 0),
    tournaments_played INTEGER DEFAULT 0 CHECK (tournaments_played >= 0),
    tournaments_won INTEGER DEFAULT 0 CHECK (tournaments_won >= 0),
    total_score INTEGER DEFAULT 0 CHECK (total_score >= 0),
    total_score_against INTEGER DEFAULT 0 CHECK (total_score_against >= 0),
    longest_win_streak INTEGER DEFAULT 0 CHECK (longest_win_streak >= 0),
    current_win_streak INTEGER DEFAULT 0 CHECK (current_win_streak >= 0),
    average_match_duration DECIMAL(10,2) DEFAULT 0 CHECK (average_match_duration >= 0),
    last_match_at TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    CHECK (wins + losses + draws = total_matches)
);

-- Match history (personal record for each user)
CREATE TABLE match_history (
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

-- Game sessions (for WebSocket tracking)
CREATE TABLE game_sessions (
    id SERIAL PRIMARY KEY,
    room_id VARCHAR(100) UNIQUE NOT NULL,
    match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE,
    player1_id INTEGER REFERENCES users(id),
    player2_id INTEGER REFERENCES users(id),
    player1_connected BOOLEAN DEFAULT false,
    player2_connected BOOLEAN DEFAULT false,
    game_state JSONB DEFAULT '{}',
    connection_quality JSONB DEFAULT '{}',
    last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    closed_at TIMESTAMP,

    -- Constraints
    CHECK (room_id ~ '^[A-Za-z0-9_-]+$'),
    CHECK (player1_id IS NULL OR player2_id IS NULL OR player1_id != player2_id)
);

-- Match events (for detailed game logging)
CREATE TABLE match_events (
    id SERIAL PRIMARY KEY,
    match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL,
    event_data JSONB DEFAULT '{}',
    player_id INTEGER REFERENCES users(id),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    game_time INTEGER,

    -- Constraints
    CHECK (event_type IN ('match_start', 'match_end', 'score', 'pause', 'resume', 'disconnect', 'reconnect', 'input', 'collision'))
);

-- OAuth state management
CREATE TABLE oauth_states (
    id SERIAL PRIMARY KEY,
    state VARCHAR(32) UNIQUE NOT NULL,
    data JSONB DEFAULT '{}',
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit log for security events
CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id INTEGER,
    ip_address INET,
    user_agent TEXT,
    success BOOLEAN DEFAULT true,
    error_message TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Chat messages for 1-to-1 communication
CREATE TABLE chat_messages (
    id SERIAL PRIMARY KEY,
    sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT different_users CHECK (sender_id != receiver_id),
    CONSTRAINT message_not_empty CHECK (LENGTH(TRIM(message)) > 0)
);


-- Indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_display_name ON users(display_name);
CREATE INDEX idx_users_oauth ON users(oauth_provider, oauth_id);
CREATE INDEX idx_users_online ON users(is_online) WHERE is_online = true;

CREATE INDEX idx_friendships_requester ON friendships(requester_id);
CREATE INDEX idx_friendships_addressee ON friendships(addressee_id);
CREATE INDEX idx_friendships_status ON friendships(status);

CREATE INDEX idx_tournaments_status ON tournaments(status);
CREATE INDEX idx_tournaments_created_at ON tournaments(created_at);

CREATE INDEX idx_tournament_participants_tournament ON tournament_participants(tournament_id);
CREATE INDEX idx_tournament_participants_user ON tournament_participants(user_id);

CREATE INDEX idx_matches_tournament ON matches(tournament_id);
CREATE INDEX idx_matches_players ON matches(player1_id, player2_id);
CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_matches_created_at ON matches(created_at);
CREATE INDEX idx_matches_winner ON matches(winner_id);

CREATE INDEX idx_match_history_user ON match_history(user_id);
CREATE INDEX idx_match_history_played_at ON match_history(played_at DESC);
CREATE INDEX idx_match_history_tournament ON match_history(tournament_id);
CREATE INDEX idx_match_history_opponent ON match_history(opponent_id);
CREATE INDEX idx_match_history_result ON match_history(result);

CREATE INDEX idx_game_sessions_room ON game_sessions(room_id);
CREATE INDEX idx_game_sessions_match ON game_sessions(match_id);
CREATE INDEX idx_game_sessions_activity ON game_sessions(last_activity);

CREATE INDEX idx_match_events_match ON match_events(match_id);
CREATE INDEX idx_match_events_type ON match_events(event_type);
CREATE INDEX idx_match_events_timestamp ON match_events(timestamp);

CREATE INDEX idx_oauth_states_state ON oauth_states(state);
CREATE INDEX idx_oauth_states_expires ON oauth_states(expires_at);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

CREATE INDEX idx_chat_messages_sender ON chat_messages(sender_id);
CREATE INDEX idx_chat_messages_receiver ON chat_messages(receiver_id);
CREATE INDEX idx_chat_messages_conversation ON chat_messages(sender_id, receiver_id, created_at DESC);
CREATE INDEX idx_chat_messages_unread ON chat_messages(receiver_id, is_read) WHERE is_read = false;

-- Functions for automatic timestamp updates
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_friendships_updated_at BEFORE UPDATE ON friendships
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_stats_updated_at BEFORE UPDATE ON user_stats
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_oauth_states_updated_at BEFORE UPDATE ON oauth_states
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to update user statistics
CREATE OR REPLACE FUNCTION update_user_stats()
RETURNS TRIGGER AS $$
BEGIN
    -- Update stats for both players when match is completed
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        -- Update winner stats
        IF NEW.winner_id IS NOT NULL THEN
            INSERT INTO user_stats (user_id, total_matches, wins, total_score, total_score_against, last_match_at)
            VALUES (NEW.winner_id, 1, 1,
                   CASE WHEN NEW.winner_id = NEW.player1_id THEN NEW.player1_score ELSE NEW.player2_score END,
                   CASE WHEN NEW.winner_id = NEW.player1_id THEN NEW.player2_score ELSE NEW.player1_score END,
                   NEW.completed_at)
            ON CONFLICT (user_id) DO UPDATE SET
                total_matches = user_stats.total_matches + 1,
                wins = user_stats.wins + 1,
                total_score = user_stats.total_score + CASE WHEN NEW.winner_id = NEW.player1_id THEN NEW.player1_score ELSE NEW.player2_score END,
                total_score_against = user_stats.total_score_against + CASE WHEN NEW.winner_id = NEW.player1_id THEN NEW.player2_score ELSE NEW.player1_score END,
                current_win_streak = user_stats.current_win_streak + 1,
                longest_win_streak = GREATEST(user_stats.longest_win_streak, user_stats.current_win_streak + 1),
                last_match_at = NEW.completed_at;
        END IF;

        -- Update loser stats
        IF NEW.player1_id IS NOT NULL AND NEW.player1_id != NEW.winner_id THEN
            INSERT INTO user_stats (user_id, total_matches, losses, total_score, total_score_against, last_match_at)
            VALUES (NEW.player1_id, 1, 1, NEW.player1_score, NEW.player2_score, NEW.completed_at)
            ON CONFLICT (user_id) DO UPDATE SET
                total_matches = user_stats.total_matches + 1,
                losses = user_stats.losses + 1,
                total_score = user_stats.total_score + NEW.player1_score,
                total_score_against = user_stats.total_score_against + NEW.player2_score,
                current_win_streak = 0,
                last_match_at = NEW.completed_at;
        END IF;

        IF NEW.player2_id IS NOT NULL AND NEW.player2_id != NEW.winner_id THEN
            INSERT INTO user_stats (user_id, total_matches, losses, total_score, total_score_against, last_match_at)
            VALUES (NEW.player2_id, 1, 1, NEW.player2_score, NEW.player1_score, NEW.completed_at)
            ON CONFLICT (user_id) DO UPDATE SET
                total_matches = user_stats.total_matches + 1,
                losses = user_stats.losses + 1,
                total_score = user_stats.total_score + NEW.player2_score,
                total_score_against = user_stats.total_score_against + NEW.player1_score,
                current_win_streak = 0,
                last_match_at = NEW.completed_at;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for automatic stats update
CREATE TRIGGER update_match_stats AFTER UPDATE ON matches
    FOR EACH ROW EXECUTE FUNCTION update_user_stats();

-- Function to clean up old game sessions
CREATE OR REPLACE FUNCTION cleanup_old_sessions()
RETURNS void AS $$
BEGIN
    DELETE FROM game_sessions
    WHERE last_activity < NOW() - INTERVAL '1 hour'
    AND closed_at IS NULL;
END;
$$ language 'plpgsql';

-- Initial data
INSERT INTO tournaments (name, status, max_participants) VALUES
('Default Tournament', 'open', 16);
