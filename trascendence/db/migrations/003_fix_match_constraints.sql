-- Fix match constraints to support local/AI tournaments without user IDs
-- Migration 003: Fix match constraints

-- Drop old constraints
ALTER TABLE matches DROP CONSTRAINT IF EXISTS matches_check5;
ALTER TABLE matches DROP CONSTRAINT IF EXISTS matches_check6;

-- Add new constraints that handle NULL player IDs
-- Winner ID must be NULL or match one of the player IDs (only if player IDs are not NULL)
ALTER TABLE matches ADD CONSTRAINT matches_winner_id_check 
    CHECK (
        winner_id IS NULL 
        OR (player1_id IS NOT NULL AND player2_id IS NOT NULL AND winner_id IN (player1_id, player2_id))
    );

-- Completed matches must have a winner_alias (not necessarily winner_id for local/AI games)
ALTER TABLE matches ADD CONSTRAINT matches_completed_winner_check 
    CHECK (status != 'completed' OR winner_alias IS NOT NULL);
