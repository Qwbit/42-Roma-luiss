# Piano di Implementazione - Task Eseguibili

## Task 1: Infrastructure & Docker Setup

### 1.1 Docker Compose & Environment
- [ ] **Genera `docker-compose.yml`** con tutti i servizi
  - Frontend (SPA Typescript)
  - Gateway (API Gateway + WSS proxy)
  - Backend microservices (auth-svc, users-svc, matchmaking-svc, game-svc, ai-svc)
  - PostgreSQL database
  - Redis (optional cache)
  - Reverse-proxy (Nginx + ModSecurity + OWASP CRS)
  - HashiCorp Vault
  - ELK stack (Elasticsearch, Logstash, Kibana)
- [ ] **Crea `.env.example`** con tutte le variabili necessarie
- [ ] **Setup reti Docker** (frontend-net, backend-net, db-net, elk-net, vault-net)
- [ ] **Configura volumi persistenti** (postgres-data, elasticsearch-data, vault-data, avatars-storage)
- [ ] **Strategia cluster rootless**: no bind-mount, runtime in `/goinfre`/`/sgoinfre`

### 1.2 Reverse Proxy & Security
- [ ] **Nginx configuration** con SSL termination e routing
- [ ] **ModSecurity + OWASP CRS** setup e configurazione hardened
- [ ] **Certificati SSL** autosigned per sviluppo
- [ ] **Security headers** (CSP, HSTS, X-Frame-Options, etc.)

**Keywords**: `Docker single-command`, `WAF ModSecurity OWASP CRS`, `compatibilità Firefox`

## Task 2: Database & Migrations

### 2.1 PostgreSQL Setup
- [ ] **Schema database** completo (users, friendships, tournaments, matches, etc.)
- [ ] **Migrazioni SQL** per setup iniziale
- [ ] **Indexes** per performance optimization
- [ ] **Seeds** per dati di test
- [ ] **Connection pooling** configuration

**Keywords**: `uniform paddle_speed`, `alias tournament`, `matchmaking`

## Task 3: HashiCorp Vault & Secrets

### 3.1 Vault Configuration
- [ ] **Vault setup** in dev mode per sviluppo
- [ ] **Policies** per accesso ai segreti
- [ ] **KV secrets engine** per credenziali
- [ ] **Script bootstrap** per inizializzazione segreti
- [ ] **Integration** con tutti i microservizi

**Keywords**: `Vault secrets`, `protezione XSS SQLi`

## Task 4: Auth Service (Fastify Node.js)

### 4.1 Authentication Core
- [ ] **Fastify setup** con middleware di sicurezza
- [ ] **User registration** con hash bcrypt (≥12 salt rounds)
- [ ] **Login sicuro** con JWT token generation
- [ ] **Input validation** rigorosa con Joi
- [ ] **Rate limiting** per prevenire brute force

### 4.2 OAuth2 PKCE Implementation
- [ ] **OAuth2 flow** con Authorization Code + PKCE
- [ ] **GitHub/Google provider** integration
- [ ] **State validation** e CSRF protection
- [ ] **Token exchange** sicuro
- [ ] **User profile sync** da provider OAuth

**Keywords**: `Fastify Node.js`, `OAuth2 PKCE`, `input validation`, `protezione XSS SQLi`

## Task 5: Users Service

### 5.1 Profile Management
- [ ] **User profiles** CRUD operations
- [ ] **Avatar upload** con validazione (size/mime, default avatar)
- [ ] **Display name** uniqueness validation
- [ ] **Profile update** con sanitizzazione input

### 5.2 Friends & Social Features
- [ ] **Friend requests** (send, accept, decline)
- [ ] **Friends list** con stato online
- [ ] **User search** per display name
- [ ] **Social notifications** system

### 5.3 Statistics & History
- [ ] **User stats** (wins, losses, tournaments)
- [ ] **Match history** con paginazione
- [ ] **Performance tracking** e analytics

**Keywords**: `Microservices`, `input validation`

## Task 6: Matchmaking Service

### 6.1 Tournament System
- [ ] **Tournament creation** e gestione
- [ ] **Player registration** (alias per anonimi, display name per registrati)
- [ ] **Bracket generation** automatico
- [ ] **Match scheduling** e annunci
- [ ] **Tournament progression** logic

### 6.2 Matchmaking Logic
- [ ] **Room creation** per partite
- [ ] **Player pairing** algorithm
- [ ] **Match announcements** con timing
- [ ] **No-show handling** e timeout

