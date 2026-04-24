-- Generate sample data for testing
-- This script creates sample users, matches, and statistics

-- Insert sample users (if they don't exist)
INSERT INTO users (email, password_hash, display_name, is_active, created_at, updated_at)
VALUES
  ('alice@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VjPoyNdO2', 'Alice_Player', true, NOW() - INTERVAL '30 days', NOW()),
  ('bob@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VjPoyNdO2', 'Bob_Gamer', true, NOW() - INTERVAL '25 days', NOW()),
  ('charlie@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VjPoyNdO2', 'Charlie_Pro', true, NOW() - INTERVAL '20 days', NOW()),
  ('diana@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VjPoyNdO2', 'Diana_Champion', true, NOW() - INTERVAL '15 days', NOW()),
  ('eve@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VjPoyNdO2', 'Eve_Master', true, NOW() - INTERVAL '10 days', NOW())
ON CONFLICT (email) DO NOTHING;

-- Get user IDs for sample data
DO $$
DECLARE
    alice_id INTEGER;
    bob_id INTEGER;
    charlie_id INTEGER;
    diana_id INTEGER;
    eve_id INTEGER;
BEGIN
    SELECT id INTO alice_id FROM users WHERE email = 'alice@example.com';
    SELECT id INTO bob_id FROM users WHERE email = 'bob@example.com';
    SELECT id INTO charlie_id FROM users WHERE email = 'charlie@example.com';
    SELECT id INTO diana_id FROM users WHERE email = 'diana@example.com';
    SELECT id INTO eve_id FROM users WHERE email = 'eve@example.com';

    -- Insert sample matches
    INSERT INTO matches (player1_id, player2_id, player1_score, player2_score, winner_id, game_mode, duration_seconds, played_at)
    VALUES
      -- Alice vs Bob matches
      (alice_id, bob_id, 11, 8, alice_id, 'local', 180, NOW() - INTERVAL '5 days'),
      (alice_id, bob_id, 7, 11, bob_id, 'local', 220, NOW() - INTERVAL '4 days'),
      (alice_id, bob_id, 11, 9, alice_id, 'remote', 195, NOW() - INTERVAL '3 days'),

      -- Charlie vs Diana matches
      (charlie_id, diana_id, 11, 6, charlie_id, 'local', 165, NOW() - INTERVAL '6 days'),
      (charlie_id, diana_id, 9, 11, diana_id, 'remote', 240, NOW() - INTERVAL '2 days'),

      -- Eve vs Alice matches
      (eve_id, alice_id, 11, 4, eve_id, 'local', 150, NOW() - INTERVAL '7 days'),
      (eve_id, alice_id, 8, 11, alice_id, 'remote', 210, NOW() - INTERVAL '1 day'),

      -- Bob vs Charlie matches
      (bob_id, charlie_id, 11, 7, bob_id, 'local', 175, NOW() - INTERVAL '8 days'),
      (bob_id, charlie_id, 6, 11, charlie_id, 'remote', 190, NOW() - INTERVAL '12 hours'),

      -- Diana vs Eve matches
      (diana_id, eve_id, 11, 9, diana_id, 'local', 200, NOW() - INTERVAL '9 days'),
      (diana_id, eve_id, 10, 11, eve_id, 'remote', 225, NOW() - INTERVAL '6 hours')
    ON CONFLICT DO NOTHING;

    -- Insert sample friendships
    INSERT INTO friends (user_id, friend_id, status, created_at)
    VALUES
      (alice_id, bob_id, 'accepted', NOW() - INTERVAL '20 days'),
      (bob_id, alice_id, 'accepted', NOW() - INTERVAL '20 days'),
      (alice_id, charlie_id, 'accepted', NOW() - INTERVAL '15 days'),
      (charlie_id, alice_id, 'accepted', NOW() - INTERVAL '15 days'),
      (bob_id, diana_id, 'accepted', NOW() - INTERVAL '12 days'),
      (diana_id, bob_id, 'accepted', NOW() - INTERVAL '12 days'),
      (charlie_id, eve_id, 'accepted', NOW() - INTERVAL '8 days'),
      (eve_id, charlie_id, 'accepted', NOW() - INTERVAL '8 days'),
      (diana_id, eve_id, 'pending', NOW() - INTERVAL '2 days')
    ON CONFLICT (user_id, friend_id) DO NOTHING;

    -- Create sample tournaments
    INSERT INTO tournaments (name, max_participants, status, created_by, game_mode, created_at)
    VALUES
      ('Weekly Championship', 8, 'completed', alice_id, 'local', NOW() - INTERVAL '10 days'),
      ('Friday Night Pong', 4, 'completed', bob_id, 'remote', NOW() - INTERVAL '5 days'),
      ('Weekend Warriors', 6, 'active', charlie_id, 'local', NOW() - INTERVAL '2 days')
    ON CONFLICT DO NOTHING;

END $$;

-- Update user statistics based on matches
UPDATE users SET
  updated_at = NOW(),
  last_seen = NOW() - INTERVAL '1 hour'
WHERE email IN ('alice@example.com', 'bob@example.com', 'charlie@example.com', 'diana@example.com', 'eve@example.com');

-- Create user stats if they don't exist
INSERT INTO user_stats (user_id, total_matches, wins, losses, draws, tournaments_played, tournaments_won, total_score, total_score_against, longest_win_streak, current_win_streak, average_match_duration, last_match_at, updated_at)
SELECT
  u.id,
  COALESCE(match_stats.total_matches, 0),
  COALESCE(match_stats.wins, 0),
  COALESCE(match_stats.losses, 0),
  COALESCE(match_stats.draws, 0),
  COALESCE(tournament_stats.tournaments_played, 0),
  COALESCE(tournament_stats.tournaments_won, 0),
  COALESCE(match_stats.total_score, 0),
  COALESCE(match_stats.total_score_against, 0),
  COALESCE(match_stats.longest_win_streak, 0),
  COALESCE(match_stats.current_win_streak, 0),
  COALESCE(match_stats.average_match_duration, 0),
  match_stats.last_match_at,
  NOW()
FROM users u
LEFT JOIN (
  SELECT
    player_id,
    COUNT(*) as total_matches,
    SUM(CASE WHEN is_winner THEN 1 ELSE 0 END) as wins,
    SUM(CASE WHEN is_winner = false THEN 1 ELSE 0 END) as losses,
    SUM(CASE WHEN is_winner IS NULL THEN 1 ELSE 0 END) as draws,
    SUM(player_score) as total_score,
    SUM(opponent_score) as total_score_against,
    AVG(duration_seconds) as average_match_duration,
    MAX(played_at) as last_match_at,
    -- Calculate current win streak (simplified)
    CASE
      WHEN COUNT(*) > 0 THEN GREATEST(SUM(CASE WHEN is_winner THEN 1 ELSE 0 END) - SUM(CASE WHEN is_winner = false THEN 1 ELSE 0 END), 0)
      ELSE 0
    END as current_win_streak,
    CASE
      WHEN COUNT(*) > 0 THEN GREATEST(SUM(CASE WHEN is_winner THEN 1 ELSE 0 END), 0)
      ELSE 0
    END as longest_win_streak
  FROM (
    SELECT
      player1_id as player_id,
      player1_score as player_score,
      player2_score as opponent_score,
      CASE
        WHEN winner_id = player1_id THEN true
        WHEN winner_id IS NULL THEN NULL
        ELSE false
      END as is_winner,
      duration_seconds,
      played_at
    FROM matches
    UNION ALL
    SELECT
      player2_id as player_id,
      player2_score as player_score,
      player1_score as opponent_score,
      CASE
        WHEN winner_id = player2_id THEN true
        WHEN winner_id IS NULL THEN NULL
        ELSE false
      END as is_winner,
      duration_seconds,
      played_at
    FROM matches
  ) all_matches
  GROUP BY player_id
) match_stats ON u.id = match_stats.player_id
LEFT JOIN (
  SELECT
    tp.user_id,
    COUNT(DISTINCT tp.tournament_id) as tournaments_played,
    COUNT(DISTINCT CASE WHEN t.winner_id = tp.user_id THEN tp.tournament_id END) as tournaments_won
  FROM tournament_participants tp
  LEFT JOIN tournaments t ON tp.tournament_id = t.id
  GROUP BY tp.user_id
) tournament_stats ON u.id = tournament_stats.user_id
WHERE u.email IN ('alice@example.com', 'bob@example.com', 'charlie@example.com', 'diana@example.com', 'eve@example.com')
ON CONFLICT (user_id) DO UPDATE SET
  total_matches = EXCLUDED.total_matches,
  wins = EXCLUDED.wins,
  losses = EXCLUDED.losses,
  draws = EXCLUDED.draws,
  tournaments_played = EXCLUDED.tournaments_played,
  tournaments_won = EXCLUDED.tournaments_won,
  total_score = EXCLUDED.total_score,
  total_score_against = EXCLUDED.total_score_against,
  longest_win_streak = EXCLUDED.longest_win_streak,
  current_win_streak = EXCLUDED.current_win_streak,
  average_match_duration = EXCLUDED.average_match_duration,
  last_match_at = EXCLUDED.last_match_at,
  updated_at = NOW();

-- Generate some sample log entries for ELK testing
SELECT 'Sample data generation completed!' as status;
