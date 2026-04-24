# ft_transcendence Makefile
# Single command deployment and management

.PHONY: help build up down logs clean test setup-secrets setup-ssl dev prod

# Default target
.DEFAULT_GOAL := help

# Colors for output
RED := \033[0;31m
GREEN := \033[0;32m
YELLOW := \033[1;33m
BLUE := \033[0;34m
NC := \033[0m # No Color

# Detect docker compose command (Windows compatible)
# Detect OS and docker compose command
UNAME_S := $(shell uname -s 2>/dev/null || echo "Windows")

ifeq ($(UNAME_S),Linux)
# Linux/Ubuntu detection
DOCKER_COMPOSE := $(shell if command -v docker-compose >/dev/null 2>&1; then echo "docker-compose"; elif docker compose version >/dev/null 2>&1; then echo "docker compose"; else echo "docker-compose"; fi)
else
# Windows detection (original logic)
DOCKER_COMPOSE_RAW := $(shell powershell -Command "if (Get-Command docker-compose -ErrorAction SilentlyContinue) { 'docker-compose' } elseif (docker compose version 2>$$null) { 'docker compose' }")
ifeq ($(strip $(DOCKER_COMPOSE_RAW)),)
DOCKER_COMPOSE := docker-compose
else
DOCKER_COMPOSE := $(DOCKER_COMPOSE_RAW)
endif
endif

help: ## Show this help message
	@echo "$(BLUE)ft_transcendence - Mighty Pong Contest$(NC)"
	@echo ""
ifeq ($(UNAME_S),Linux)
	@echo "$(YELLOW)🚀 Quick Start Commands (Ubuntu):$(NC)"
	@echo "  $(GREEN)make first-run-ubuntu$(NC)    - First run with guaranteed clean setup"
	@echo "  $(GREEN)make start-ubuntu$(NC)        - Complete setup from zero (recommended for first run)"
	@echo "  $(GREEN)make quick-start-ubuntu$(NC)  - Fast start with existing images"
	@echo "  $(GREEN)make verify-db-ubuntu$(NC)    - Verify database and migrations"
	@echo "  $(GREEN)make reset-ubuntu$(NC)        - Stop services and remove data"
	@echo "  $(GREEN)make clean-ubuntu$(NC)        - Complete cleanup (removes everything)"
else
	@echo "$(YELLOW)🚀 Quick Start Commands:$(NC)"
	@echo "  $(GREEN)make start$(NC)        - Complete setup from zero (recommended for first run)"
	@echo "  $(GREEN)make quick-start$(NC)  - Fast start with existing images"
	@echo "  $(GREEN)make reset$(NC)        - Stop services and remove data"
	@echo "  $(GREEN)make clean$(NC)        - Complete cleanup (removes everything)"
endif
	@echo ""
	@echo "$(YELLOW)📋 All Available Commands:$(NC)"
ifeq ($(UNAME_S),Linux)
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-20s$(NC) %s\n", $$1, $$2}'
else
	@powershell -Command "Get-Content $(MAKEFILE_LIST) | Select-String '^[a-zA-Z_-]+:.*?##' | ForEach-Object { $$parts = $$_.Line -split ':.*?## ', 2; if ($$parts.Length -eq 2) { Write-Host ('  ' + $$parts[0].PadRight(20) + ' ' + $$parts[1]) -ForegroundColor Green } }"
endif

setup: setup-secrets setup-ssl setup-lockfiles ## Complete initial setup
	@echo "$(GREEN)✓ Initial setup completed$(NC)"

setup-lockfiles: ## Generate package-lock.json files for all services
ifeq ($(UNAME_S),Linux)
	@chmod +x scripts/generate-lockfiles.sh
	@./scripts/generate-lockfiles.sh
else
	@powershell -Command "& './scripts/generate-lockfiles.sh'"
endif

setup-dashboards: ## Setup Kibana dashboards (run after services are up)
ifeq ($(UNAME_S),Linux)
	@chmod +x scripts/setup-kibana-dashboards.sh
	@./scripts/setup-kibana-dashboards.sh
else
	@powershell -Command "& './scripts/setup-kibana-dashboards.sh'"
endif

setup-secrets: ## Generate development secrets
ifeq ($(UNAME_S),Linux)
	@chmod +x scripts/init-secrets.sh
	@./scripts/init-secrets.sh
else
	@powershell -Command "& './scripts/init-secrets.sh'"
endif

setup-ssl: ## Generate self-signed SSL certificates for development
ifeq ($(UNAME_S),Linux)
	@chmod +x scripts/setup-ssl.sh
	@./scripts/setup-ssl.sh
else
	@powershell -Command "& './scripts/setup-ssl.sh'"
endif

build: ## Build all Docker images
ifeq ($(UNAME_S),Linux)
	@echo "$(YELLOW)Building Docker images...$(NC)"
	@$(DOCKER_COMPOSE) build --parallel
	@echo "$(GREEN)✓ All images built successfully$(NC)"
else
	@powershell -Command "Write-Host 'Building Docker images...' -ForegroundColor Yellow"
	@$(DOCKER_COMPOSE) build --parallel
	@powershell -Command "Write-Host '✓ All images built successfully' -ForegroundColor Green"
endif

up: ## Start all services (single command deployment)
ifeq ($(UNAME_S),Linux)
	@echo "$(YELLOW)Starting ft_transcendence...$(NC)"
	@$(DOCKER_COMPOSE) up -d
	@echo "$(GREEN)✓ All services started$(NC)"
	@echo "$(BLUE)🎮 Access the application at: https://localhost$(NC)"
	@echo "$(BLUE)📊 Kibana dashboard: http://localhost:5601$(NC)"
	@echo "$(BLUE)🔐 Vault UI: http://localhost:8200$(NC)"
else
	@powershell -Command "Write-Host 'Starting ft_transcendence...' -ForegroundColor Yellow"
	@$(DOCKER_COMPOSE) up -d
	@powershell -Command "Write-Host '✓ All services started' -ForegroundColor Green"
	@powershell -Command "Write-Host '🎮 Access the application at: https://localhost' -ForegroundColor Blue"
	@powershell -Command "Write-Host '📊 Kibana dashboard: http://localhost:5601' -ForegroundColor Blue"
	@powershell -Command "Write-Host '🔐 Vault UI: http://localhost:8200' -ForegroundColor Blue"
endif

dev: setup build up ## Complete development setup and start
	@echo "$(GREEN)🚀 Development environment ready!$(NC)"
	@echo "$(BLUE)Frontend: https://localhost$(NC)"
	@echo "$(BLUE)API: https://localhost/api$(NC)"
	@echo "$(BLUE)WebSocket: wss://localhost/ws$(NC)"
	@echo "$(YELLOW)ℹ  Run 'make setup-dashboards' after services are fully started$(NC)"

down: ## Stop all services
ifeq ($(UNAME_S),Linux)
	@echo "$(YELLOW)Stopping all services...$(NC)"
	@$(DOCKER_COMPOSE) down
	@echo "$(GREEN)✓ All services stopped$(NC)"
else
	@powershell -Command "Write-Host 'Stopping all services...' -ForegroundColor Yellow"
	@$(DOCKER_COMPOSE) down
	@powershell -Command "Write-Host '✓ All services stopped' -ForegroundColor Green"
endif

restart: down up ## Restart all services

logs: ## Show logs from all services
	@$(DOCKER_COMPOSE) logs -f

logs-service: ## Show logs from specific service (usage: make logs-service SERVICE=auth-svc)
	@$(DOCKER_COMPOSE) logs -f $(SERVICE)

clean-containers: ## Clean up containers, networks, and volumes (keeps images)
ifeq ($(UNAME_S),Linux)
	@echo "$(YELLOW)Cleaning up Docker containers and volumes...$(NC)"
	@$(DOCKER_COMPOSE) down -v --remove-orphans
	@docker system prune -f
	@echo "$(GREEN)✓ Container cleanup completed$(NC)"
else
	@powershell -Command "Write-Host 'Cleaning up Docker containers and volumes...' -ForegroundColor Yellow"
	@$(DOCKER_COMPOSE) down -v --remove-orphans
	@docker system prune -f
	@powershell -Command "Write-Host '✓ Container cleanup completed' -ForegroundColor Green"
endif

test: ## Run all tests
	@echo "$(YELLOW)Running tests...$(NC)"
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) exec auth-svc npm test
	@$(DOCKER_COMPOSE) exec users-svc npm test
	@$(DOCKER_COMPOSE) exec matchmaking-svc npm test
	@$(DOCKER_COMPOSE) exec game-svc npm test
	@$(DOCKER_COMPOSE) exec ai-svc npm test
	@$(DOCKER_COMPOSE) exec frontend npm test
	@echo "$(GREEN)✓ All tests completed$(NC)"

test-service: ## Run tests for specific service (usage: make test-service SERVICE=auth-svc)
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) exec $(SERVICE) npm test

lint: ## Run linting on all services
	@echo "$(YELLOW)Running linters...$(NC)"
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) exec auth-svc npm run lint
	@$(DOCKER_COMPOSE) exec users-svc npm run lint
	@$(DOCKER_COMPOSE) exec matchmaking-svc npm run lint
	@$(DOCKER_COMPOSE) exec game-svc npm run lint
	@$(DOCKER_COMPOSE) exec ai-svc npm run lint
	@$(DOCKER_COMPOSE) exec frontend npm run lint
	@echo "$(GREEN)✓ Linting completed$(NC)"

format: ## Format code in all services
	@echo "$(YELLOW)Formatting code...$(NC)"
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) exec auth-svc npm run format
	@$(DOCKER_COMPOSE) exec users-svc npm run format
	@$(DOCKER_COMPOSE) exec matchmaking-svc npm run format
	@$(DOCKER_COMPOSE) exec game-svc npm run format
	@$(DOCKER_COMPOSE) exec ai-svc npm run format
	@$(DOCKER_COMPOSE) exec frontend npm run format
	@echo "$(GREEN)✓ Code formatting completed$(NC)"

db-migrate: ## Run database migrations
	@echo "$(YELLOW)Running database migrations...$(NC)"
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) exec auth-svc npm run migrate
	@echo "$(GREEN)✓ Migrations completed$(NC)"