**Keywords**: `alias tournament`, `matchmaking`, `Microservices`

## Task 7: Game Service (WebSocket WSS)

### 7.1 WebSocket Infrastructure
- [ ] **WSS server** setup con Fastify
- [ ] **Room management** per partite multiple
- [ ] **Connection handling** (join, leave, reconnect)
- [ ] **Heartbeat/ping-pong** per connection health

### 7.2 Pong Game Engine
- [ ] **Game physics** (ball movement, collision detection)
- [ ] **Paddle controls** con speed uniforme per tutti
- [ ] **Score tracking** e win conditions
- [ ] **Game state synchronization** tra players

### 7.3 Network & Lag Handling
- [ ] **Lag compensation** algorithms
- [ ] **Disconnection detection** e pause automatico
- [ ] **Reconnection logic** con state restoration
- [ ] **Input prediction** per smooth gameplay

**Keywords**: `WebSocket WSS`, `uniform paddle_speed`, `no A*`

## Task 8: AI Service

### 8.1 AI Opponent Core
- [ ] **AI decision engine** (no A* algorithm)
- [ ] **Game state polling** ogni 1 secondo (refresh_1s)
- [ ] **Ball trajectory prediction** senza A*
- [ ] **Input simulation** (simula tastiera come umano)

### 8.2 AI Behavior
- [ ] **Paddle movement** con stessa speed dei players
- [ ] **Strategic decisions** per vincere occasionalmente
- [ ] **Human-like behavior** patterns
- [ ] **Difficulty balancing** per gameplay interessante

**Keywords**: `AI opponent refresh_1s`, `uniform paddle_speed`, `no A*`

## Task 9: Frontend SPA (TypeScript)

### 9.1 Core SPA Infrastructure
- [ ] **Vite setup** con TypeScript ≥5.0.0
- [ ] **Client-side routing** con History API (Back/Forward support)
- [ ] **State management** per auth e game state
- [ ] **Error boundaries** per zero unhandled errors
- [ ] **Firefox compatibility** testing

### 9.2 UI Components & Views
- [ ] **Home page** con tournament join
- [ ] **Login/Register** forms con validazione
- [ ] **OAuth login** buttons e flow
- [ ] **Tournament bracket** view
- [ ] **Profile management** con avatar upload
- [ ] **Friends list** con online status

### 9.3 Game Interface
- [ ] **Canvas Pong** rendering engine
- [ ] **Local multiplayer** controls (same keyboard)
- [ ] **Remote multiplayer** WebSocket integration
- [ ] **AI opponent** interface
- [ ] **Game controls** e input handling

### 9.4 WebSocket Client
- [ ] **WSS connection** management
- [ ] **Reconnection logic** automatico
- [ ] **Message handling** per game state
- [ ] **Latency display** per remote games

**Keywords**: `SPA-Typescript`, `WebSocket WSS`, `compatibilità Firefox`

## Task 10: API Gateway

### 10.1 Gateway Core
- [ ] **Fastify gateway** setup
- [ ] **Route forwarding** ai microservizi
- [ ] **Load balancing** tra istanze
- [ ] **Health checks** per tutti i servizi

### 10.2 Security & Middleware
- [ ] **CORS handling** per frontend
- [ ] **Rate limiting** globale
- [ ] **Request/response logging**
- [ ] **Authentication middleware**

**Keywords**: `Microservices`, `Fastify Node.js`

## Task 11: ELK Stack Implementation

### 11.1 Elasticsearch Setup
- [ ] **Elasticsearch configuration** e mappings
- [ ] **Index templates** per log structure
- [ ] **Retention policies** per gestione storage
- [ ] **Security** per accesso ai dati

### 11.2 Logstash Pipeline
- [ ] **Log collection** da tutti i servizi
- [ ] **JSON parsing** e field extraction
- [ ] **Data transformation** e enrichment
- [ ] **Output** verso Elasticsearch

### 11.3 Kibana Dashboards
- [ ] **Authentication dashboard** (login, OAuth, failures)
- [ ] **Game performance** (latency, disconnections, matches)
- [ ] **Security dashboard** (WAF blocks, attacks, rate limits)
- [ ] **System health** (uptime, errors, response times)

**Keywords**: `ELK stack`, `Vault secrets`

## Task 12: Security Hardening

### 12.1 Application Security
- [ ] **Password hashing** con bcrypt ≥12 salt rounds
- [ ] **Input sanitization** per prevenire XSS
- [ ] **SQL injection** prevention
- [ ] **CSRF protection** per forms
- [ ] **Session security** e token management

