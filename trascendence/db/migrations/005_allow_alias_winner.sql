-- Migration 005: Allow alias-only winners for completed matches
-- Ensures local tournaments (alias-based) and online tournaments (user-based) both pass constraints

BEGIN;

-- Remove previous completion constraint variants if present
ALTER TABLE matches DROP CONSTRAINT IF EXISTS matches_completed_winner_check;
ALTER TABLE matches DROP CONSTRAINT IF EXISTS matches_check5;

-- New constraint: completed matches must have either a winner_id or a non-empty winner_alias
ALTER TABLE matches ADD CONSTRAINT matches_completed_winner_check
	CHECK (
		status != 'completed'
		OR winner_id IS NOT NULL
		OR (winner_alias IS NOT NULL AND LENGTH(TRIM(winner_alias)) > 0)
	);

COMMIT;
