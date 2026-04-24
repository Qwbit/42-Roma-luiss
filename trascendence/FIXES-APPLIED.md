# Remote Game Statistics Fix - Applied Changes

## Issue
Remote game statistics were not being saved after matches between two players. The match would complete but user stats (wins, losses, total matches) were not updating.

## Root Causes Identified

### 1. Missing User ID in WebSocket Connection
- **Problem**: Game service was receiving WebSocket connection IDs instead of actual database user IDs
- **Impact**: Could not save match results to correct user records

### 2. Database Trigger Not Created
- **Problem**: Migration 004 had syntax error in function definition (`$` instead of `$$`)
- **Impact**: Trigger to auto-update user_stats from match_history was never created

### 3. Wrong Database User in Permissions
- **Problem**: Some migrations used `transcendence_user` instead of `ft_transcendence_user`
- **Impact**: Permission errors when accessing tables

## Changes Applied

### 1. Gateway WebSocket Authentication (`gateway/src/index.ts`)
**Added JWT token extraction and user ID forwarding:**
```typescript
// Extract user ID from JWT token if available
let userId: string | null = null;
try {
    await (request as any).jwtVerify();
    const user = (request as any).user;
    userId = user?.userId?.toString() || null;
} catch (error) {
    // User is not authenticated, that's okay for anonymous play
}

// Pass user ID to game service via headers
const headers: any = {};
if (userId) {
    headers['x-user-id'] = userId;
}
const serverWs = new WebSocket(fullWsUrl, { headers });
```

### 2. Game Service User ID Handling (`backend/game-svc/src/index.ts`)
**Added user ID extraction and storage:**
```typescript
// Get actual user ID from headers (set by gateway from JWT)
const actualUserId = (request.headers['x-user-id'] as string) || null;

// Store in player object
player = {
    id: playerId,
    name: playerName || `Player ${playerIndex}`,
    connection,
    index: playerIndex,
    ready: false,
    disconnected: false,
    userId: actualUserId // Store actual user ID for stats
};
```

**Enhanced match result saving:**
```typescript
private async saveMatchResults(room: GameRoom, winner: string, score1: number, score2: number): Promise<void> {
    // Check if both players have user IDs (registered users)
    if (!player1.userId || !player2.userId) {
        server.log.info('Skipping match result save: one or both players are not registered users');
        return;
    }

    // Use userId instead of connection ID
    const winnerUserId = winner === 'Player 1' ? player1.userId : player2.userId;
    const loserUserId = winner === 'Player 1' ? player2.userId : player1.userId;

    // Save with proper error handling
    const winnerResponse = await fetch(`${usersServiceUrl}/users/matches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            userId: winnerUserId,
            opponentId: loserUserId,
            opponentType: 'human',
            opponentAlias: loserName,
            userScore: winnerScore,
            opponentScore: loserScore,
            result: 'win',
            duration: 0,
            tournamentId: null
        })
    });

    if (!winnerResponse.ok) {
        const errorText = await winnerResponse.text();
        server.log.error(`Failed to save winner stats: ${winnerResponse.status} - ${errorText}`);
    }
}
```

### 3. Database Migration Fix (`db/migrations/004_add_match_history_table.sql`)
**Fixed function delimiter syntax:**
```sql
-- Changed from $ to $$
CREATE OR REPLACE FUNCTION update_user_stats_from_match_history()
RETURNS TRIGGER AS $$  -- Fixed: was $ before
BEGIN
    -- Function body...
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;  -- Fixed: was $ before

-- Added DROP IF EXISTS for idempotency
DROP TRIGGER IF EXISTS update_stats_on_match_insert ON match_history;
CREATE TRIGGER update_stats_on_match_insert
    AFTER INSERT ON match_history
    FOR EACH ROW
    EXECUTE FUNCTION update_user_stats_from_match_history();
```

**Fixed database user permissions:**
```sql
-- Changed from transcendence_user to ft_transcendence_user
GRANT ALL PRIVILEGES ON match_history TO ft_transcendence_user;
GRANT ALL PRIVILEGES ON SEQUENCE match_history_id_seq TO ft_transcendence_user;
```

### 4. Database Migration 002 Fix (`db/migrations/002_add_match_history_table.sql`)
**Fixed permissions:**
```sql
GRANT ALL PRIVILEGES ON match_history TO ft_transcendence_user;
GRANT ALL PRIVILEGES ON SEQUENCE match_history_id_seq TO ft_transcendence_user;
```

**Added IF NOT EXISTS to indexes:**
```sql
CREATE INDEX IF NOT EXISTS idx_match_history_user ON match_history(user_id);
CREATE INDEX IF NOT EXISTS idx_match_history_played_at ON match_history(played_at DESC);
-- etc...
```

## How It Works Now

### Flow for Remote Game Statistics:

1. **Player Connects**:
   - Frontend sends JWT token with WebSocket connection
   - Gateway extracts user ID from JWT
   - Gateway forwards user ID to game service via `x-user-id` header

2. **Game Plays**:
   - Game service stores both connection ID and user ID for each player
   - Game physics runs server-side

3. **Game Ends**:
   - Game service checks if both players have user IDs
   - If yes, calls users service to save match results
   - Sends two POST requests (one for winner, one for loser)

4. **Stats Update**:
   - Users service inserts records into `match_history` table
   - Database trigger automatically fires
   - Trigger updates `user_stats` table with:
     - Total matches count
     - Wins/losses/draws
     - Win streaks
     - Total scores
     - Last match timestamp

## Testing

To verify the fix works:

1. **Clean install**:
   ```bash
   make clean
   make first-run-ubuntu
   ```

2. **Play a remote game**:
   - Register two users
   - Create a game room
   - Play until someone wins (11 points)

3. **Check statistics**:
   ```bash
   # Check match history
   docker exec ft-transcendence-db psql -U ft_transcendence_user -d ft_transcendence \
     -c "SELECT * FROM match_history ORDER BY played_at DESC LIMIT 5;"

   # Check user stats
   docker exec ft-transcendence-db psql -U ft_transcendence_user -d ft_transcendence \
     -c "SELECT us.*, u.display_name FROM user_stats us JOIN users u ON us.user_id = u.id;"
   ```

4. **View in UI**:
   - Go to Profile page
   - Stats should show updated wins/losses/total matches
   - Match history should show recent games

## Files Modified

1. `gateway/src/index.ts` - WebSocket JWT extraction and user ID forwarding
2. `backend/game-svc/src/index.ts` - User ID storage and match result saving
3. `db/migrations/002_add_match_history_table.sql` - Fixed permissions and indexes
4. `db/migrations/004_add_match_history_table.sql` - Fixed trigger syntax and permissions

## Compatibility

- ✅ Works with registered users (JWT authenticated)
- ✅ Works with anonymous users (stats not saved, as expected)
- ✅ Works with tournament matches
- ✅ Works with friendly matches
- ✅ Idempotent migrations (can run multiple times safely)
- ✅ Clean install from scratch works correctly

## Notes

- Anonymous players (not logged in) will not have stats saved - this is intentional
- Both players must be registered and authenticated for stats to save
- The trigger automatically maintains win streaks and calculates win rates
- Match history is saved from both players' perspectives

