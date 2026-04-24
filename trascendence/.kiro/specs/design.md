# Architettura Tecnica e Flussi

## Architettura Microservizi

### Diagramma Architetturale
```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │  Reverse Proxy   │    │   ELK Stack     │
│   (SPA TS)      │◄──►│ Nginx+ModSec+CRS│◄──►│ E+L+K Logging   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                        │                        │
         │                        ▼                        │
         │              ┌──────────────────┐               │
         └─────────────►│   API Gateway    │◄──────────────┘
                        │   (Fastify)      │
                        └──────────────────┘
                                 │
                    ┌────────────┼────────────┐
                    │            │            │
            ┌───────▼──────┐ ┌───▼────┐ ┌────▼─────┐
            │  Auth-svc    │ │Users-svc│ │Match-svc │
            │ (Fastify)    │ │(Fastify)│ │(Fastify) │
            └──────────────┘ └─────────┘ └──────────┘
                    │            │            │
            ┌───────▼──────┐ ┌───▼────┐ ┌────▼─────┐
            │  Game-svc    │ │ AI-svc │ │PostgreSQL│
            │ (WSS+Fastify)│ │(Fastify)│ │Database  │
            └──────────────┘ └────────┘ └──────────┘
                    │                           │
            ┌───────▼──────┐           ┌────────▼─────┐
            │ HashiCorp    │           │    Redis     │
            │   Vault      │           │  (Optional)  │
            └──────────────┘           └──────────────┘
```

## Modello Dati (PostgreSQL)

### Schema Database
```sql
-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    display_name VARCHAR(50) UNIQUE NOT NULL,
    avatar_url VARCHAR(500),
    oauth_provider VARCHAR(50),
    oauth_id VARCHAR(255),
    is_online BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Friends relationships
CREATE TABLE friendships (
    id SERIAL PRIMARY KEY,
    requester_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    addressee_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'pending', -- pending, accepted, declined
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(requester_id, addressee_id)
);

-- Tournaments
CREATE TABLE tournaments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    status VARCHAR(20) DEFAULT 'open', -- open, in_progress, completed
    max_participants INTEGER DEFAULT 16,
    current_participants INTEGER DEFAULT 0,
    bracket_data JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP
);

-- Tournament participants
CREATE TABLE tournament_participants (
    id SERIAL PRIMARY KEY,
    tournament_id INTEGER REFERENCES tournaments(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    alias VARCHAR(50) NOT NULL,
    position INTEGER,
    eliminated_at TIMESTAMP,
    UNIQUE(tournament_id, user_id),
    UNIQUE(tournament_id, alias)
);

-- Matches
CREATE TABLE matches (
    id SERIAL PRIMARY KEY,
    tournament_id INTEGER REFERENCES tournaments(id) ON DELETE CASCADE,
    player1_id INTEGER REFERENCES users(id),
    player2_id INTEGER REFERENCES users(id),
    player1_alias VARCHAR(50),
    player2_alias VARCHAR(50),
    player1_score INTEGER DEFAULT 0,
    player2_score INTEGER DEFAULT 0,
    winner_id INTEGER REFERENCES users(id),
    match_type VARCHAR(20) DEFAULT 'tournament', -- tournament, friendly, ai
    status VARCHAR(20) DEFAULT 'pending', -- pending, in_progress, completed, abandoned
    game_data JSONB,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User statistics
CREATE TABLE user_stats (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    total_matches INTEGER DEFAULT 0,
    wins INTEGER DEFAULT 0,
    losses INTEGER DEFAULT 0,
    tournaments_played INTEGER DEFAULT 0,
    tournaments_won INTEGER DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Game sessions (for WebSocket tracking)
CREATE TABLE game_sessions (
    id SERIAL PRIMARY KEY,
    match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE,
    room_id VARCHAR(100) UNIQUE NOT NULL,
    player1_connected BOOLEAN DEFAULT false,
    player2_connected BOOLEAN DEFAULT false,
    game_state JSONB,
    last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Contratti API

### Auth Service (auth-svc)
```typescript
// POST /auth/register
interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
}

interface RegisterResponse {
  success: boolean;
  user: {
    id: number;
    email: string;
    displayName: string;
  };
  token?: string;
}

// POST /auth/login
interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  success: boolean;
  user: UserProfile;
  token: string;
}