db-seed: ## Seed database with test data
	@echo "$(YELLOW)Seeding database...$(NC)"
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) exec auth-svc npm run seed
	@echo "$(GREEN)✓ Database seeded$(NC)"

db-reset: ## Reset database (drop and recreate)
	@echo "$(RED)⚠ This will destroy all data!$(NC)"
	@$(REQUIRE_COMPOSE)
	@read -p "Are you sure? [y/N] " -n 1 -r; \
                if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
                        echo "$(YELLOW)Resetting database...$(NC)"; \
                        $(DOCKER_COMPOSE) exec postgres psql -U $$(cat secrets/db_user.txt) -d ft_transcendence -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"; \
                        make db-migrate db-seed; \
                        echo "$(GREEN)✓ Database reset completed$(NC)"; \
                fi

health: ## Check health of all services
	@echo "$(YELLOW)Checking service health...$(NC)"
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) ps
	@echo "\n$(BLUE)Service endpoints:$(NC)"
	@echo "Frontend: https://localhost"
	@echo "API Gateway: https://localhost/api/health"
	@echo "Kibana: http://localhost:5601"
	@echo "Vault: http://localhost:8200"

status: ## Check project completeness and status
ifeq ($(UNAME_S),Linux)
	@chmod +x scripts/check-project-status.sh
	@./scripts/check-project-status.sh
else
	@powershell -Command "& './scripts/check-project-status.sh'"
endif

verify: ## Verify deployment is working correctly
ifeq ($(UNAME_S),Linux)
	@chmod +x scripts/verify-deployment.sh
	@./scripts/verify-deployment.sh
else
	@powershell -Command "& './scripts/verify-deployment.sh'"
endif

backup: ## Backup database and volumes
	@echo "$(YELLOW)Creating backup...$(NC)"
	@mkdir -p backups
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) exec postgres pg_dump -U $$(cat secrets/db_user.txt) ft_transcendence > backups/db_backup_$$(date +%Y%m%d_%H%M%S).sql
	@docker run --rm -v ft-transcendence_avatars-storage:/data -v $$(pwd)/backups:/backup alpine tar czf /backup/avatars_backup_$$(date +%Y%m%d_%H%M%S).tar.gz -C /data .
	@echo "$(GREEN)✓ Backup completed in ./backups/$(NC)"

restore: ## Restore database from backup (usage: make restore BACKUP=backups/db_backup_20231201_120000.sql)
	@echo "$(YELLOW)Restoring database from $(BACKUP)...$(NC)"
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) exec -T postgres psql -U $$(cat secrets/db_user.txt) ft_transcendence < $(BACKUP)
	@echo "$(GREEN)✓ Database restored$(NC)"

monitor: ## Show real-time resource usage
	@echo "$(BLUE)Real-time resource monitoring (Ctrl+C to exit):$(NC)"
	@docker stats

shell: ## Open shell in specific service (usage: make shell SERVICE=auth-svc)
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) exec $(SERVICE) /bin/sh

# Production targets
prod-build: ## Build production images
	@echo "$(YELLOW)Building production images...$(NC)"
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) -f docker-compose.yml -f docker-compose.prod.yml build
	@echo "$(GREEN)✓ Production images built$(NC)"

prod-up: ## Start production environment
	@echo "$(YELLOW)Starting production environment...$(NC)"
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) -f docker-compose.yml -f docker-compose.prod.yml up -d
	@echo "$(GREEN)✓ Production environment started$(NC)"

# Rootless cluster compatibility
rootless-setup: ## Setup for rootless container environments
	@echo "$(YELLOW)Setting up for rootless containers...$(NC)"
	@echo "CONTAINER_RUNTIME_PATH=/goinfre" >> .env
	@echo "VOLUME_STRATEGY=internal" >> .env
	@echo "$(GREEN)✓ Rootless configuration added to .env$(NC)"
	@echo "$(BLUE)ℹ For campus clusters, ensure runtime is in /goinfre or /sgoinfre$(NC)"

# Security checks
security-scan: ## Run security scans on Docker images
	@echo "$(YELLOW)Running security scans...$(NC)"
	@docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
		-v $$(pwd):/src aquasec/trivy fs --security-checks vuln /src
	@echo "$(GREEN)✓ Security scan completed$(NC)"

# Development helpers
install-deps: ## Install dependencies in all services
	@echo "$(YELLOW)Installing dependencies...$(NC)"
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) exec auth-svc npm install
	@$(DOCKER_COMPOSE) exec users-svc npm install
	@$(DOCKER_COMPOSE) exec matchmaking-svc npm install
	@$(DOCKER_COMPOSE) exec game-svc npm install
	@$(DOCKER_COMPOSE) exec ai-svc npm install
	@$(DOCKER_COMPOSE) exec frontend npm install
	@$(DOCKER_COMPOSE) exec gateway npm install
	@echo "$(GREEN)✓ Dependencies installed$(NC)"

update-deps: ## Update dependencies in all services
	@echo "$(YELLOW)Updating dependencies...$(NC)"
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) exec auth-svc npm update
	@$(DOCKER_COMPOSE) exec users-svc npm update
	@$(DOCKER_COMPOSE) exec matchmaking-svc npm update
	@$(DOCKER_COMPOSE) exec game-svc npm update
	@$(DOCKER_COMPOSE) exec ai-svc npm update
	@$(DOCKER_COMPOSE) exec frontend npm update
	@$(DOCKER_COMPOSE) exec gateway npm update
	@echo "$(GREEN)✓ Dependencies updated$(NC)"

