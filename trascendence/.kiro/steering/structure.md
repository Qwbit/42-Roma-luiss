# Repository Structure & Services

## Monorepo Layout

```
ft-transcendence/
├── docker-compose.yml              # Orchestrazione completa con singolo comando
├── .env.example                    # Template variabili ambiente
├── Makefile                        # Comandi di build e deploy
├── README.md                       # Documentazione operativa
├── frontend/                       # SPA TypeScript + Canvas Pong
│   ├── src/
│   │   ├── components/             # UI components riusabili
│   │   ├── views/                  # Home, Login, Tournament, Play, Profile
│   │   ├── services/               # API clients, WebSocket manager
│   │   ├── store/                  # State management (auth, game)
│   │   ├── router/                 # Client-side routing (Back/Forward)
│   │   ├── game/                   # Canvas Pong engine, input handling
│   │   └── utils/                  # Helpers, validazioni client-side
│   ├── public/                     # Assets statici, default avatars
│   ├── Dockerfile
│   └── package.json
├── gateway/                        # API Gateway / BFF + WSS proxy
│   ├── src/
│   │   ├── routes/                 # Route forwarding logic
│   │   ├── middleware/             # Auth, rate limiting, CORS
│   │   ├── websocket/              # WSS proxy per game rooms
│   │   └── health/                 # Health checks
│   ├── Dockerfile
│   └── package.json
├── backend/
│   ├── auth-svc/                   # Autenticazione e OAuth2/PKCE
│   │   ├── src/
│   │   │   ├── routes/             # /auth/register, /login, /oauth/*
│   │   │   ├── services/           # Hash password, OAuth flow
│   │   │   ├── models/             # User schema, validazioni
│   │   │   └── middleware/         # JWT validation, input sanitization
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── users-svc/                  # Profili, avatar, friends, stats
│   │   ├── src/
│   │   │   ├── routes/             # /users/profile, /avatar, /friends, /stats
│   │   │   ├── services/           # Avatar upload, friend management
│   │   │   ├── models/             # Profile, Friends, Stats schemas
│   │   │   └── storage/            # Avatar file handling
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── matchmaking-svc/            # Tornei e matchmaking
│   │   ├── src/
│   │   │   ├── routes/             # /tournament/*, /matchmaking/*
│   │   │   ├── services/           # Bracket logic, match scheduling
│   │   │   ├── models/             # Tournament, Match schemas
│   │   │   └── algorithms/         # Tournament bracket generation
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── game-svc/                   # WebSocket rooms, physics, sync
│   │   ├── src/
│   │   │   ├── websocket/          # WSS handlers, room management
│   │   │   ├── game/               # Pong physics, collision detection
│   │   │   ├── sync/               # State synchronization, lag handling
│   │   │   └── models/             # Game state, match results
│   │   ├── Dockerfile
│   │   └── package.json
│   └── ai-svc/                     # AI opponent (1s refresh, no A*)
│       ├── src/
│       │   ├── ai/                 # AI decision engine
│       │   ├── simulation/         # Input simulation, prediction
│       │   ├── strategies/         # AI behavior patterns
│       │   └── models/             # AI state, game snapshot
│       ├── Dockerfile
│       └── package.json
├── infrastructure/
│   ├── reverse-proxy/              # Nginx + ModSecurity + OWASP CRS
│   │   ├── nginx.conf              # SSL termination, routing
│   │   ├── modsecurity.conf        # WAF configuration
│   │   ├── crs/                    # OWASP Core Rule Set
│   │   ├── ssl/                    # Certificati dev (autosigned)
│   │   └── Dockerfile
│   ├── vault/                      # HashiCorp Vault per secrets
│   │   ├── config/                 # Vault policies, init scripts
│   │   ├── scripts/                # Bootstrap secrets, dev setup
│   │   └── Dockerfile
│   └── elk/                        # Elasticsearch, Logstash, Kibana
│       ├── elasticsearch/
│       │   ├── config/             # ES configuration, mappings
│       │   └── Dockerfile
│       ├── logstash/
│       │   ├── pipeline/           # Log processing pipelines
│       │   ├── patterns/           # Grok patterns
│       │   └── Dockerfile
│       └── kibana/
│           ├── config/             # Kibana settings
│           ├── dashboards/         # Pre-built dashboards
│           └── Dockerfile
└── db/                             # Database schema e migrazioni
    ├── migrations/                 # SQL migration files
    ├── seeds/                      # Dati di test
    └── init.sql                    # Schema iniziale

```

## Docker Networks & Volumes

### Networks
- `frontend-net`: Frontend ↔ Gateway (external)
- `backend-net`: Microservices interni (internal)
- `db-net`: Database access (internal)
- `elk-net`: Logging infrastructure (internal)
- `vault-net`: Secrets management (internal)

### Persistent Volumes
- `postgres-data`: Database persistence
- `elasticsearch-data`: Log storage
- `vault-data`: Secrets storage (dev mode)
- `avatars-storage`: User avatars

### Cluster Rootless Compatibility
- **Runtime location**: `/goinfre` o `/sgoinfre`
- **No bind-mount**: Tutti i volumi sono interni ai container
- **Strategie alternative**:
  - Rebuild container dopo modifiche
  - Immagini con UID root unico
  - Volume mounting interno con sync scripts
