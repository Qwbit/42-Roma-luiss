# Stack Tecnologico e Versioni

## Core Technologies

### Runtime & Languages
- **Node.js**: ≥18.0.0 (LTS)
- **TypeScript**: ≥5.0.0
- **Fastify**: ≥4.0.0 (backend framework)
- **PostgreSQL**: ≥14.0 (database principale)
- **Redis**: ≥7.0 (optional - session/cache)

### Frontend Stack
- **TypeScript**: ≥5.0.0 (mandatory base code)
- **Vite**: Build tool e dev server
- **Canvas API**: Pong game rendering
- **WebSocket API**: Real-time communication
- **History API**: Client-side routing (Back/Forward support)
- **Fetch API**: HTTP client
- **CSS3**: Styling (no framework dependency)

### Backend Microservices
- **Fastify**: ≥4.0.0 (web framework)
- **@fastify/cors**: CORS handling
- **@fastify/helmet**: Security headers
- **@fastify/rate-limit**: Rate limiting
- **@fastify/websocket**: WebSocket support
- **bcrypt**: ≥5.1.0 (password hashing)
- **jsonwebtoken**: JWT handling (se necessario)
- **pg**: PostgreSQL client
- **joi**: Input validation

## Protocol & Communication

### HTTP/HTTPS
- **TLS 1.3**: Encryption standard
- **HTTP/2**: Protocol version
- **REST**: API design pattern
- **JSON**: Data exchange format

### WebSocket
- **WSS**: Secure WebSocket (mandatory)
- **Protocol**: Custom game protocol
- **Heartbeat**: Ping/pong per connection health
- **Reconnection**: Automatic retry logic

### Inter-Service Communication
- **REST/HTTPS**: Synchronous communication
- **Message Queues**: Asynchronous (se necessario)
- **Service Discovery**: Docker internal DNS

## Security Stack

### Password Security
- **bcrypt**: ≥5.1.0 (primary choice)
- **argon2**: Alternative hashing algorithm
- **Salt rounds**: ≥12 per bcrypt

### Web Security
- **CSP**: Content Security Policy headers
- **HSTS**: HTTP Strict Transport Security
- **X-Frame-Options**: Clickjacking protection
- **X-Content-Type-Options**: MIME sniffing protection
- **Referrer-Policy**: Referrer information control

### WAF & Protection
- **ModSecurity**: ≥3.0.0
- **OWASP CRS**: ≥3.3.0 (Core Rule Set)
- **Nginx**: ≥1.20.0 (reverse proxy)
- **Rate Limiting**: Request throttling

### Secrets Management
- **HashiCorp Vault**: ≥1.15.0
- **Vault Agent**: Secret injection
- **KV Secrets Engine**: Key-value storage
- **Transit Engine**: Encryption as a service

## Infrastructure & DevOps

### Containerization
- **Docker**: ≥20.10.0
- **Docker Compose**: ≥2.0.0
- **Multi-stage builds**: Optimization
- **Health checks**: Container monitoring

### Logging & Monitoring
- **Elasticsearch**: ≥8.0.0 (log storage)
- **Logstash**: ≥8.0.0 (log processing)
- **Kibana**: ≥8.0.0 (visualization)
- **JSON logging**: Structured format
- **Log rotation**: Retention policies

### Database
- **PostgreSQL**: ≥14.0
- **Connection pooling**: Performance optimization
- **Migrations**: Schema versioning
- **Backup strategy**: Data protection

## Browser Compatibility

### Primary Target
- **Mozilla Firefox**: Latest stable (mandatory)
- **Feature detection**: Graceful degradation
- **Polyfills**: Minimal usage, prefer native APIs

### Supported Features
- **ES2022**: JavaScript features
- **WebSocket**: Real-time communication
- **Canvas 2D**: Game rendering
- **History API**: SPA routing
- **Fetch API**: HTTP requests
- **Local Storage**: Client-side persistence

### CSP Compatibility
- **script-src**: Inline scripts policy
- **connect-src**: WebSocket connections
- **img-src**: Avatar loading
- **style-src**: CSS policies

## Development Tools

### Code Quality
- **ESLint**: ≥8.0.0 (linting)
- **Prettier**: ≥3.0.0 (formatting)
- **TypeScript**: Strict mode enabled
- **Husky**: Git hooks (optional)

### Testing
- **Jest**: ≥29.0.0 (unit testing)
- **Supertest**: API testing
- **WebSocket testing**: Custom utilities
- **Coverage**: ≥80% target

### Build & Deploy
- **Vite**: Frontend build
- **Docker multi-stage**: Production builds
- **Environment variables**: Configuration management
- **Health checks**: Service monitoring

## Performance Requirements

### Response Times
- **API calls**: <200ms (95th percentile)
- **WebSocket latency**: <50ms
- **Page load**: <2s (initial)
- **Game frame rate**: 60 FPS target

### Scalability
- **Horizontal scaling**: Microservices ready
- **Connection pooling**: Database optimization
- **Caching strategy**: Redis integration
- **Load balancing**: Nginx upstream

## Cluster Rootless Constraints

### Runtime Location
- **Container runtime**: `/goinfre` o `/sgoinfre`
- **No bind-mount**: Host-container volume restrictions
- **Internal volumes**: Container-only persistence

### Alternative Strategies
- **Rebuild workflow**: Code changes → container rebuild
- **Root UID images**: Single user containers
- **Volume sync**: Internal data synchronization
- **VM solution**: Container in virtual machine