quick-start: ## Quick start with existing images (faster)
ifeq ($(UNAME_S),Linux)
	@echo "$(BLUE)⚡ Quick starting ft_transcendence...$(NC)"
	@echo "$(YELLOW)Setting up basic configuration...$(NC)"
	@mkdir -p secrets
	@[ ! -f secrets/db_user.txt ] && echo -n 'ft_transcendence_user' > secrets/db_user.txt || true
	@[ ! -f secrets/db_password.txt ] && echo -n 'ft_transcendence_password_123' > secrets/db_password.txt || true
	@[ ! -f secrets/jwt_secret.txt ] && echo -n 'your-super-secret-jwt-key-change-this-in-production' > secrets/jwt_secret.txt || true
	@[ ! -f secrets/github_client_id.txt ] && echo -n 'your_github_client_id_here' > secrets/github_client_id.txt || true
	@[ ! -f secrets/github_client_secret.txt ] && echo -n 'your_github_client_secret_here' > secrets/github_client_secret.txt || true
	@[ ! -f secrets/vault_token.txt ] && echo -n 'dev-root-token' > secrets/vault_token.txt || true
	@echo "$(YELLOW)Starting all services...$(NC)"
	@$(DOCKER_COMPOSE) up -d
	@echo "$(GREEN)✅ ft_transcendence started!$(NC)"
	@echo "$(BLUE)🎮 Frontend: https://localhost$(NC)"
else
	@powershell -Command "Write-Host '⚡ Quick starting ft_transcendence...' -ForegroundColor Blue"
	@powershell -Command "Write-Host 'Setting up basic configuration...' -ForegroundColor Yellow"
	@powershell -Command "if (-not (Test-Path 'secrets')) { New-Item -ItemType Directory -Path 'secrets' -Force | Out-Null }"
	@powershell -Command "if (-not (Test-Path 'secrets/db_user.txt')) { 'ft_transcendence_user' | Out-File -FilePath 'secrets/db_user.txt' -Encoding utf8 -NoNewline }"
	@powershell -Command "if (-not (Test-Path 'secrets/db_password.txt')) { 'ft_transcendence_password_123' | Out-File -FilePath 'secrets/db_password.txt' -Encoding utf8 -NoNewline }"
	@powershell -Command "if (-not (Test-Path 'secrets/jwt_secret.txt')) { 'your-super-secret-jwt-key-change-this-in-production' | Out-File -FilePath 'secrets/jwt_secret.txt' -Encoding utf8 -NoNewline }"
	@powershell -Command "if (-not (Test-Path 'secrets/github_client_id.txt')) { 'your_github_client_id_here' | Out-File -FilePath 'secrets/github_client_id.txt' -Encoding utf8 -NoNewline }"
	@powershell -Command "if (-not (Test-Path 'secrets/github_client_secret.txt')) { 'your_github_client_secret_here' | Out-File -FilePath 'secrets/github_client_secret.txt' -Encoding utf8 -NoNewline }"
	@powershell -Command "if (-not (Test-Path 'secrets/vault_token.txt')) { 'dev-root-token' | Out-File -FilePath 'secrets/vault_token.txt' -Encoding utf8 -NoNewline }"
	@powershell -Command "Write-Host 'Starting all services...' -ForegroundColor Yellow"
	@$(DOCKER_COMPOSE) up -d
	@powershell -Command "Write-Host '✅ ft_transcendence started!' -ForegroundColor Green"
	@powershell -Command "Write-Host '🎮 Frontend: https://localhost' -ForegroundColor Blue"
endif

start: ## Complete setup from zero - installs dependencies, builds and starts everything
ifeq ($(UNAME_S),Linux)
	@echo "$(BLUE)🚀 Starting ft_transcendence from zero...$(NC)"
	@echo "$(YELLOW)Step 1/4: Checking Docker and Docker Compose...$(NC)"
	@command -v docker >/dev/null 2>&1 || { echo "$(RED)Docker is required!$(NC)"; exit 1; }
	@echo "$(YELLOW)Step 2/4: Setting up basic configuration...$(NC)"
	@mkdir -p secrets
	@[ ! -f secrets/db_user.txt ] && echo -n 'ft_transcendence_user' > secrets/db_user.txt || true
	@[ ! -f secrets/db_password.txt ] && echo -n 'ft_transcendence_password_123' > secrets/db_password.txt || true
	@[ ! -f secrets/jwt_secret.txt ] && echo -n 'your-super-secret-jwt-key-change-this-in-production' > secrets/jwt_secret.txt || true
	@[ ! -f secrets/github_client_id.txt ] && echo -n 'your_github_client_id_here' > secrets/github_client_id.txt || true
	@[ ! -f secrets/github_client_secret.txt ] && echo -n 'your_github_client_secret_here' > secrets/github_client_secret.txt || true
	@[ ! -f secrets/vault_token.txt ] && echo -n 'dev-root-token' > secrets/vault_token.txt || true
	@echo "$(YELLOW)Step 3/4: Building all Docker images...$(NC)"
	@echo "$(CYAN)This may take several minutes on first run...$(NC)"
	@$(DOCKER_COMPOSE) build --parallel
	@echo "$(YELLOW)Step 4/4: Starting all services...$(NC)"
	@$(DOCKER_COMPOSE) up -d --force-recreate
	@echo "$(YELLOW)Waiting for services to be ready...$(NC)"
	@sleep 15
	@echo "$(GREEN)✅ ft_transcendence is ready!$(NC)"
	@echo ""
	@echo "$(BLUE)🎮 Frontend: https://localhost$(NC)"
	@echo "$(BLUE)🔌 API: https://localhost/api$(NC)"
	@echo "$(BLUE)🎯 WebSocket: wss://localhost/ws$(NC)"
	@echo "$(BLUE)📊 Kibana: http://localhost:5601$(NC)"
	@echo "$(BLUE)🔐 Vault: http://localhost:8200$(NC)"
	@echo ""
	@echo "$(YELLOW)⚠️  Note: Update OAuth credentials in secrets/ directory for full functionality$(NC)"
	@echo "$(CYAN)ℹ  Run make health to check service status$(NC)"
