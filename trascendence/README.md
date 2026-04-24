# ft_transcendence - Mighty Pong Contest

> A modern, full-stack multiplayer Pong game with tournament support, built with TypeScript, Fastify, and Docker.

[![42 School Project](https://img.shields.io/badge/42-ft__transcendence-blue)](https://github.com/42School)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.2-blue)](https://www.typescriptlang.org/)
[![Fastify](https://img.shields.io/badge/Fastify-4.24-green)](https://www.fastify.io/)
[![Docker](https://img.shields.io/badge/Docker-Ready-blue)](https://www.docker.com/)

---

## 📖 Table of Contents

- [Features](#-features)
- [Quick Start](#-quick-start)
- [Architecture](#-architecture)
- [Usage](#-usage)
- [Configuration](#-configuration)
- [Project Structure](#-project-structure)
- [Development](#-development)
- [Evaluation](#-evaluation)

---

## 🎮 Features

### Core Gameplay
- **🏓 Classic Pong**: Canvas-based 2D Pong game faithful to the 1972 original
- **👥 Local Multiplayer**: Two players on the same keyboard (W/S vs Arrow keys)
- **🌐 Remote Multiplayer**: Play with friends over WebSocket (WSS)
- **🤖 AI Opponent**: Challenging AI with 1-second refresh rate (no A* algorithm)
- **🏆 Tournament System**: Single-elimination brackets with automatic matchmaking

### User Management
- **📝 Registration**: Secure user accounts with email/password
- **🔐 OAuth 2.0**: Login with GitHub or Google
- **👤 Profiles**: Customizable avatars, display names, and bios
- **📊 Statistics**: Win/loss records, match history, tournament participation
- **👫 Friends System**: Add friends, see online status, view their profiles
- **💬 Live Chat**: Direct messaging between users

### Security & Infrastructure
- **🛡️ WAF**: ModSecurity with OWASP Core Rule Set 3.3.0
- **🔒 HTTPS**: TLS 1.3 encryption for all connections
- **🔑 Secrets Management**: HashiCorp Vault for credential storage
- **🔐 Authentication**: JWT tokens with bcrypt password hashing
- **📊 Monitoring**: ELK Stack (Elasticsearch, Logstash, Kibana)
- **🏗️ Microservices**: Scalable architecture with 6 independent services

---

## 🚀 Quick Start

### Prerequisites

- **Docker** >= 20.10.0
- **Docker Compose** >= 2.0.0
- **4GB RAM** minimum (8GB recommended)
- **10GB disk space**

### Installation

#### Option 1: Ubuntu/Linux (Recommended)

```bash
# Clone the repository
git clone <your-repo-url> ft_transcendence
cd ft_transcendence

# Start everything (first run - takes 5-10 minutes)
make start-ubuntu

# Access the application
# https://localhost:4444
```

#### Option 2: Quick Start (if Docker already configured)

```bash
# Fast start with existing images
make quick-start-ubuntu

# Or full build from scratch
make start-ubuntu
```

#### Option 3: Manual Docker Commands

```bash
# Setup secrets
mkdir -p secrets
echo -n 'ft_transcendence_user' > secrets/db_user.txt
echo -n 'your_secure_password' > secrets/db_password.txt
echo -n 'your_jwt_secret' > secrets/jwt_secret.txt

# Start services
docker-compose up -d

# Access at https://localhost:4444
```

### First Access

1. Open **https://localhost:4444** in Mozilla Firefox
2. Accept the self-signed SSL certificate warning
3. Register a new account or use OAuth login
4. Create or join a tournament
5. Start playing!

---

## 🏗️ Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│              Reverse Proxy (Nginx + ModSecurity)            │
│                    Port 4444 (HTTPS)                        │
└──────────────────────────┬──────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
┌───────▼────────┐  ┌─────▼──────┐  ┌───────▼────────┐
│   Frontend     │  │  Gateway   │  │   ELK Stack    │
│  (TypeScript)  │  │   (BFF)    │  │  (Monitoring)  │
│   Vite + SPA   │  │  Port 3000 │  │  Kibana:5601   │
└────────────────┘  └─────┬──────┘  └────────────────┘
                          │
        ┌─────────────────┼─────────────────┐
        │                 │                 │
┌───────▼────────┐ ┌──────▼──────┐ ┌───────▼────────┐
│   Auth-svc     │ │  Users-svc  │ │ Matchmaking    │
│   Port 3001    │ │  Port 3002  │ │   Port 3003    │
└───────┬────────┘ └──────┬──────┘ └───────┬────────┘
        │                 │                 │
        │        ┌────────▼────────┐        │
        │        │   Game-svc      │        │
        │        │   Port 3004     │        │
        │        │   (WebSocket)   │        │
        │        └────────┬────────┘        │
        │                 │                 │
        │        ┌────────▼────────┐        │
        │        │    AI-svc       │        │
        │        │   Port 3005     │        │
        │        └─────────────────┘        │
        │                                   │
        └───────────────┬───────────────────┘
                        │
                ┌───────▼────────┐
                │  PostgreSQL 14 │
                │   Port 5432    │
                └────────────────┘
```

### Microservices

| Service | Port | Responsibility |
|---------|------|----------------|
| **Frontend** | - | TypeScript SPA, Canvas Pong, Client-side routing |
| **Gateway** | 3000 | API Gateway, Rate limiting, Request routing |
| **Auth-svc** | 3001 | Authentication, OAuth 2.0, JWT management |
| **Users-svc** | 3002 | User profiles, Avatars, Friends, Statistics |
| **Matchmaking-svc** | 3003 | Tournaments, Brackets, Match scheduling |
| **Game-svc** | 3004 | WebSocket rooms, Game physics, State sync |
| **AI-svc** | 3005 | AI opponent logic, Input simulation |

### Network Isolation

- **frontend-net**: External access (Frontend, Gateway, Reverse Proxy)
- **backend-net**: Internal services (isolated from internet)
- **db-net**: Database access (isolated)
- **elk-net**: Logging infrastructure (isolated)
- **vault-net**: Secrets management (isolated)

---

## 🎯 Usage

### Essential Commands

```bash
# Show all available commands
make help

# Start the application
make start-ubuntu          # Full setup from zero
make quick-start-ubuntu    # Fast start with existing images

# Service management
make health                # Check service status
make logs                  # View all logs
make logs-service SERVICE=auth-svc  # View specific service
make restart               # Restart all services
make down                  # Stop all services

# Cleanup
make reset-ubuntu          # Stop and remove data
make clean-ubuntu          # Complete cleanup (removes images)
```

### Development Workflow

```bash
# Build all images
make build-ubuntu

# Start services
make up-ubuntu

# Watch logs
make logs

# Run tests
make test

# Verify deployment
make verify
```

### Database Operations

```bash
# Run migrations
make db-migrate

# Seed test data
make db-seed

# Backup database
make backup

# Reset database (⚠️ destroys all data)
make db-reset
```

---

## 🛠️ Configuration

### OAuth Setup (Optional but Recommended)

#### GitHub OAuth

1. Go to https://github.com/settings/applications/new
2. Set **Homepage URL**: `https://localhost:4444`
3. Set **Callback URL**: `https://localhost:4444/api/auth/oauth/callback`
4. Copy Client ID and Client Secret
5. Update secrets:

```bash
echo -n 'your_github_client_id' > secrets/github_client_id.txt
echo -n 'your_github_client_secret' > secrets/github_client_secret.txt
```

#### Google OAuth

1. Go to https://console.developers.google.com/
2. Create a new project
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Set **Authorized redirect URI**: `https://localhost:4444/api/auth/oauth/callback`
6. Update secrets:

```bash
echo -n 'your_google_client_id' > secrets/google_client_id.txt
echo -n 'your_google_client_secret' > secrets/google_client_secret.txt
```

7. Restart services:

```bash
make restart
```

### Environment Variables

The application uses Docker secrets for sensitive data. Default secrets are created automatically, but you can customize them:

```bash
# Database credentials
secrets/db_user.txt
secrets/db_password.txt

# JWT secret
secrets/jwt_secret.txt

# OAuth credentials
secrets/github_client_id.txt
secrets/github_client_secret.txt
secrets/google_client_id.txt
secrets/google_client_secret.txt

# Vault token
secrets/vault_token.txt
```

#### Frontend redirect base

Set `FRONTEND_BASE_URL` (default: `https://localhost:4444`) to tell the auth service where it should redirect users after a successful OAuth login. This value must share the same host and port as the URLs you registered on GitHub/Google, otherwise the redirect will be blocked.

### SSL Certificates

Self-signed certificates are generated automatically for development. For production, replace with Let's Encrypt certificates:

```bash
# Certificates location
infrastructure/reverse-proxy/ssl/cert.pem
infrastructure/reverse-proxy/ssl/key.pem
```

---

## 📁 Project Structure

```
ft_transcendence/
├── frontend/                      # TypeScript SPA
│   ├── src/
│   │   ├── views/                # Home, Login, Tournament, Play, Profile
│   │   ├── components/           # Reusable UI components
│   │   ├── game/                 # Pong engine, physics, input
│   │   ├── services/             # API clients, WebSocket manager
│   │   ├── router/               # Client-side routing
│   │   └── store/                # State management
│   ├── Dockerfile
│   └── package.json
│
├── gateway/                       # API Gateway (BFF)
│   ├── src/
│   │   ├── routes/               # Route forwarding
│   │   ├── middleware/           # Auth, rate limiting
│   │   └── websocket/            # WSS proxy
│   ├── Dockerfile
│   └── package.json
│
├── backend/
│   ├── auth-svc/                 # Authentication service
│   │   ├── src/
│   │   │   ├── routes/           # /auth/register, /login, /oauth/*
│   │   │   ├── services/         # Password hashing, OAuth flow
│   │   │   └── middleware/       # JWT validation
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── users-svc/                # User management service
│   │   ├── src/
│   │   │   ├── routes/           # /users/profile, /avatar, /friends
│   │   │   ├── services/         # Avatar upload, friend management
│   │   │   └── storage/          # Avatar file handling
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── matchmaking-svc/          # Tournament service
│   │   ├── src/
│   │   │   ├── routes/           # /tournament/*, /matchmaking/*
│   │   │   ├── services/         # Bracket logic, match scheduling
│   │   │   └── algorithms/       # Tournament bracket generation
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── game-svc/                 # Game logic service
│   │   ├── src/
│   │   │   ├── websocket/        # WSS handlers, room management
│   │   │   ├── game/             # Pong physics, collision detection
│   │   │   └── sync/             # State synchronization
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   └── ai-svc/                   # AI opponent service
│       ├── src/
│       │   ├── ai/               # AI decision engine
│       │   ├── simulation/       # Input simulation
│       │   └── strategies/       # AI behavior patterns
│       ├── Dockerfile
│       └── package.json
│
├── infrastructure/
│   ├── reverse-proxy/            # Nginx + ModSecurity + WAF
│   │   ├── nginx.conf
│   │   ├── modsecurity.conf
│   │   ├── ssl/                  # SSL certificates
│   │   └── Dockerfile
│   │
│   ├── vault/                    # HashiCorp Vault
│   │   ├── config/
│   │   └── Dockerfile
│   │
│   └── elk/                      # ELK Stack
│       ├── elasticsearch/
│       ├── logstash/
│       └── kibana/
│
├── db/                           # Database
│   ├── init.sql                  # Schema initialization
│   ├── migrations/               # SQL migrations
│   └── run-migrations.sql
│
├── scripts/                      # Utility scripts
│   ├── init-secrets.sh
│   ├── setup-ssl.sh
│   └── verify-deployment.sh
│
├── docker-compose.yml            # Service orchestration
├── Makefile                      # Build and deployment commands
├── EVALUATION.md                 # Project evaluation checklist
└── README.md                     # This file
```

---

## 💻 Development

### Technology Stack

#### Frontend
- **TypeScript** 5.2+ (mandatory base code)
- **Vite** (build tool and dev server)
- **Canvas API** (Pong game rendering)
- **WebSocket API** (real-time communication)
- **History API** (client-side routing with Back/Forward support)
- **Fetch API** (HTTP client)
- **CSS3** (styling, no framework)

#### Backend
- **Fastify** 4.24+ (web framework)
- **Node.js** 18+ (runtime)
- **TypeScript** 5.2+ (type safety)
- **PostgreSQL** 14+ (database)
- **Redis** 7+ (optional cache)
- **bcrypt** 5.1+ (password hashing)
- **JWT** (authentication tokens)
- **Joi** (input validation)

#### Infrastructure
- **Docker** 20.10+ (containerization)
- **Docker Compose** 2.0+ (orchestration)
- **Nginx** 1.20+ (reverse proxy)
- **ModSecurity** 3.0+ (WAF)
- **OWASP CRS** 3.3+ (security rules)
- **HashiCorp Vault** 1.15+ (secrets management)
- **Elasticsearch** 8.11+ (log storage)
- **Logstash** 8.11+ (log processing)
- **Kibana** 8.11+ (log visualization)

### Local Development

```bash
# Install dependencies (if needed)
make install-deps

# Start development environment
make dev

# Run linters
make lint

# Format code
make format

# Run tests
make test

# Type checking
make type-check
```

### Adding a New Service

1. Create service directory in `backend/`
2. Add `Dockerfile` and `package.json`
3. Implement service with Fastify
4. Add service to `docker-compose.yml`
5. Update Gateway routes
6. Add to Makefile commands

### Database Migrations

```bash
# Create new migration
# Add SQL file to db/migrations/

# Run migrations
make db-migrate

# Verify schema
make verify-db-ubuntu
```

---

## 📚 Documentation

### Essential Guides
- **[SETUP.md](SETUP.md)** - Complete setup guide for all platforms
- **[EVALUATION.md](EVALUATION.md)** - Project evaluation checklist and compliance
- **[docs/USER-GUIDE.md](docs/USER-GUIDE.md)** - User manual and gameplay guide
- **[ADMIN_LOGIN.txt](ADMIN_LOGIN.txt)** - Admin credentials and quick commands

### Technical Documentation
- **[subject.md](subject.md)** - Official 42 project requirements
- **`.kiro/steering/tech.md`** - Technology stack specifications
- **`.kiro/steering/structure.md`** - Repository structure guidelines
- **`.kiro/steering/product.md`** - Product requirements and user personas

---

## 🧪 Testing

### Manual Testing

```bash
# Verify deployment
make verify

# Check service health
make health

# Test specific features
# 1. User registration: https://localhost:4444/register
# 2. OAuth login: https://localhost:4444/login
# 3. Tournament: https://localhost:4444/tournament
# 4. Remote play: https://localhost:4444/play
```

### Automated Tests

```bash
# Run all tests
make test

# Test specific service
make test-service SERVICE=auth-svc

# Run with coverage
docker-compose exec auth-svc npm run test:coverage
```

### Performance Testing

```bash
# Monitor resources
make monitor

# Check logs
make logs

# View metrics in Kibana
# http://localhost:5601
```

---

## 🐛 Troubleshooting

### Docker Permission Issues

```bash
# Add user to docker group
sudo usermod -aG docker $USER

# Activate group (or logout/login)
newgrp docker

# Verify
docker ps
```

### Elasticsearch Won't Start

```bash
# Increase vm.max_map_count
sudo sysctl -w vm.max_map_count=262144

# Make permanent
echo "vm.max_map_count=262144" | sudo tee -a /etc/sysctl.conf
```

### Port Already in Use

```bash
# Check what's using the port
sudo netstat -tulpn | grep -E ':(4444|9200|5601)'

# Stop conflicting service
sudo systemctl stop <service-name>

# Or change port in docker-compose.yml
```

### Services Not Starting

```bash
# Check logs
make logs

# Check specific service
make logs-service SERVICE=auth-svc

# Restart everything
make reset-ubuntu
make start-ubuntu
```

### Database Connection Issues

```bash
# Verify database is running
docker-compose ps postgres

# Check database logs
make logs-service SERVICE=postgres

# Verify credentials
cat secrets/db_user.txt
cat secrets/db_password.txt

# Test connection
docker-compose exec postgres psql -U ft_transcendence_user -d ft_transcendence
```

### OAuth Not Working

```bash
# Verify credentials are set
cat secrets/github_client_id.txt
cat secrets/github_client_secret.txt

# Check callback URL matches
# Should be: https://localhost:4444/api/auth/oauth/callback

# Restart auth service
docker-compose restart auth-svc
```

---

## 🎓 Evaluation

### For Evaluators

1. **Setup** (5-10 minutes):
   ```bash
   make start-ubuntu
   ```

2. **Access**: https://localhost:4444 (accept SSL warning)

3. **Test Flow**:
   - Register a new user
   - Create/join a tournament
   - Play a local match (W/S vs Arrow keys)
   - Test remote multiplayer (if possible)
   - Check profile and statistics
   - Try OAuth login (if credentials configured)
   - Test friend system
   - Try chat feature

4. **Check Implementation**:
   - View logs: `make logs`
   - Check Kibana: http://localhost:5601
   - Verify microservices: `docker-compose ps`
   - Review code structure

### For Students

**Before Defense**:
- Run `make clean-ubuntu` then `make start-ubuntu`
- Test all major features
- Prepare to explain architecture
- Be ready to modify code during evaluation

**During Defense**:
- Demonstrate tournament flow
- Show WebSocket real-time features
- Explain security measures (WAF, JWT, bcrypt)
- Show ELK logging
- Discuss microservices design decisions

### Evaluation Checklist

See [EVALUATION.md](EVALUATION.md) for complete checklist covering:
- ✅ Mandatory requirements (25%)
- ✅ Major modules (8 implemented)
- ✅ Minor modules (2 implemented)
- ✅ Security compliance
- ✅ Architecture compliance
- ✅ Deployment compliance

**Expected Score**: 115/100 (with bonus modules)

---

## 🌐 Remote Multiplayer

To play with friends on the same network:

```bash
# Find your IP address
hostname -I
# Example output: 192.168.1.100

# Share with friends:
# https://192.168.1.100:4444
```

**Note**: Players will need to accept the self-signed SSL certificate warning.

---

## 📊 Monitoring & Logs

### Access Monitoring Tools

- **Kibana**: http://localhost:5601 - Log analysis and visualization
- **Vault UI**: http://localhost:8200 - Secrets management (token: `dev-root-token`)
- **Health Check**: https://localhost:4444/api/health

### View Logs

```bash
# All services
make logs

# Specific service
make logs-service SERVICE=auth-svc

# Follow logs
docker-compose logs -f auth-svc

# Last 100 lines
docker-compose logs --tail=100 auth-svc
```

---

## 🔐 Security Features

### Implemented Security Measures

- ✅ **Password Hashing**: bcrypt with 12 salt rounds
- ✅ **SQL Injection Protection**: Parameterized queries
- ✅ **XSS Protection**: Input sanitization + CSP headers
- ✅ **CSRF Protection**: Token-based validation
- ✅ **HTTPS**: TLS 1.3 encryption
- ✅ **WSS**: Secure WebSocket connections
- ✅ **JWT**: Secure token-based authentication
- ✅ **Rate Limiting**: Per-IP and per-user limits
- ✅ **WAF**: ModSecurity with OWASP CRS
- ✅ **Secrets Management**: HashiCorp Vault
- ✅ **Input Validation**: Joi schemas on all endpoints
- ✅ **Security Headers**: Helmet middleware
- ✅ **CORS**: Configured for specific origins

### Security Best Practices

1. **Never commit secrets** - Use `.gitignore` for `secrets/` directory
2. **Use strong passwords** - Minimum 8 characters, mixed case, numbers, symbols
3. **Update dependencies** - Run `make update-deps` regularly
4. **Monitor logs** - Check Kibana for suspicious activity
5. **Review audit logs** - Check `audit_logs` table in database

---

## 📝 License

This project is part of the 42 School curriculum and is intended for educational purposes.

---

## 🤝 Contributing

This is a 42 School project and is not open for external contributions. However, feedback and suggestions are welcome!

---

## 🔗 Useful Links

- **Frontend**: https://localhost:4444
- **API Gateway**: https://localhost:4444/api
- **WebSocket**: wss://localhost:4444/ws
- **Kibana**: http://localhost:5601
- **Vault**: http://localhost:8200
- **Health Check**: https://localhost:4444/api/health

---

## 📞 Support

For issues or questions:
1. Check [Troubleshooting](#-troubleshooting) section
2. Review logs: `make logs`
3. Check service status: `make health`
4. Verify deployment: `make verify`

---

## 🎯 Project Goals (42 School)

This project demonstrates proficiency in:

- ✅ Full-stack web development
- ✅ Microservices architecture
- ✅ Real-time communication (WebSocket)
- ✅ Security best practices
- ✅ DevOps and containerization
- ✅ Database design and management
- ✅ User experience and accessibility
- ✅ OAuth 2.0 implementation
- ✅ Logging and monitoring
- ✅ API design and documentation

---

**Made with ❤️ for the 42 School ft_transcendence project**

*Last Updated: December 10, 2025*

