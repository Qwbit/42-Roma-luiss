# ft_transcendence - Setup Guide

Complete setup instructions for developers and evaluators.

---

## Table of Contents

- [System Requirements](#system-requirements)
- [Quick Setup](#quick-setup)
- [Detailed Setup](#detailed-setup)
- [Configuration](#configuration)
- [Verification](#verification)
- [Troubleshooting](#troubleshooting)

---

## System Requirements

### Minimum Requirements
- **OS**: Linux (Ubuntu 20.04+), macOS, or Windows with WSL2
- **RAM**: 4GB (8GB recommended)
- **Disk**: 10GB free space
- **Docker**: 20.10.0 or higher
- **Docker Compose**: 2.0.0 or higher

### Recommended for Development
- **RAM**: 16GB
- **CPU**: 4 cores
- **Disk**: 20GB SSD
- **Browser**: Mozilla Firefox (latest stable)

---

## Quick Setup

### For Ubuntu/Linux

```bash
# 1. Clone repository
git clone <repository-url> ft_transcendence
cd ft_transcendence

# 2. Start everything (one command)
make start-ubuntu

# 3. Access application
# https://localhost:4444
```

**That's it!** The Makefile handles:
- Docker installation check
- Secrets generation
- SSL certificate creation
- Image building
- Service startup

### For Other Systems

```bash
# 1. Clone repository
git clone <repository-url> ft_transcendence
cd ft_transcendence

# 2. Setup and start
make setup
make build
make up

# 3. Access application
# https://localhost:4444
```

---

## Detailed Setup

### Step 1: Install Docker

#### Ubuntu/Debian
```bash
# Update package index
sudo apt-get update

# Install dependencies
sudo apt-get install -y ca-certificates curl gnupg lsb-release

# Add Docker's official GPG key
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | \
  sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg

# Set up repository
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
  https://download.docker.com/linux/ubuntu \
  $(lsb_release -cs) stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Install Docker Engine
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Add user to docker group
sudo usermod -aG docker $USER

# Activate group (or logout/login)
newgrp docker

# Verify installation
docker --version
docker compose version
```

#### macOS
```bash
# Install Docker Desktop
# Download from: https://www.docker.com/products/docker-desktop

# Or use Homebrew
brew install --cask docker

# Start Docker Desktop
open -a Docker

# Verify
docker --version
```

#### Windows (WSL2)
```powershell
# Install WSL2
wsl --install

# Install Docker Desktop for Windows
# Download from: https://www.docker.com/products/docker-desktop

# Enable WSL2 backend in Docker Desktop settings

# In WSL2 terminal:
docker --version
```

### Step 2: Clone Repository

```bash
# Clone the repository
git clone <repository-url> ft_transcendence
cd ft_transcendence

# Verify structure
ls -la
# Should see: frontend/, backend/, infrastructure/, docker-compose.yml, Makefile
```

### Step 3: Generate Secrets

```bash
# Automatic generation
make setup-secrets

# Or manual creation
mkdir -p secrets

# Database credentials
echo -n 'ft_transcendence_user' > secrets/db_user.txt
echo -n 'your_secure_password_here' > secrets/db_password.txt

# JWT secret (generate random)
openssl rand -base64 64 | tr -d '\n' > secrets/jwt_secret.txt

# OAuth credentials (get from providers)
echo -n 'your_github_client_id' > secrets/github_client_id.txt
echo -n 'your_github_client_secret' > secrets/github_client_secret.txt
echo -n 'your_google_client_id' > secrets/google_client_id.txt
echo -n 'your_google_client_secret' > secrets/google_client_secret.txt

# Vault token
echo -n 'dev-root-token' > secrets/vault_token.txt
```

### Step 4: Generate SSL Certificates

```bash
# Automatic generation
make setup-ssl

# Or manual creation
mkdir -p infrastructure/reverse-proxy/ssl

openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout infrastructure/reverse-proxy/ssl/key.pem \
  -out infrastructure/reverse-proxy/ssl/cert.pem \
  -subj "/C=IT/ST=Italy/L=Rome/O=42/OU=ft_transcendence/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,DNS:*.localhost,IP:127.0.0.1"
```

### Step 5: Configure Elasticsearch (Linux only)

```bash
# Increase vm.max_map_count for Elasticsearch
sudo sysctl -w vm.max_map_count=262144

# Make permanent
echo "vm.max_map_count=262144" | sudo tee -a /etc/sysctl.conf
```

### Step 6: Build Images

```bash
# Build all Docker images
make build

# This will take 5-10 minutes on first run
# Subsequent builds are faster due to caching
```

### Step 7: Start Services

```bash
# Start all services
make up

# Wait for services to be ready (30-60 seconds)
# Watch logs
make logs

# Check health
make health
```

### Step 8: Verify Installation

```bash
# Run verification script
make verify

# Or manual checks:

# 1. Check all containers are running
docker-compose ps

# 2. Test frontend
curl -k https://localhost:4444

# 3. Test API
curl -k https://localhost:4444/api/health

# 4. Test Kibana
curl http://localhost:5601/api/status

# 5. Test Vault
curl http://localhost:8200/v1/sys/health
```

---

## Configuration

### OAuth Setup

#### GitHub OAuth Application

1. Go to https://github.com/settings/applications/new
2. Fill in:
   - **Application name**: ft_transcendence (or your choice)
   - **Homepage URL**: `https://localhost:4444`
   - **Authorization callback URL**: `https://localhost:4444/api/auth/oauth/callback`
3. Click "Register application"
4. Copy **Client ID** and **Client Secret**
5. Update secrets:
   ```bash
   echo -n 'YOUR_CLIENT_ID' > secrets/github_client_id.txt
   echo -n 'YOUR_CLIENT_SECRET' > secrets/github_client_secret.txt
   ```
6. Restart auth service:
   ```bash
   docker-compose restart auth-svc
   ```

#### Google OAuth Application

1. Go to https://console.developers.google.com/
2. Create a new project or select existing
3. Enable **Google+ API**
4. Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
5. Configure consent screen if prompted
6. Select **Web application**
7. Add **Authorized redirect URI**: `https://localhost:4444/api/auth/oauth/callback`
8. Copy **Client ID** and **Client Secret**
9. Update secrets:
   ```bash
   echo -n 'YOUR_CLIENT_ID' > secrets/google_client_id.txt
   echo -n 'YOUR_CLIENT_SECRET' > secrets/google_client_secret.txt
   ```
10. Restart auth service:
    ```bash
    docker-compose restart auth-svc
    ```

### Environment Variables

Create `.env` file (optional, defaults work for development):

```bash
# Database
POSTGRES_DB=ft_transcendence
POSTGRES_USER=ft_transcendence_user
POSTGRES_PASSWORD=see_secrets_file

# Application
NODE_ENV=development
JWT_EXPIRATION=24h

# Ports (change if conflicts)
HTTPS_PORT=4444
HTTP_PORT=8080
KIBANA_PORT=5601
VAULT_PORT=8200
ELASTICSEARCH_PORT=9200

# Elasticsearch
ES_JAVA_OPTS=-Xms512m -Xmx512m

# Logging
LOG_LEVEL=info
ELK_LOGGING=true
```

### Network Configuration

For remote access (same network):

```bash
# Find your IP
hostname -I
# Example: 192.168.1.100

# Share with others:
# https://192.168.1.100:4444

# Note: They'll need to accept SSL certificate
```

For production deployment:

1. Get a domain name
2. Point DNS to your server
3. Use Let's Encrypt for SSL:
   ```bash
   # Install certbot
   sudo apt-get install certbot

   # Get certificate
   sudo certbot certonly --standalone -d yourdomain.com

   # Copy certificates
   sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem \
     infrastructure/reverse-proxy/ssl/cert.pem
   sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem \
     infrastructure/reverse-proxy/ssl/key.pem

   # Restart proxy
   docker-compose restart reverse-proxy
   ```

---

## Verification

### Automated Verification

```bash
# Run full verification
make verify

# Check specific components
make health              # Service health
make verify-db-ubuntu    # Database schema
scripts/verify-build-readiness.sh  # Build readiness
```

### Manual Verification

#### 1. Check Containers
```bash
docker-compose ps

# All services should show "Up" status
# Expected services:
# - reverse-proxy
# - frontend
# - gateway
# - auth-svc
# - users-svc
# - matchmaking-svc
# - game-svc
# - ai-svc
# - postgres
# - redis
# - vault
# - elasticsearch
# - logstash
# - kibana
```

#### 2. Test Endpoints
```bash
# Frontend
curl -k https://localhost:4444
# Should return HTML

# API Health
curl -k https://localhost:4444/api/health
# Should return: {"status":"ok"}

# Kibana
curl http://localhost:5601/api/status
# Should return JSON with status

# Vault
curl http://localhost:8200/v1/sys/health
# Should return JSON
```

#### 3. Test User Flow
1. Open https://localhost:4444 in Firefox
2. Accept SSL certificate warning
3. Click "Register"
4. Create account with email/password
5. Login with new account
6. Go to Tournament page
7. Join or create tournament
8. Verify profile shows correctly

#### 4. Test Game
1. Create tournament with 2 players minimum
2. Join with two different accounts (or use anonymous)
3. Wait for bracket generation
4. Start match when announced
5. Play game (W/S vs Arrow keys)
6. Verify winner is recorded
7. Check match history in profile

---

## Troubleshooting

### Docker Issues

#### Permission Denied
```bash
# Add user to docker group
sudo usermod -aG docker $USER

# Activate group
newgrp docker

# Or logout and login again
```

#### Docker Daemon Not Running
```bash
# Start Docker service
sudo systemctl start docker

# Enable on boot
sudo systemctl enable docker

# Check status
sudo systemctl status docker
```

#### Port Already in Use
```bash
# Find what's using the port
sudo netstat -tulpn | grep :4444

# Kill the process
sudo kill -9 <PID>

# Or change port in docker-compose.yml
```

### Elasticsearch Issues

#### Container Exits Immediately
```bash
# Check logs
docker logs ft-transcendence-elasticsearch

# Common issue: vm.max_map_count too low
sudo sysctl -w vm.max_map_count=262144

# Make permanent
echo "vm.max_map_count=262144" | sudo tee -a /etc/sysctl.conf

# Restart container
docker-compose restart elasticsearch
```

#### Out of Memory
```bash
# Reduce heap size in docker-compose.yml
# Change ES_JAVA_OPTS from -Xms512m -Xmx512m
# to -Xms256m -Xmx256m

# Restart
docker-compose restart elasticsearch
```

### Service Issues

#### Service Won't Start
```bash
# Check logs
make logs-service SERVICE=auth-svc

# Common issues:
# 1. Missing secrets
ls -la secrets/

# 2. Database not ready
docker-compose logs postgres

# 3. Port conflict
docker-compose ps
```

#### Database Connection Failed
```bash
# Verify postgres is running
docker-compose ps postgres

# Check credentials
cat secrets/db_user.txt
cat secrets/db_password.txt

# Test connection
docker-compose exec postgres psql -U ft_transcendence_user -d ft_transcendence

# Recreate database
make db-reset
```

#### OAuth Not Working
```bash
# Verify credentials exist
cat secrets/github_client_id.txt
cat secrets/github_client_secret.txt

# Check callback URL in provider settings
# Should be: https://localhost:4444/api/auth/oauth/callback

# Check auth service logs
make logs-service SERVICE=auth-svc

# Restart auth service
docker-compose restart auth-svc
```

### Build Issues

#### Build Fails
```bash
# Clean everything
make clean

# Rebuild from scratch
make build

# If still fails, check specific service
docker-compose build auth-svc --no-cache
```

#### Out of Disk Space
```bash
# Clean Docker system
docker system prune -a --volumes

# Check disk usage
docker system df

# Remove unused images
docker image prune -a
```

### Network Issues

#### Can't Access from Browser
```bash
# Check reverse proxy
docker-compose logs reverse-proxy

# Verify port is open
sudo netstat -tulpn | grep :4444

# Test with curl
curl -k https://localhost:4444

# Check firewall
sudo ufw status
sudo ufw allow 4444/tcp
```

#### WebSocket Connection Failed
```bash
# Check game service
docker-compose logs game-svc

# Verify WSS is working
# Browser console should show WebSocket connection

# Check nginx WebSocket config
docker-compose exec reverse-proxy cat /etc/nginx/nginx.conf | grep upgrade
```

### Performance Issues

#### Slow Response Times
```bash
# Check resource usage
docker stats

# Check logs for errors
make logs

# Restart services
make restart

# Increase resources in Docker Desktop settings
```

#### High CPU Usage
```bash
# Identify culprit
docker stats

# Check logs
make logs-service SERVICE=<high-cpu-service>

# Restart specific service
docker-compose restart <service-name>
```

---

## Advanced Setup

### Development Mode

```bash
# Start with hot reload
make dev

# This enables:
# - Volume mounts for code
# - Auto-restart on changes
# - Debug logging
# - Source maps
```

### Production Mode

```bash
# Build production images
make prod-build

# Start production environment
make prod-up

# Differences:
# - Optimized builds
# - No source maps
# - Minimal logging
# - No dev dependencies
```

### Custom Configuration

Create `docker-compose.override.yml`:

```yaml
version: '3.8'

services:
  frontend:
    environment:
      - CUSTOM_VAR=value

  auth-svc:
    ports:
      - "3001:3001"  # Expose for debugging
```

### Monitoring Setup

```bash
# Access Kibana
http://localhost:5601

# Create index pattern:
# 1. Go to Management → Index Patterns
# 2. Create pattern: logstash-*
# 3. Select @timestamp as time field

# View logs:
# 1. Go to Discover
# 2. Select logstash-* index
# 3. Filter by service, level, etc.
```

---

## Useful Commands

### Service Management
```bash
make start          # Start all services
make stop           # Stop all services
make restart        # Restart all services
make logs           # View all logs
make logs-service SERVICE=auth-svc  # View specific service
make health         # Check service health
```

### Database
```bash
make db-migrate     # Run migrations
make db-seed        # Seed test data
make db-reset       # Reset database
make backup         # Backup database
```

### Development
```bash
make build          # Build all images
make dev            # Start in dev mode
make test           # Run tests
make lint           # Run linters
make format         # Format code
```

### Cleanup
```bash
make down           # Stop services
make reset          # Stop and remove data
make clean          # Complete cleanup
```

---

## Next Steps

After successful setup:

1. **Read User Guide**: See `docs/USER-GUIDE.md`
2. **Test Features**: Try all game modes
3. **Configure OAuth**: Set up GitHub/Google login
4. **Explore Admin**: Login as admin (see ADMIN_LOGIN.txt)
5. **Check Monitoring**: View logs in Kibana
6. **Review Code**: Understand architecture
7. **Run Tests**: Verify everything works

---

## Support

### Documentation
- **README.md**: Project overview
- **EVALUATION.md**: Evaluation checklist
- **docs/USER-GUIDE.md**: User documentation
- **subject.md**: Project requirements

### Diagnostic Tools
```bash
# Run diagnostic script
./scripts/diagnose-school-pc.sh

# Check build readiness
./scripts/verify-build-readiness.sh

# Verify database
./scripts/verify-database.sh

# Test deployment
./scripts/test-deployment.sh
```

### Getting Help

1. Check logs: `make logs`
2. Run diagnostics: `./scripts/diagnose-school-pc.sh`
3. Review troubleshooting section above
4. Check Docker status: `docker-compose ps`
5. Verify configuration: `make health`

---

*Last Updated: December 10, 2025*
*For user documentation, see docs/USER-GUIDE.md*