else
	@powershell -Command "Write-Host '🚀 Starting ft_transcendence from zero...' -ForegroundColor Blue"
	@powershell -Command "Write-Host 'Step 1/4: Checking Docker and Docker Compose...' -ForegroundColor Yellow"
	@powershell -Command "if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { Write-Host 'Docker is required!' -ForegroundColor Red; exit 1 }"
	@powershell -Command "Write-Host 'Step 2/4: Setting up basic configuration...' -ForegroundColor Yellow"
	@powershell -Command "if (-not (Test-Path 'secrets')) { New-Item -ItemType Directory -Path 'secrets' -Force | Out-Null }"
	@powershell -Command "if (-not (Test-Path 'secrets/db_user.txt')) { 'ft_transcendence_user' | Out-File -FilePath 'secrets/db_user.txt' -Encoding utf8 -NoNewline }"
	@powershell -Command "if (-not (Test-Path 'secrets/db_password.txt')) { 'ft_transcendence_password_123' | Out-File -FilePath 'secrets/db_password.txt' -Encoding utf8 -NoNewline }"
	@powershell -Command "if (-not (Test-Path 'secrets/jwt_secret.txt')) { 'your-super-secret-jwt-key-change-this-in-production' | Out-File -FilePath 'secrets/jwt_secret.txt' -Encoding utf8 -NoNewline }"
	@powershell -Command "if (-not (Test-Path 'secrets/github_client_id.txt')) { 'your_github_client_id_here' | Out-File -FilePath 'secrets/github_client_id.txt' -Encoding utf8 -NoNewline }"
	@powershell -Command "if (-not (Test-Path 'secrets/github_client_secret.txt')) { 'your_github_client_secret_here' | Out-File -FilePath 'secrets/github_client_secret.txt' -Encoding utf8 -NoNewline }"
	@powershell -Command "if (-not (Test-Path 'secrets/vault_token.txt')) { 'dev-root-token' | Out-File -FilePath 'secrets/vault_token.txt' -Encoding utf8 -NoNewline }"
	@powershell -Command "Write-Host 'Step 3/4: Building all Docker images...' -ForegroundColor Yellow"
	@powershell -Command "Write-Host 'This may take several minutes on first run...' -ForegroundColor Cyan"
	@$(DOCKER_COMPOSE) build --parallel
	@powershell -Command "Write-Host 'Step 4/4: Starting all services...' -ForegroundColor Yellow"
	@$(DOCKER_COMPOSE) up -d --force-recreate
	@powershell -Command "Write-Host 'Waiting for services to be ready...' -ForegroundColor Yellow"
	@powershell -Command "Start-Sleep -Seconds 15"
	@powershell -Command "Write-Host '✅ ft_transcendence is ready!' -ForegroundColor Green"
	@powershell -Command "Write-Host ''"
	@powershell -Command "Write-Host '🎮 Frontend: https://localhost' -ForegroundColor Blue"
	@powershell -Command "Write-Host '🔌 API: https://localhost/api' -ForegroundColor Blue"
	@powershell -Command "Write-Host '🎯 WebSocket: wss://localhost/ws' -ForegroundColor Blue"
	@powershell -Command "Write-Host '📊 Kibana: http://localhost:5601' -ForegroundColor Blue"
	@powershell -Command "Write-Host '🔐 Vault: http://localhost:8200' -ForegroundColor Blue"
	@powershell -Command "Write-Host ''"
	@powershell -Command "Write-Host '⚠️  Note: Update OAuth credentials in secrets/ directory for full functionality' -ForegroundColor Yellow"
	@powershell -Command "Write-Host 'ℹ  Run make health to check service status' -ForegroundColor Cyan"
endif

reset: ## Stop all services and remove containers, networks, and volumes
ifeq ($(UNAME_S),Linux)
	@echo "$(RED)⚠️  Resetting ft_transcendence - this will remove all data!$(NC)"
	@echo "$(YELLOW)Stopping all services...$(NC)"
	@$(DOCKER_COMPOSE) down -v --remove-orphans --timeout 30
	@echo "$(YELLOW)Removing Docker networks...$(NC)"
	@docker network prune -f
	@echo "$(YELLOW)Removing unused volumes...$(NC)"
	@docker volume prune -f
	@echo "$(GREEN)✅ Reset completed - all services stopped and data removed$(NC)"
else
	@powershell -Command "Write-Host '⚠️  Resetting ft_transcendence - this will remove all data!' -ForegroundColor Red"
	@powershell -Command "Write-Host 'Stopping all services...' -ForegroundColor Yellow"
	@$(DOCKER_COMPOSE) down -v --remove-orphans --timeout 30
	@powershell -Command "Write-Host 'Removing Docker networks...' -ForegroundColor Yellow"
	@docker network prune -f
	@powershell -Command "Write-Host 'Removing unused volumes...' -ForegroundColor Yellow"
	@docker volume prune -f
	@powershell -Command "Write-Host '✅ Reset completed - all services stopped and data removed' -ForegroundColor Green"
endif

