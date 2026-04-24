#!/bin/bash

# ft_transcendence Build Readiness Verification Script
# This script checks if all necessary files and configurations are in place

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔍 Verifying ft_transcendence build readiness...${NC}\n"

ERRORS=0
WARNINGS=0

# Function to check file exists
check_file() {
    if [ -f "$1" ]; then
        echo -e "${GREEN}✓${NC} $1"
        return 0
    else
        echo -e "${RED}✗${NC} $1 ${RED}(MISSING)${NC}"
        ((ERRORS++))
        return 1
    fi
}

# Function to check directory exists
check_dir() {
    if [ -d "$1" ]; then
        echo -e "${GREEN}✓${NC} $1/"
        return 0
    else
        echo -e "${RED}✗${NC} $1/ ${RED}(MISSING)${NC}"
        ((ERRORS++))
        return 1
    fi
}

# Function to check file has content
check_file_content() {
    if [ -f "$1" ] && [ -s "$1" ]; then
        echo -e "${GREEN}✓${NC} $1 ${GREEN}(has content)${NC}"
        return 0
    elif [ -f "$1" ]; then
        echo -e "${YELLOW}⚠${NC} $1 ${YELLOW}(empty)${NC}"
        ((WARNINGS++))
        return 1
    else
        echo -e "${RED}✗${NC} $1 ${RED}(MISSING)${NC}"
        ((ERRORS++))
        return 1
    fi
}

echo -e "${YELLOW}📋 Checking core configuration files...${NC}"
check_file "docker-compose.yml"
check_file "Makefile"
check_file ".gitignore"
echo ""

echo -e "${YELLOW}🔐 Checking secrets directory...${NC}"
check_dir "secrets"
check_file_content "secrets/db_user.txt"
check_file_content "secrets/db_password.txt"
check_file_content "secrets/jwt_secret.txt"
check_file_content "secrets/github_client_id.txt"
check_file_content "secrets/github_client_secret.txt"
check_file_content "secrets/google_client_id.txt"
check_file_content "secrets/google_client_secret.txt"
check_file_content "secrets/vault_token.txt"
echo ""

echo -e "${YELLOW}🔒 Checking SSL certificates...${NC}"
check_dir "infrastructure/reverse-proxy/ssl"
check_file "infrastructure/reverse-proxy/ssl/cert.pem"
check_file "infrastructure/reverse-proxy/ssl/key.pem"
echo ""

echo -e "${YELLOW}🐳 Checking Dockerfiles...${NC}"
check_file "frontend/Dockerfile"
check_file "gateway/Dockerfile"
check_file "backend/auth-svc/Dockerfile"
check_file "backend/users-svc/Dockerfile"
check_file "backend/matchmaking-svc/Dockerfile"
check_file "backend/game-svc/Dockerfile"
check_file "backend/ai-svc/Dockerfile"
check_file "infrastructure/reverse-proxy/Dockerfile"
echo ""

echo -e "${YELLOW}📦 Checking package.json files...${NC}"
check_file "frontend/package.json"
check_file "gateway/package.json"
check_file "backend/auth-svc/package.json"
check_file "backend/users-svc/package.json"
check_file "backend/matchmaking-svc/package.json"
check_file "backend/game-svc/package.json"
check_file "backend/ai-svc/package.json"
echo ""

echo -e "${YELLOW}🗄️ Checking database files...${NC}"
check_file "db/init.sql"
check_file "db/run-migrations.sql"
check_dir "db/migrations"
echo ""

echo -e "${YELLOW}🌐 Checking frontend files...${NC}"
check_file "frontend/index.html"
check_file "frontend/vite.config.ts"
check_file "frontend/tsconfig.json"
check_file "frontend/nginx.conf"
check_dir "frontend/src"
echo ""

echo -e "${YELLOW}🔧 Checking infrastructure files...${NC}"
check_file "infrastructure/reverse-proxy/nginx.conf"
check_dir "infrastructure/elk"
check_dir "infrastructure/vault"
echo ""

echo -e "${YELLOW}🧪 Checking for TypeScript source files...${NC}"
if [ -d "frontend/src" ] && [ "$(find frontend/src -name '*.ts' -o -name '*.tsx' | wc -l)" -gt 0 ]; then
    echo -e "${GREEN}✓${NC} Frontend TypeScript sources found"
else
    echo -e "${RED}✗${NC} Frontend TypeScript sources missing"
    ((ERRORS++))
fi

if [ -d "gateway/src" ] && [ "$(find gateway/src -name '*.ts' | wc -l)" -gt 0 ]; then
    echo -e "${GREEN}✓${NC} Gateway TypeScript sources found"
else
    echo -e "${RED}✗${NC} Gateway TypeScript sources missing"
    ((ERRORS++))
fi

for svc in auth-svc users-svc matchmaking-svc game-svc ai-svc; do
    if [ -d "backend/$svc/src" ] && [ "$(find backend/$svc/src -name '*.ts' | wc -l)" -gt 0 ]; then
        echo -e "${GREEN}✓${NC} $svc TypeScript sources found"
    else
        echo -e "${RED}✗${NC} $svc TypeScript sources missing"
        ((ERRORS++))
    fi
done
echo ""

echo -e "${YELLOW}🔍 Checking Docker Compose configuration...${NC}"
if docker compose config > /dev/null 2>&1; then
    echo -e "${GREEN}✓${NC} docker-compose.yml is valid"
else
    echo -e "${RED}✗${NC} docker-compose.yml has errors"
    ((ERRORS++))
fi
echo ""

echo -e "${YELLOW}📊 Summary:${NC}"
echo -e "  Errors: ${RED}$ERRORS${NC}"
echo -e "  Warnings: ${YELLOW}$WARNINGS${NC}"
echo ""

if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}✅ Build readiness check PASSED!${NC}"
    echo -e "${BLUE}You can safely run: make start-ubuntu${NC}"
    exit 0
else
    echo -e "${RED}❌ Build readiness check FAILED!${NC}"
    echo -e "${YELLOW}Please fix the errors above before building.${NC}"
    exit 1
fi