### 12.2 Infrastructure Security
- [ ] **HTTPS enforcement** ovunque
- [ ] **WSS** per WebSocket connections
- [ ] **Security headers** comprehensive set
- [ ] **Secrets management** via Vault
- [ ] **Container security** best practices

**Keywords**: `WAF ModSecurity OWASP CRS`, `Vault secrets`, `protezione XSS SQLi`

## Task 13: Testing & Quality Assurance

### 13.1 Unit Testing
- [ ] **Auth service** tests (registration, login, OAuth)
- [ ] **Users service** tests (profile, friends, stats)
- [ ] **Matchmaking** tests (tournaments, brackets)
- [ ] **Game engine** tests (physics, scoring)
- [ ] **AI logic** tests (decision making, input simulation)

### 13.2 Integration Testing
- [ ] **API endpoints** testing con Supertest
- [ ] **WebSocket** connection e message testing
- [ ] **Database** operations testing
- [ ] **OAuth flow** end-to-end testing
- [ ] **Tournament flow** complete testing

### 13.3 Security Testing
- [ ] **XSS prevention** testing
- [ ] **SQL injection** prevention testing
- [ ] **Rate limiting** effectiveness testing
- [ ] **Authentication** security testing
- [ ] **WAF rules** testing

**Keywords**: `input validation`, `protezione XSS SQLi`, `compatibilità Firefox`

## Task 14: Performance Optimization

### 14.1 Database Performance
- [ ] **Query optimization** e indexes
- [ ] **Connection pooling** tuning
- [ ] **Database monitoring** e metrics
- [ ] **Backup strategy** implementation

### 14.2 Application Performance
- [ ] **Response time** optimization (<200ms)
- [ ] **WebSocket latency** optimization (<50ms)
- [ ] **Game frame rate** optimization (60 FPS)
- [ ] **Memory usage** optimization

### 14.3 Caching Strategy
- [ ] **Redis integration** per session/cache
- [ ] **Static asset** caching
- [ ] **API response** caching dove appropriato
- [ ] **Database query** result caching

**Keywords**: `uniform paddle_speed`, `WebSocket WSS`

## Task 15: Documentation & Deployment

### 15.1 Documentation
- [ ] **README.md** con istruzioni complete
- [ ] **API documentation** per tutti gli endpoints
- [ ] **WebSocket protocol** documentation
- [ ] **Deployment guide** per cluster rootless
- [ ] **Troubleshooting guide**

### 15.2 Production Readiness
- [ ] **Environment configuration** per production
- [ ] **Monitoring** e alerting setup
- [ ] **Backup procedures** documentation
- [ ] **Security checklist** verification
- [ ] **Performance benchmarks** documentation

### 15.3 Cluster Compatibility
- [ ] **Rootless container** testing
- [ ] **Volume strategy** per `/goinfre`/`/sgoinfre`
- [ ] **Alternative deployment** strategies
- [ ] **Compatibility verification** con Firefox

**Keywords**: `Docker single-command`, `compatibilità Firefox`, `Vault secrets`

## Checklist di Completamento

### Mandatory Requirements ✓
- [ ] SPA TypeScript con routing Back/Forward
- [ ] Compatibilità Firefox (latest stable)
- [ ] Zero unhandled errors/warnings
- [ ] Docker single command deployment
- [ ] HTTPS/WSS ovunque
- [ ] Password hashing sicuro
- [ ] Protezione XSS/SQLi
- [ ] Input validation rigorosa
- [ ] Pong game con regole originali
- [ ] Paddle speed uniforme per tutti
- [ ] Tournament system funzionante
- [ ] Matchmaking con annunci
- [ ] Local multiplayer (same keyboard)

### Major Modules ✓
- [ ] Fastify + Node.js backend
- [ ] Standard user management
- [ ] OAuth2 remote authentication
- [ ] Remote players capability
- [ ] Microservices architecture
- [ ] WAF/ModSecurity + Vault
- [ ] ELK stack logging
- [ ] AI opponent (no A*, 1s refresh)

### Security & Infrastructure ✓
- [ ] HashiCorp Vault per secrets
- [ ] ModSecurity + OWASP CRS
- [ ] ELK stack completo
- [ ] Microservizi loose-coupled
- [ ] Container rootless compatibility
- [ ] Comprehensive logging
- [ ] Performance monitoring
- [ ] Security hardening completo