// GET /auth/oauth/url?provider=github
interface OAuthUrlResponse {
  authUrl: string;
  state: string;
}

// GET /auth/oauth/callback?code=...&state=...
interface OAuthCallbackResponse {
  success: boolean;
  user: UserProfile;
  token: string;
}
```

### Users Service (users-svc)
```typescript
// GET /users/profile
interface UserProfile {
  id: number;
  email: string;
  displayName: string;
  avatarUrl?: string;
  isOnline: boolean;
  stats: UserStats;
}

// PUT /users/profile
interface UpdateProfileRequest {
  displayName?: string;
  avatarUrl?: string;
}

// POST /users/avatar (multipart/form-data)
interface AvatarUploadResponse {
  success: boolean;
  avatarUrl: string;
}

// GET /users/friends
interface FriendsResponse {
  friends: Friend[];
  pendingRequests: FriendRequest[];
  sentRequests: FriendRequest[];
}

// POST /users/friends
interface AddFriendRequest {
  displayName: string;
}

// GET /users/stats
interface UserStats {
  totalMatches: number;
  wins: number;
  losses: number;
  winRate: number;
  tournamentsPlayed: number;
  tournamentsWon: number;
}

// GET /users/match-history
interface MatchHistoryResponse {
  matches: MatchRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}
```

### Matchmaking Service (matchmaking-svc)
```typescript
// POST /tournament/join
interface JoinTournamentRequest {
  alias: string;
  tournamentId?: number;
}

interface JoinTournamentResponse {
  success: boolean;
  tournament: Tournament;
  participant: TournamentParticipant;
}

// GET /tournament/bracket/:tournamentId
interface TournamentBracket {
  tournament: Tournament;
  participants: TournamentParticipant[];
  matches: Match[];
  currentRound: number;
  nextMatch?: Match;
}

// GET /game/announce-next
interface NextMatchAnnouncement {
  match: Match;
  timeToStart: number; // seconds
  instructions: string;
}

// POST /matchmaking/create-room
interface CreateRoomRequest {
  matchId: number;
  gameType: 'local' | 'remote' | 'ai';
}

interface CreateRoomResponse {
  roomId: string;
  wsUrl: string;
}
```

### Game Service WebSocket Protocol
```typescript
// Client → Server messages
interface JoinRoomMessage {
  type: 'join';
  roomId: string;
  playerId: number;
  playerAlias: string;
}

interface PlayerInputMessage {
  type: 'input';
  action: 'up' | 'down' | 'stop';
  timestamp: number;
}

interface PingMessage {
  type: 'ping';
  timestamp: number;
}

// Server → Client messages
interface GameStateMessage {
  type: 'gameState';
  state: {
    ball: { x: number; y: number; vx: number; vy: number };
    paddle1: { y: number };
    paddle2: { y: number };
    score: { player1: number; player2: number };
  };
  timestamp: number;
}

interface MatchResultMessage {
  type: 'matchResult';
  winner: string;
  finalScore: { player1: number; player2: number };
  matchId: number;
}

interface ErrorMessage {
  type: 'error';
  message: string;
  code: string;
}
```

## Flussi di Sistema

### 1. Flusso OAuth2/PKCE
```
1. Client → GET /auth/oauth/url?provider=github
2. Auth-svc → Generate state, PKCE challenge
3. Auth-svc → Return GitHub authorization URL
4. Client → Redirect to GitHub
5. User → Authorize on GitHub
6. GitHub → Redirect to callback with code
7. Client → GET /auth/oauth/callback?code=...&state=...
8. Auth-svc → Verify state, exchange code for token
9. Auth-svc → Fetch user info from GitHub
10. Auth-svc → Create/update user in database
11. Auth-svc → Generate JWT token
12. Auth-svc → Return user profile + token
```

### 2. Flusso Remote Game
```
1. Matchmaking → Create match and room
2. Player1 → Connect to WebSocket room
3. Game-svc → Send room state to Player1
4. Player2 → Connect to WebSocket room
5. Game-svc → Send full game state to both players
6. Game-svc → Start game loop (60 FPS)
7. Players → Send input messages
8. Game-svc → Update game state, broadcast to players
9. Game-svc → Handle disconnections with pause/resume
10. Game-svc → Detect game end, save results
11. Game-svc → Update tournament bracket
12. Game-svc → Close room
```

### 3. Flusso AI Opponent
```
1. Player → Request AI match
2. Matchmaking → Create AI match
3. AI-svc → Join game room as second player
4. Game-svc → Start game with Player vs AI
5. AI-svc → Receive game state every 1 second
6. AI-svc → Analyze ball position and trajectory
7. AI-svc → Predict ball movement (no A*)
8. AI-svc → Send simulated keyboard input
9. Game-svc → Process AI input like human input
10. Game-svc → Continue until match completion
```

## Sicurezza Applicativa

### Autenticazione e Autorizzazione
```typescript
// JWT Token Structure
interface JWTPayload {
  userId: number;
  email: string;
  displayName: string;
  iat: number;
  exp: number;
}

