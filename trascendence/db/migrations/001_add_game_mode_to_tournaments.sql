-- Migration: Add game_mode to tournaments table
-- This allows tournaments to specify whether matches are local, AI, or remote

ALTER TABLE tournaments 
ADD COLUMN game_mode VARCHAR(20) DEFAULT 'local' 
CHECK (game_mode IN ('local', 'ai', 'remote'));

-- Update existing tournaments to have a default game_mode
UPDATE tournaments SET game_mode = 'local' WHERE game_mode IS NULL;

COMMENT ON COLUMN tournaments.game_mode IS 'Game mode for all matches in this tournament: local (same keyboard), ai (vs AI), or remote (multiplayer)';