clean: ## Complete cleanup - removes everything including images
ifeq ($(UNAME_S),Linux)
	@echo "$(RED)⚠️  Complete cleanup - this will remove EVERYTHING!$(NC)"
	@echo "$(YELLOW)Stopping and removing all containers...$(NC)"
	@$(DOCKER_COMPOSE) down --rmi all -v --remove-orphans --timeout 30
	@echo "$(YELLOW)Removing all ft_transcendence Docker images...$(NC)"
	@docker images --format "table {{.Repository}}:{{.Tag}}" | grep -E "(ft-transcendence|trsh)" | awk '{print $$1}' | xargs -r docker rmi -f 2>/dev/null || true
	@echo "$(YELLOW)Removing unused Docker resources...$(NC)"
	@docker system prune -af --volumes
	@echo "$(YELLOW)Cleaning up generated files...$(NC)"
	@rm -f secrets/*.txt 2>/dev/null || true
	@rm -f infrastructure/reverse-proxy/ssl/*.pem infrastructure/reverse-proxy/ssl/*.key 2>/dev/null || true
	@echo "$(GREEN)✅ Complete cleanup finished - everything removed$(NC)"
else
	@powershell -Command "Write-Host '⚠️  Complete cleanup - this will remove EVERYTHING!' -ForegroundColor Red"
	@powershell -Command "Write-Host 'Stopping and removing all containers...' -ForegroundColor Yellow"
	@$(DOCKER_COMPOSE) down --rmi all -v --remove-orphans --timeout 30
	@powershell -Command "Write-Host 'Removing all ft_transcendence Docker images...' -ForegroundColor Yellow"
	@powershell -Command "docker images --format 'table {{.Repository}}:{{.Tag}}' | Select-String '(ft-transcendence|trsh)' | ForEach-Object { docker rmi -f $$_.Line.Split()[0] } 2>$$null"
	@powershell -Command "Write-Host 'Removing unused Docker resources...' -ForegroundColor Yellow"
	@docker system prune -af --volumes
	@powershell -Command "Write-Host 'Cleaning up generated files...' -ForegroundColor Yellow"
	@powershell -Command "if (Test-Path 'secrets') { Remove-Item 'secrets/*.txt' -Force -ErrorAction SilentlyContinue }"
	@powershell -Command "if (Test-Path 'infrastructure/reverse-proxy/ssl') { Remove-Item 'infrastructure/reverse-proxy/ssl/*.pem', 'infrastructure/reverse-proxy/ssl/*.key' -Force -ErrorAction SilentlyContinue }"
	@powershell -Command "Write-Host '✅ Complete cleanup finished - everything removed' -ForegroundColor Green"
endif

# Ubuntu/Linux specific commands
start-ubuntu: ## Complete setup from zero for Ubuntu - installs dependencies, builds and starts everything
	@echo "$(BLUE)🚀 Starting ft_transcendence from zero (Ubuntu)...$(NC)"
	@echo "$(YELLOW)Step 1/5: Checking Docker...$(NC)"
	@command -v docker >/dev/null 2>&1 || { echo "$(RED)Docker not installed! Install with: sudo apt install docker.io docker-compose$(NC)"; exit 1; }
	@if ! docker ps >/dev/null 2>&1; then \
		echo "$(YELLOW)Docker permission issue. Adding user to docker group...$(NC)"; \
		sudo usermod -aG docker $$USER; \
		echo "$(YELLOW)Run: newgrp docker && make start-ubuntu$(NC)"; \
		exit 1; \
	fi
	@echo "$(YELLOW)Step 2/5: Setting up secrets...$(NC)"
	@mkdir -p secrets infrastructure/reverse-proxy/ssl
	@[ ! -f secrets/db_user.txt ] && echo -n 'ft_transcendence_user' > secrets/db_user.txt || true
	@[ ! -f secrets/db_password.txt ] && openssl rand -base64 32 | tr -d '\n' > secrets/db_password.txt || true
	@[ ! -f secrets/jwt_secret.txt ] && openssl rand -base64 64 | tr -d '\n' > secrets/jwt_secret.txt || true
	@[ ! -f secrets/github_client_id.txt ] && echo -n 'your_github_client_id_here' > secrets/github_client_id.txt || true
	@[ ! -f secrets/github_client_secret.txt ] && echo -n 'your_github_client_secret_here' > secrets/github_client_secret.txt || true
	@[ ! -f secrets/google_client_id.txt ] && echo -n 'your_google_client_id_here' > secrets/google_client_id.txt || true
	@[ ! -f secrets/google_client_secret.txt ] && echo -n 'your_google_client_secret_here' > secrets/google_client_secret.txt || true
	@[ ! -f secrets/vault_token.txt ] && echo -n 'dev-root-token' > secrets/vault_token.txt || true
	@echo "$(YELLOW)Step 3/5: Generating SSL certificates...$(NC)"
	@if [ ! -f infrastructure/reverse-proxy/ssl/cert.pem ]; then \
		openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
			-keyout infrastructure/reverse-proxy/ssl/key.pem \
			-out infrastructure/reverse-proxy/ssl/cert.pem \
			-subj "/C=IT/ST=Italy/L=Rome/O=42/OU=ft_transcendence/CN=localhost" \
			-addext "subjectAltName=DNS:localhost,DNS:*.localhost,IP:127.0.0.1" 2>/dev/null; \
	fi
	@echo "$(YELLOW)Step 4/5: Building images...$(NC)"
	@$(DOCKER_COMPOSE) build --parallel
	@echo "$(YELLOW)Step 5/5: Starting services...$(NC)"
	@$(DOCKER_COMPOSE) up -d
	@echo "$(GREEN)✅ ft_transcendence ready!$(NC)"
	@echo "$(BLUE)🎮 Frontend: https://localhost$(NC)"

start-ubuntu-main: ## Main setup process (called after Docker permissions are fixed)
	@echo "$(BLUE)🚀 Continuing ft_transcendence setup with Docker permissions...$(NC)"
	@echo "$(YELLOW)Step 2/5: Setting up basic configuration...$(NC)"
	@mkdir -p secrets
	@[ ! -f secrets/db_user.txt ] && echo -n 'ft_transcendence_user' > secrets/db_user.txt || true
	@[ ! -f secrets/db_password.txt ] && echo -n 'ft_transcendence_password_123' > secrets/db_password.txt || true
	@[ ! -f secrets/jwt_secret.txt ] && echo -n 'your-super-secret-jwt-key-change-this-in-production' > secrets/jwt_secret.txt || true
	@[ ! -f secrets/github_client_id.txt ] && echo -n 'your_github_client_id_here' > secrets/github_client_id.txt || true
	@[ ! -f secrets/github_client_secret.txt ] && echo -n 'your_github_client_secret_here' > secrets/github_client_secret.txt || true
	@[ ! -f secrets/vault_token.txt ] && echo -n 'dev-root-token' > secrets/vault_token.txt || true
	@echo "$(YELLOW)Step 3/5: Generating SSL certificates...$(NC)"
	@chmod +x scripts/setup-ssl.sh
	@./scripts/setup-ssl.sh
	@echo "$(YELLOW)Step 4/5: Building all Docker images...$(NC)"
	@echo "$(CYAN)This may take several minutes on first run...$(NC)"
	@$(DOCKER_COMPOSE) build --parallel
	@echo "$(YELLOW)Step 5/5: Starting all services...$(NC)"
	@$(DOCKER_COMPOSE) up -d --force-recreate
	@echo "$(YELLOW)Waiting for services to be ready...$(NC)"
	@sleep 15
	@echo "$(GREEN)✅ ft_transcendence is ready!$(NC)"
	@echo ""
	@echo "$(BLUE)🎮 Frontend: https://localhost$(NC)"
	@echo "$(BLUE)🔌 API: https://localhost/api$(NC)"
	@echo "$(BLUE)🎯 WebSocket: wss://localhost/ws$(NC)"
	@echo "$(BLUE)📊 Kibana: http://localhost:5601$(NC)"
	@echo "$(BLUE)🔐 Vault: http://localhost:8200$(NC)"
	@echo ""
	@echo "$(YELLOW)⚠️  Note: Update OAuth credentials in secrets/ directory for full functionality$(NC)"
	@echo "$(CYAN)ℹ  Run make health to check service status$(NC)"
	@echo "$(YELLOW)Step 1/4: Checking Docker and Docker Compose...$(NC)"
	@if ! command -v docker >/dev/null 2>&1; then \
		echo "$(RED)Docker is not installed!$(NC)"; \
		echo "$(YELLOW)Would you like to install Docker? [y/N]$(NC)"; \
		read -r response; \
		if [ "$$response" = "y" ] || [ "$$response" = "Y" ]; then \
			echo "$(YELLOW)Installing Docker...$(NC)"; \
			sudo apt-get update; \
			sudo apt-get install -y ca-certificates curl gnupg lsb-release; \
			sudo mkdir -p /etc/apt/keyrings; \
			curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg; \
			echo "deb [arch=$$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $$(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null; \
			sudo apt-get update; \
			sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin; \
			sudo usermod -aG docker $$USER; \
			echo "$(GREEN)✓ Docker installed successfully!$(NC)"; \
			echo "$(YELLOW)Activating Docker group permissions...$(NC)"; \
			if ! docker ps >/dev/null 2>&1; then \
				echo "$(YELLOW)Applying group changes with newgrp docker...$(NC)"; \
				exec sg docker -c "$(MAKE) start-ubuntu-continue"; \
			fi; \
		else \
			echo "$(RED)Docker installation cancelled. Exiting...$(NC)"; \
			exit 1; \
		fi; \
	fi
	@if ! docker ps >/dev/null 2>&1; then \
		echo "$(YELLOW)Docker permissions issue detected. Trying to fix...$(NC)"; \
		if groups | grep -q docker; then \
			echo "$(YELLOW)User is in docker group but permissions not active. Activating...$(NC)"; \
			sg docker -c "$(MAKE) start-ubuntu-continue" && exit 0; \
		else \
			echo "$(YELLOW)User not in docker group. Adding user to docker group...$(NC)"; \
			echo "$(YELLOW)This requires sudo privileges:$(NC)"; \
			sudo usermod -aG docker $$USER; \
			echo "$(GREEN)✓ User added to docker group$(NC)"; \
			echo "$(YELLOW)Activating group permissions...$(NC)"; \
			sg docker -c "$(MAKE) start-ubuntu-continue" && exit 0; \
		fi; \
	fi
	@echo "$(YELLOW)Step 2/4: Setting up basic configuration...$(NC)"
	@mkdir -p secrets
	@[ ! -f secrets/db_user.txt ] && echo -n 'ft_transcendence_user' > secrets/db_user.txt || true
	@[ ! -f secrets/db_password.txt ] && echo -n 'ft_transcendence_password_123' > secrets/db_password.txt || true
	@[ ! -f secrets/jwt_secret.txt ] && echo -n 'your-super-secret-jwt-key-change-this-in-production' > secrets/jwt_secret.txt || true
	@[ ! -f secrets/github_client_id.txt ] && echo -n 'your_github_client_id_here' > secrets/github_client_id.txt || true
	@[ ! -f secrets/github_client_secret.txt ] && echo -n 'your_github_client_secret_here' > secrets/github_client_secret.txt || true
	@[ ! -f secrets/vault_token.txt ] && echo -n 'dev-root-token' > secrets/vault_token.txt || true
	@echo "$(YELLOW)Step 3/4: Building all Docker images...$(NC)"
	@echo "$(CYAN)This may take several minutes on first run...$(NC)"
	@$(DOCKER_COMPOSE) build --parallel
	@echo "$(YELLOW)Step 4/4: Starting all services...$(NC)"
	@$(DOCKER_COMPOSE) up -d --force-recreate
	@echo "$(YELLOW)Waiting for services to be ready...$(NC)"
	@sleep 15
	@echo "$(GREEN)✅ ft_transcendence is ready!$(NC)"
	@echo ""
	@echo "$(BLUE)🎮 Frontend: https://localhost$(NC)"
	@echo "$(BLUE)🔌 API: https://localhost/api$(NC)"
	@echo "$(BLUE)🎯 WebSocket: wss://localhost/ws$(NC)"
	@echo "$(BLUE)📊 Kibana: http://localhost:5601$(NC)"
	@echo "$(BLUE)🔐 Vault: http://localhost:8200$(NC)"
	@echo ""
	@echo "$(YELLOW)⚠️  Note: Update OAuth credentials in secrets/ directory for full functionality$(NC)"
	@echo "$(CYAN)ℹ  Run make health to check service status$(NC)"

start-ubuntu-continue: ## Internal target for continuing setup after Docker group activation
	@echo "$(BLUE)🚀 Continuing ft_transcendence setup with Docker permissions...$(NC)"
	@echo "$(YELLOW)Step 2/4: Setting up basic configuration...$(NC)"
	@mkdir -p secrets
	@[ ! -f secrets/db_user.txt ] && echo -n 'ft_transcendence_user' > secrets/db_user.txt || true
	@[ ! -f secrets/db_password.txt ] && echo -n 'ft_transcendence_password_123' > secrets/db_password.txt || true
	@[ ! -f secrets/jwt_secret.txt ] && echo -n 'your-super-secret-jwt-key-change-this-in-production' > secrets/jwt_secret.txt || true
	@[ ! -f secrets/github_client_id.txt ] && echo -n 'your_github_client_id_here' > secrets/github_client_id.txt || true
	@[ ! -f secrets/github_client_secret.txt ] && echo -n 'your_github_client_secret_here' > secrets/github_client_secret.txt || true
	@[ ! -f secrets/vault_token.txt ] && echo -n 'dev-root-token' > secrets/vault_token.txt || true
	@echo "$(YELLOW)Step 3/4: Building all Docker images...$(NC)"
	@echo "$(CYAN)This may take several minutes on first run...$(NC)"
	@$(DOCKER_COMPOSE) build --parallel
	@echo "$(YELLOW)Step 4/4: Starting all services...$(NC)"
	@$(DOCKER_COMPOSE) up -d --force-recreate
	@echo "$(YELLOW)Waiting for services to be ready...$(NC)"
	@sleep 15
	@echo "$(GREEN)✅ ft_transcendence is ready!$(NC)"
	@echo ""
	@echo "$(BLUE)🎮 Frontend: https://localhost$(NC)"
	@echo "$(BLUE)🔌 API: https://localhost/api$(NC)"
	@echo "$(BLUE)🎯 WebSocket: wss://localhost/ws$(NC)"
	@echo "$(BLUE)📊 Kibana: http://localhost:5601$(NC)"
	@echo "$(BLUE)🔐 Vault: http://localhost:8200$(NC)"
	@echo ""
	@echo "$(YELLOW)⚠️  Note: Update OAuth credentials in secrets/ directory for full functionality$(NC)"
	@echo "$(CYAN)ℹ  Run make health to check service status$(NC)"

quick-start-ubuntu: ## Quick start with existing images for Ubuntu (faster)
	@echo "$(BLUE)⚡ Quick starting ft_transcendence (Ubuntu)...$(NC)"
	@mkdir -p secrets infrastructure/reverse-proxy/ssl
	@[ ! -f secrets/db_user.txt ] && echo -n 'ft_transcendence_user' > secrets/db_user.txt || true
	@[ ! -f secrets/db_password.txt ] && echo -n 'ft_transcendence_password_123' > secrets/db_password.txt || true
	@[ ! -f secrets/jwt_secret.txt ] && echo -n 'your-super-secret-jwt-key-change-this-in-production' > secrets/jwt_secret.txt || true
	@[ ! -f secrets/github_client_id.txt ] && echo -n 'your_github_client_id_here' > secrets/github_client_id.txt || true
	@[ ! -f secrets/github_client_secret.txt ] && echo -n 'your_github_client_secret_here' > secrets/github_client_secret.txt || true
	@[ ! -f secrets/google_client_id.txt ] && echo -n 'your_google_client_id_here' > secrets/google_client_id.txt || true
	@[ ! -f secrets/google_client_secret.txt ] && echo -n 'your_google_client_secret_here' > secrets/google_client_secret.txt || true
	@[ ! -f secrets/vault_token.txt ] && echo -n 'dev-root-token' > secrets/vault_token.txt || true
	@if [ ! -f infrastructure/reverse-proxy/ssl/cert.pem ]; then \
		openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
			-keyout infrastructure/reverse-proxy/ssl/key.pem \
			-out infrastructure/reverse-proxy/ssl/cert.pem \
			-subj "/C=IT/ST=Italy/L=Rome/O=42/OU=ft_transcendence/CN=localhost" \
			-addext "subjectAltName=DNS:localhost,DNS:*.localhost,IP:127.0.0.1" 2>/dev/null; \
	fi
	@$(DOCKER_COMPOSE) up -d
	@echo "$(GREEN)✅ ft_transcendence started!$(NC)"
	@echo "$(BLUE)🎮 Frontend: https://localhost$(NC)"

up-ubuntu: ## Start all services for Ubuntu (single command deployment)
	@echo "$(YELLOW)Starting ft_transcendence (Ubuntu)...$(NC)"
	@$(DOCKER_COMPOSE) up -d
	@echo "$(GREEN)✓ All services started$(NC)"
	@echo "$(BLUE)🎮 Access the application at: https://localhost$(NC)"
	@echo "$(BLUE)📊 Kibana dashboard: http://localhost:5601$(NC)"
	@echo "$(BLUE)🔐 Vault UI: http://localhost:8200$(NC)"

build-ubuntu: ## Build all Docker images for Ubuntu
	@echo "$(YELLOW)Building Docker images (Ubuntu)...$(NC)"
	@$(DOCKER_COMPOSE) build --parallel
	@echo "$(GREEN)✓ All images built successfully$(NC)"

dev-ubuntu: setup build-ubuntu up-ubuntu ## Complete development setup and start for Ubuntu
	@echo "$(GREEN)🚀 Development environment ready! (Ubuntu)$(NC)"
	@echo "$(BLUE)Frontend: https://localhost$(NC)"
	@echo "$(BLUE)API: https://localhost/api$(NC)"
	@echo "$(BLUE)WebSocket: wss://localhost/ws$(NC)"
	@echo "$(YELLOW)ℹ  Run 'make setup-dashboards' after services are fully started$(NC)"

first-run-ubuntu: ## First run setup - ensures clean database with all migrations (Ubuntu)
	@echo "$(BLUE)🎯 First Run Setup - Clean Database Initialization$(NC)"
	@echo "$(YELLOW)This will remove any existing data and start fresh$(NC)"
	@echo ""
	@echo "$(YELLOW)Step 1/3: Cleaning up old data...$(NC)"
	@$(DOCKER_COMPOSE) down -v --remove-orphans --timeout 30 2>/dev/null || true
	@docker volume rm trsh_postgres-data 2>/dev/null || true
	@echo "$(GREEN)✓ Old data removed$(NC)"
	@echo "$(YELLOW)Step 2/3: Setting up secrets and SSL...$(NC)"
	@mkdir -p secrets infrastructure/reverse-proxy/ssl
	@[ ! -f secrets/db_user.txt ] && echo -n 'ft_transcendence_user' > secrets/db_user.txt || true
	@[ ! -f secrets/db_password.txt ] && (command -v openssl >/dev/null 2>&1 && openssl rand -base64 32 | tr -d '\n' > secrets/db_password.txt || echo -n 'ft_transcendence_password_123' > secrets/db_password.txt) || true
	@[ ! -f secrets/jwt_secret.txt ] && (command -v openssl >/dev/null 2>&1 && openssl rand -base64 64 | tr -d '\n' > secrets/jwt_secret.txt || echo -n 'your-super-secret-jwt-key-change-this-in-production' > secrets/jwt_secret.txt) || true
	@[ ! -f secrets/github_client_id.txt ] && echo -n 'your_github_client_id_here' > secrets/github_client_id.txt || true
	@[ ! -f secrets/github_client_secret.txt ] && echo -n 'your_github_client_secret_here' > secrets/github_client_secret.txt || true
	@[ ! -f secrets/google_client_id.txt ] && echo -n 'your_google_client_id_here' > secrets/google_client_id.txt || true
	@[ ! -f secrets/google_client_secret.txt ] && echo -n 'your_google_client_secret_here' > secrets/google_client_secret.txt || true
	@[ ! -f secrets/vault_token.txt ] && echo -n 'dev-root-token' > secrets/vault_token.txt || true
	@if [ ! -f infrastructure/reverse-proxy/ssl/cert.pem ]; then \
		openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
			-keyout infrastructure/reverse-proxy/ssl/key.pem \
			-out infrastructure/reverse-proxy/ssl/cert.pem \
			-subj "/C=IT/ST=Italy/L=Rome/O=42/OU=ft_transcendence/CN=localhost" \
			-addext "subjectAltName=DNS:localhost,DNS:*.localhost,IP:127.0.0.1" 2>/dev/null; \
	fi
	@echo "$(GREEN)✓ Secrets and SSL ready$(NC)"
	@echo "$(YELLOW)Step 3/3: Starting services with fresh database...$(NC)"
	@$(DOCKER_COMPOSE) up -d
	@echo "$(YELLOW)Waiting for database initialization (this takes ~30 seconds)...$(NC)"
	@sleep 35
	@echo ""
	@echo "$(GREEN)✅ ft_transcendence is ready with clean database!$(NC)"
	@echo ""
	@echo "$(BLUE)👤 Admin Login:$(NC)"
	@echo "   Email: $(GREEN)admin@pong.com$(NC)"
	@echo "   Password: $(GREEN)admin123$(NC)"
	@echo ""
	@echo "$(BLUE)🎮 Frontend: https://localhost$(NC)"
	@echo "$(BLUE)🔌 API: https://localhost/api$(NC)"
	@echo ""
	@echo "$(CYAN)Verifying database migrations...$(NC)"
	@docker logs ft-transcendence-db 2>&1 | tail -20

reset-ubuntu: ## Stop all services and remove containers, networks, and volumes for Ubuntu
	@echo "$(RED)⚠️  Resetting ft_transcendence - this will remove all data! (Ubuntu)$(NC)"
	@echo "$(YELLOW)Stopping all services...$(NC)"
	@$(DOCKER_COMPOSE) down -v --remove-orphans --timeout 30
	@echo "$(YELLOW)Removing Docker networks...$(NC)"
	@docker network prune -f
	@echo "$(YELLOW)Removing unused volumes...$(NC)"
	@docker volume prune -f
	@echo "$(GREEN)✅ Reset completed - all services stopped and data removed$(NC)"

clean-ubuntu: ## Complete cleanup for Ubuntu - removes everything including images
	@echo "$(RED)⚠️  Complete cleanup - this will remove EVERYTHING! (Ubuntu)$(NC)"
	@echo "$(YELLOW)Stopping and removing all containers...$(NC)"
	@$(DOCKER_COMPOSE) down --rmi all -v --remove-orphans --timeout 30
	@echo "$(YELLOW)Removing all ft_transcendence Docker images...$(NC)"
	@docker images --format "table {{.Repository}}:{{.Tag}}" | grep -E "(ft-transcendence|trsh)" | awk '{print $$1}' | xargs -r docker rmi -f 2>/dev/null || true
	@echo "$(YELLOW)Removing unused Docker resources...$(NC)"
	@docker system prune -af --volumes
	@echo "$(YELLOW)Cleaning up generated files...$(NC)"
	@rm -f infrastructure/reverse-proxy/ssl/*.pem infrastructure/reverse-proxy/ssl/*.key 2>/dev/null || true
	@echo "$(GREEN)✅ Complete cleanup finished - everything removed$(NC)"

health-ubuntu: ## Check health of all services for Ubuntu
	@echo "$(YELLOW)Checking service health (Ubuntu)...$(NC)"
	@$(DOCKER_COMPOSE) ps
	@echo ""
	@echo "$(BLUE)Service endpoints:$(NC)"
	@echo "Frontend: https://localhost"
	@echo "API Gateway: https://localhost/api/health"
	@echo "Kibana: http://localhost:5601"
	@echo "Vault: http://localhost:8200"
	@echo ""
	@echo "$(CYAN)🌐 Remote Access:$(NC)"
	@HOST_IP=$$(hostname -I | awk '{print $$1}' 2>/dev/null || echo ""); \
	if [ -n "$$HOST_IP" ]; then \
		echo "Remote Frontend: https://$$HOST_IP"; \
		echo "Remote API: https://$$HOST_IP/api/health"; \
		echo "Remote Multiplayer: https://$$HOST_IP/lobby"; \
	else \
		echo "Host IP not detected"; \
	fi

verify-db-ubuntu: ## Verify database setup and migrations for Ubuntu
	@echo "$(BLUE)🔍 Verifying database configuration...$(NC)"
	@bash scripts/verify-database.sh

logs-ubuntu: ## Show logs from all services for Ubuntu
	@$(DOCKER_COMPOSE) logs -f

monitor-ubuntu: ## Show real-time resource usage for Ubuntu
	@echo "$(BLUE)Real-time resource monitoring (Ctrl+C to exit):$(NC)"
	@docker stats

test-remote: ## Test remote multiplayer configuration
	@echo "$(YELLOW)Testing remote multiplayer configuration...$(NC)"
	@HOST_IP=$$(hostname -I | awk '{print $$1}' 2>/dev/null || echo ""); \
	if [ -n "$$HOST_IP" ]; then \
		echo "$(BLUE)Testing local API...$(NC)"; \
		if curl -k -s --connect-timeout 5 https://localhost/api/health > /dev/null 2>&1; then \
			echo "$(GREEN)✓ Local API accessible$(NC)"; \
		else \
			echo "$(RED)✗ Local API not accessible$(NC)"; \
		fi; \
		echo "$(BLUE)Testing remote API...$(NC)"; \
		if curl -k -s --connect-timeout 5 https://$$HOST_IP/api/health > /dev/null 2>&1; then \
			echo "$(GREEN)✓ Remote API accessible at $$HOST_IP$(NC)"; \
		else \
			echo "$(RED)✗ Remote API not accessible at $$HOST_IP$(NC)"; \
		fi; \
		echo "$(BLUE)Testing game room creation...$(NC)"; \
		ROOM_RESPONSE=$$(curl -k -s -X POST https://localhost/api/game/rooms \
			-H "Content-Type: application/json" \
			-d '{"name":"Test Room"}' \
			-H "x-user-id: 999" \
			-H "x-user-name: test" 2>/dev/null || echo "failed"); \
		if echo "$$ROOM_RESPONSE" | grep -q "roomId"; then \
			echo "$(GREEN)✓ Game room creation works$(NC)"; \
		else \
			echo "$(RED)✗ Game room creation failed$(NC)"; \
		fi; \
		echo ""; \
		echo "$(CYAN)🎮 Multiplayer Access URLs:$(NC)"; \
		echo "   Local:  https://localhost/lobby"; \
		echo "   Remote: https://$$HOST_IP/lobby"; \
	else \
		echo "$(RED)Could not detect host IP address$(NC)"; \
	fi

# Admin panel testing
admin-demo: ## Create demo users for admin panel testing
	@echo "$(YELLOW)Creating demo users for admin panel...$(NC)"
	@chmod +x test-admin.sh
	@./test-admin.sh
	@echo "$(GREEN)✅ Demo users created!$(NC)"
	@echo "$(BLUE)🔧 Go to https://localhost/admin to test the admin panel$(NC)"

admin-panel: up admin-demo ## Start services and create demo users for admin testing
	@echo "$(GREEN)🔧 Admin panel ready for testing!$(NC)"
	@echo "$(BLUE)Open: https://localhost/admin$(NC)"

db-users: ## Show all users in database
	@echo "$(BLUE)📊 Users in database:$(NC)"
	@docker exec -it ft-transcendence-db psql -U transcendence_user -d ft_transcendence \
		-c "SELECT id, email, display_name, is_active, created_at FROM users ORDER BY id;"

db-user: ## Show specific user (usage: make db-user ID=2 or EMAIL=user@test.com)
ifdef ID
	@docker exec -it ft-transcendence-db psql -U transcendence_user -d ft_transcendence \
		-c "SELECT * FROM users WHERE id = $(ID);"
else ifdef EMAIL
	@docker exec -it ft-transcendence-db psql -U transcendence_user -d ft_transcendence \
		-c "SELECT * FROM users WHERE email = '$(EMAIL)';"
else
	@echo "$(RED)Usage: make db-user ID=2 or make db-user EMAIL=user@test.com$(NC)"
endif

db-count: ## Count users by status
	@echo "$(BLUE)📊 User count by status:$(NC)"
	@docker exec -it ft-transcendence-db psql -U transcendence_user -d ft_transcendence \
		-c "SELECT is_active, COUNT(*) as count FROM users GROUP BY is_active;"

# Sample data generation
sample-data: ## Generate sample data for testing (users, matches, stats)
	@echo "$(YELLOW)Generating sample data...$(NC)"
	@docker exec -i ft-transcendence-db psql -U ft_transcendence_user -d ft_transcendence < scripts/generate-sample-data.sql
	@echo "$(GREEN)✅ Sample data generated!$(NC)"
	@echo "$(BLUE)📊 Sample users created: alice@example.com, bob@example.com, charlie@example.com, diana@example.com, eve@example.com$(NC)"
	@echo "$(BLUE)🔑 Password for all sample users: password123$(NC)"

elk-data: ## Initialize ELK Stack with sample log data
	@echo "$(YELLOW)Initializing ELK Stack with sample data...$(NC)"
	@chmod +x scripts/init-elk-data.sh
	@./scripts/init-elk-data.sh
	@echo "$(GREEN)✅ ELK Stack initialized with sample data!$(NC)"
	@echo "$(BLUE)🔍 View logs in Kibana: http://localhost:5601$(NC)"

test-elk: ## Test ELK Stack with real application logs
	@echo "$(YELLOW)Testing ELK Stack with real application logs...$(NC)"
	@chmod +x scripts/test-elk-real-logs.sh
	@./scripts/test-elk-real-logs.sh
	@echo "$(GREEN)✅ ELK Stack tested with real logs!$(NC)"

init-all-data: sample-data elk-data ## Generate all sample data (database + ELK)
	@echo "$(GREEN)✅ All sample data initialized!$(NC)"

test-all: test-elk ## Test all integrations (ELK logging, etc.)
	@echo "$(GREEN)✅ All tests completed!$(NC)"

test-clean: ## Test complete deployment in clean environment
	@echo "$(YELLOW)Testing complete deployment in clean environment...$(NC)"
	@chmod +x scripts/test-clean-environment.sh
	@./scripts/test-clean-environment.sh

# Convenience aliases for Ubuntu
ubuntu: start-ubuntu ## Alias for start-ubuntu
ubuntu-quick: quick-start-ubuntu ## Alias for quick-start-ubuntu
ubuntu-reset: reset-ubuntu ## Alias for reset-ubuntu
ubuntu-clean: clean-ubuntu ## Alias for clean-ubuntu

# ELK Stack testing and management
elk-status: ## Check ELK stack status
	@echo "$(YELLOW)Checking ELK stack status...$(NC)"
	@$(REQUIRE_COMPOSE)
	@echo "$(BLUE)Elasticsearch:$(NC)"
	@curl -s http://localhost:9200/_cluster/health?pretty || echo "$(RED)Elasticsearch not accessible$(NC)"
	@echo "$(BLUE)Logstash:$(NC)"
	@curl -s http://localhost:9600/_node/stats?pretty | head -10 || echo "$(RED)Logstash not accessible$(NC)"
	@echo "$(BLUE)Kibana:$(NC)"
	@curl -s http://localhost:5601/api/status | head -5 || echo "$(RED)Kibana not accessible$(NC)"

elk-logs: ## Show ELK stack logs
	@echo "$(YELLOW)Showing ELK stack logs...$(NC)"
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) logs elasticsearch logstash kibana

elk-test: ## Test ELK logging integration
	@echo "$(YELLOW)Testing ELK logging integration...$(NC)"
	@$(REQUIRE_COMPOSE)
	@echo "$(BLUE)Sending test log to Logstash...$(NC)"
	@curl -X POST http://localhost:8080 \
		-H "Content-Type: application/json" \
		-d '{"timestamp":"$(shell date -u +%Y-%m-%dT%H:%M:%S.%3NZ)","level":"info","service":"test","message":"ELK integration test","component":"makefile"}' \
		&& echo "$(GREEN)✓ Test log sent successfully$(NC)" \
		|| echo "$(RED)✗ Failed to send test log$(NC)"
	@echo "$(BLUE)Checking if log appears in Elasticsearch...$(NC)"
	@sleep 5
	@curl -s "http://localhost:9200/ft-transcendence-*/_search?q=message:ELK%20integration%20test&pretty" | grep -q "ELK integration test" \
		&& echo "$(GREEN)✓ Test log found in Elasticsearch$(NC)" \
		|| echo "$(RED)✗ Test log not found in Elasticsearch$(NC)"

