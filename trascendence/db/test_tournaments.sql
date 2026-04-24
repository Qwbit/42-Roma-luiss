-- Test Tournament System
-- Quick verification queries

-- Check tournaments table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'tournaments'
ORDER BY ordinal_position;

-- Check tournament_participants table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'tournament_participants'
ORDER BY ordinal_position;

-- List all tournaments with participant count
SELECT 
    t.id,
    t.name,
    t.status,
    t.current_participants,
    t.max_participants,
    t.created_by,
    u.display_name as created_by_name,
    t.created_at
FROM tournaments t
LEFT JOIN users u ON t.created_by = u.id
ORDER BY t.created_at DESC;

-- List all tournament participants
SELECT 
    tp.id,
    tp.tournament_id,
    t.name as tournament_name,
    tp.user_id,
    u.display_name as user_name,
    tp.alias,
    tp.created_at
FROM tournament_participants tp
JOIN tournaments t ON tp.tournament_id = t.id
LEFT JOIN users u ON tp.user_id = u.id
ORDER BY tp.tournament_id, tp.created_at;

-- Test: Create a sample tournament
INSERT INTO tournaments (name, max_participants, created_by, status)
VALUES ('Test Tournament', 8, 1, 'open')
RETURNING *;

-- Test: Add participant to tournament (replace tournament_id with actual ID)
-- INSERT INTO tournament_participants (tournament_id, user_id, alias)
-- VALUES (1, 1, 'TestPlayer')
-- RETURNING *;

-- Cleanup test data (uncomment to clean)
-- DELETE FROM tournaments WHERE name = 'Test Tournament';