// Middleware di autenticazione
async function authenticateToken(request: FastifyRequest) {
  const token = request.headers.authorization?.replace('Bearer ', '');
  if (!token) throw new Error('Token required');

  const payload = jwt.verify(token, JWT_SECRET) as JWTPayload;
  request.user = payload;
}
```

### Input Validation
```typescript
// Joi schemas per validazione
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).required(),
  displayName: Joi.string().alphanum().min(3).max(30).required()
});

const aliasSchema = Joi.object({
  alias: Joi.string().alphanum().min(2).max(20).required()
});
```

### Rate Limiting
```typescript
// Configurazione rate limiting
const rateLimitConfig = {
  max: 100, // requests
  timeWindow: '1 minute',
  keyGenerator: (req) => req.ip,
  errorResponseBuilder: (req, context) => ({
    code: 429,
    error: 'Too Many Requests',
    message: `Rate limit exceeded, retry in ${context.ttl}ms`
  })
};
```

### WAF/ModSecurity Configuration
```apache
# ModSecurity Core Rules
SecRuleEngine On
SecRequestBodyAccess On
SecResponseBodyAccess Off

# OWASP CRS
Include /etc/modsecurity/crs/crs-setup.conf
Include /etc/modsecurity/crs/rules/*.conf

# Custom rules
SecRule ARGS "@detectSQLi" \
    "id:1001,\
    phase:2,\
    block,\
    msg:'SQL Injection Attack Detected',\
    logdata:'Matched Data: %{MATCHED_VAR} found within %{MATCHED_VAR_NAME}'"

SecRule ARGS "@detectXSS" \
    "id:1002,\
    phase:2,\
    block,\
    msg:'XSS Attack Detected',\
    logdata:'Matched Data: %{MATCHED_VAR} found within %{MATCHED_VAR_NAME}'"
```

## Logging e Observability

### Formato Log JSON
```typescript
interface LogEntry {
  timestamp: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  service: string;
  userId?: number;
  matchId?: number;
  roomId?: string;
  event: string;
  message: string;
  metadata?: Record<string, any>;
  requestId?: string;
  ip?: string;
  userAgent?: string;
}
```

### Logstash Pipeline
```ruby
input {
  beats {
    port => 5044
  }
  http {
    port => 8080
  }
}

filter {
  if [fields][service] {
    mutate {
      add_field => { "service" => "%{[fields][service]}" }
    }
  }

  json {
    source => "message"
  }

  date {
    match => [ "timestamp", "ISO8601" ]
  }
}

output {
  elasticsearch {
    hosts => ["elasticsearch:9200"]
    index => "ft-transcendence-%{+YYYY.MM.dd}"
  }
}
```

### Kibana Dashboards
- **Authentication Dashboard**: Login attempts, OAuth flows, failed authentications
- **Game Performance**: Match duration, WebSocket latency, disconnection rates
- **Security Dashboard**: WAF blocks, suspicious activities, rate limit hits
- **System Health**: Service uptime, response times, error rates

## Performance e Scalabilità

### Database Optimization
```sql
-- Indexes per performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_display_name ON users(display_name);
CREATE INDEX idx_friendships_users ON friendships(requester_id, addressee_id);
CREATE INDEX idx_matches_tournament ON matches(tournament_id);
CREATE INDEX idx_matches_players ON matches(player1_id, player2_id);
CREATE INDEX idx_tournament_participants ON tournament_participants(tournament_id, user_id);
```

### Connection Pooling
```typescript
// PostgreSQL connection pool
const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 20, // maximum number of clients
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

### WebSocket Scaling
```typescript
// Redis adapter per WebSocket scaling
const redisAdapter = require('socket.io-redis');
io.adapter(redisAdapter({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT
}));
```