elk-init: ## Initialize ELK stack with index patterns and dashboards
	@echo "$(YELLOW)Initializing ELK stack...$(NC)"
	@$(REQUIRE_COMPOSE)
	@chmod +x infrastructure/elk/init-elk.sh
	@docker run --rm --network ft-transcendence_elk-net \
		-v $(PWD)/infrastructure/elk:/usr/share/elk \
		alpine/curl:latest sh -c "cd /usr/share/elk && ./init-elk.sh"

elk-reset: ## Reset ELK data (removes all logs)
	@echo "$(RED)⚠️  This will remove all ELK data!$(NC)"
	@read -p "Are you sure? [y/N] " -n 1 -r; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		echo "$(YELLOW)Stopping ELK services...$(NC)"; \
		$(DOCKER_COMPOSE) stop elasticsearch logstash kibana; \
		echo "$(YELLOW)Removing ELK volumes...$(NC)"; \
		docker volume rm ft-transcendence_elasticsearch-data 2>/dev/null || true; \
		echo "$(YELLOW)Restarting ELK services...$(NC)"; \
		$(DOCKER_COMPOSE) up -d elasticsearch logstash kibana; \
		echo "$(GREEN)✓ ELK data reset completed$(NC)"; \
	fi

elk-dashboard: ## Open Kibana dashboard
	@echo "$(BLUE)Opening Kibana dashboard...$(NC)"
	@echo "$(CYAN)Kibana URL: http://localhost:5601$(NC)"
	@echo "$(CYAN)Create index pattern: ft-transcendence-*$(NC)"
	@echo "$(CYAN)Time field: @timestamp$(NC)"
ifeq ($(UNAME_S),Linux)
	@command -v xdg-open >/dev/null && xdg-open http://localhost:5601 || echo "$(YELLOW)Please open http://localhost:5601 manually$(NC)"
else
	@start http://localhost:5601 2>/dev/null || echo "$(YELLOW)Please open http://localhost:5601 manually$(NC)"
endif

# Profile loading fix
fix-profile: ## Fix profile loading issue by restarting users service
	@echo "$(YELLOW)Fixing profile loading issue...$(NC)"
	@$(REQUIRE_COMPOSE)
	@$(DOCKER_COMPOSE) restart users-svc
	@echo "$(GREEN)✓ Users service restarted$(NC)"


