#!/bin/bash

# Test deployment after setup
# Run this after services are started to verify everything works

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${BLUE}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  ft_transcendence Deployment Test                     ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════╝${NC}"
echo ""

TESTS_PASSED=0
TESTS_FAILED=0

# Function to test endpoint
test_endpoint() {
    local name=$1
    local url=$2
    local expected=$3

    echo -n "Testing $name... "

    if curl -k -s --connect-timeout 5 "$url" | grep -q "$expected"; then
        echo -e "${GREEN}✓ PASS${NC}"
        TESTS_PASSED=$((TESTS_PASSED + 1))
        return 0
    else
        echo -e "${RED}✗ FAIL${NC}"
        TESTS_FAILED=$((TESTS_FAILED + 1))
        return 1
    fi
}

# Function to test port
test_port() {
    local name=$1
    local port=$2

    echo -n "Testing port $port ($name)... "

    if netstat -tuln 2>/dev/null | grep -q ":$port " || ss -tuln 2>/dev/null | grep -q ":$port "; then
        echo -e "${GREEN}✓ LISTENING${NC}"
        TESTS_PASSED=$((TESTS_PASSED + 1))
        return 0
    else
        echo -e "${RED}✗ NOT LISTENING${NC}"
        TESTS_FAILED=$((TESTS_FAILED + 1))
        return 1
    fi
}

# Function to test container
test_container() {
    local name=$1

    echo -n "Testing container $name... "

    if docker ps --format "{{.Names}}" | grep -q "$name"; then
        echo -e "${GREEN}✓ RUNNING${NC}"
        TESTS_PASSED=$((TESTS_PASSED + 1))
        return 0
    else
        echo -e "${RED}✗ NOT RUNNING${NC}"
        TESTS_FAILED=$((TESTS_FAILED + 1))
        return 1
    fi
}

echo -e "${CYAN}[1/4] Testing Docker containers...${NC}"
test_container "ft-transcendence-proxy"
test_container "ft-transcendence-frontend"
test_container "ft-transcendence-gateway"
test_container "ft-transcendence-auth"
test_container "ft-transcendence-users"
test_container "ft-transcendence-matchmaking"
test_container "ft-transcendence-game"
test_container "ft-transcendence-ai"
test_container "ft-transcendence-db"
test_container "ft-transcendence-redis"
test_container "ft-transcendence-elasticsearch"
test_container "ft-transcendence-logstash"
test_container "ft-transcendence-kibana"
test_container "ft-transcendence-vault"
echo ""

echo -e "${CYAN}[2/4] Testing network ports...${NC}"
test_port "HTTPS" 443
test_port "HTTP" 80
test_port "Kibana" 5601
test_port "Vault" 8200
test_port "Elasticsearch" 9200
echo ""

echo -e "${CYAN}[3/4] Testing HTTP endpoints...${NC}"
test_endpoint "Frontend HTTPS" "https://localhost" "<!DOCTYPE html>"
test_endpoint "API Health" "https://localhost/api/health" "ok"
test_endpoint "Elasticsearch" "http://localhost:9200" "cluster_name"
test_endpoint "Kibana" "http://localhost:5601/api/status" "available"
test_endpoint "Vault" "http://localhost:8200/v1/sys/health" "initialized"
echo ""

echo -e "${CYAN}[4/4] Testing database connection...${NC}"
echo -n "Testing PostgreSQL... "
if docker exec ft-transcendence-db pg_isready -U ft_transcendence_user >/dev/null 2>&1; then
    echo -e "${GREEN}✓ READY${NC}"
    TESTS_PASSED=$((TESTS_PASSED + 1))
else
    echo -e "${RED}✗ NOT READY${NC}"
    TESTS_FAILED=$((TESTS_FAILED + 1))
fi

echo -n "Testing Redis... "
if docker exec ft-transcendence-redis redis-cli ping 2>/dev/null | grep -q "PONG"; then
    echo -e "${GREEN}✓ READY${NC}"
    TESTS_PASSED=$((TESTS_PASSED + 1))
else
    echo -e "${RED}✗ NOT READY${NC}"
    TESTS_FAILED=$((TESTS_FAILED + 1))
fi
echo ""

# Summary
echo -e "${BLUE}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  Test Results                                          ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${GREEN}Passed: $TESTS_PASSED${NC}"
echo -e "${RED}Failed: $TESTS_FAILED${NC}"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}✅ All tests passed! Deployment is successful.${NC}"
    echo ""
    echo -e "${CYAN}🎮 Access the application:${NC}"
    echo -e "   ${GREEN}https://localhost${NC}"
    echo ""
    echo -e "${CYAN}📊 Access Kibana:${NC}"
    echo -e "   ${GREEN}http://localhost:5601${NC}"
    echo ""
    echo -e "${CYAN}🔐 Access Vault:${NC}"
    echo -e "   ${GREEN}http://localhost:8200${NC}"
    echo ""
    exit 0
else
    echo -e "${YELLOW}⚠ Some tests failed. Check the logs:${NC}"
    echo -e "   ${CYAN}make logs${NC}"
    echo ""
    echo -e "${YELLOW}Common issues:${NC}"
    echo -e "   - Services still starting (wait 30s and retry)"
    echo -e "   - Port conflicts (check with: sudo netstat -tulpn)"
    echo -e "   - Docker permissions (run: newgrp docker)"
    echo ""
    exit 1
fi
