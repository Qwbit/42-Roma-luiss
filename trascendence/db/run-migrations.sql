-- Run all migrations in order
-- This file is executed after init.sql

\echo '========================================='
\echo 'Running database migrations...'
\echo '========================================='

-- Migration 001: Add user roles (CRITICAL - creates admin user)
\echo '➜ Running migration 001_add_user_roles.sql...'
\i /docker-entrypoint-initdb.d/migrations/001_add_user_roles.sql
\echo '✓ User roles and admin account created'

-- Migration 002: Add game mode to tournaments
\echo '➜ Running migration 001_add_game_mode_to_tournaments.sql...'
\i /docker-entrypoint-initdb.d/migrations/001_add_game_mode_to_tournaments.sql
\echo '✓ Tournament game modes added'

-- Migration 003: Add match history table (first version)
\echo '➜ Running migration 002_add_match_history_table.sql...'
\i /docker-entrypoint-initdb.d/migrations/002_add_match_history_table.sql
\echo '✓ Match history table created'

-- Migration 004: Fix match constraints
\echo '➜ Running migration 003_fix_match_constraints.sql...'
\i /docker-entrypoint-initdb.d/migrations/003_fix_match_constraints.sql
\echo '✓ Match constraints fixed'

-- Migration 005: Add match history table (enhanced version)
\echo '➜ Running migration 004_add_match_history_table.sql...'
\i /docker-entrypoint-initdb.d/migrations/004_add_match_history_table.sql
\echo '✓ Match history table enhanced'

-- Migration 006: Allow alias-only winners for completed matches
\echo '➜ Running migration 005_allow_alias_winner.sql...'
\i /docker-entrypoint-initdb.d/migrations/005_allow_alias_winner.sql
\echo '✓ Winner constraint updated for local/online parity'

\echo '========================================='
\echo '✅ All migrations completed successfully!'
\echo '========================================='
\echo ''
\echo '👤 Admin credentials:'
\echo '   Email: admin@pong.com'
\echo '   Password: admin123'
\echo ''
