#!/bin/bash

# Diagnostic script for school PC issues
# Run this to check what's working and what's not

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🔍 ft_transcendence Diagnostic Tool${NC}"
echo ""

# Check Docker
echo -e "${YELLOW}1. Checking Docker...${NC}"
if command -v docker >/dev/null 2>&1; then
    echo -e "${GREEN}✓ Docker is installed${NC}"
    docker --version

    if docker ps >/dev/null 2>&1; then
        echo -e "${GREEN}✓ Docker is running and accessible${NC}"
    else
        echo -e "${RED}✗ Docker permission issue${NC}"
        echo -e "${YELLOW}  Try: sudo usermod -aG docker \$USER && newgrp docker${NC}"
    fi
else
    echo -e "${RED}✗ Docker is not installed${NC}"
fi
echo ""

# Check containers
echo -e "${YELLOW}2. Checking containers...${NC}"
if docker ps >/dev/null 2>&1; then
    RUNNING=$(docker ps --filter "name=ft-transcendence" --format "{{.Names}}" | wc -l)
    TOTAL=$(docker ps -a --filter "name=ft-transcendence" --format "{{.Names}}" | wc -l)
    echo -e "${BLUE}Running containers: $RUNNING / $TOTAL${NC}"

    if [ $RUNNING -gt 0 ]; then
        echo -e "${GREEN}Active containers:${NC}"
        docker ps --filter "name=ft-transcendence" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
    fi

    if [ $RUNNING -lt $TOTAL ]; then
        echo -e "${RED}Stopped containers:${NC}"
        docker ps -a --filter "name=ft-transcendence" --filter "status=exited" --format "table {{.Names}}\t{{.Status}}"
        echo ""
        echo -e "${YELLOW}Check logs with: docker logs <container-name>${NC}"
    fi
else
    echo -e "${RED}✗ Cannot check containers (Docker permission issue)${NC}"
fi
echo ""

# Check ports
echo -e "${YELLOW}3. Checking ports...${NC}"
for port in 8443 8080 5601 8200 9200; do
    if netstat -tuln 2>/dev/null | grep -q ":$port " || ss -tuln 2>/dev/null | grep -q ":$port "; then
        echo -e "${GREEN}✓ Port $port is in use${NC}"
    else
        echo -e "${RED}✗ Port $port is not in use${NC}"
    fi
done
echo ""

# Check Elasticsearch specifically
echo -e "${YELLOW}4. Checking Elasticsearch...${NC}"
if docker ps --filter "name=elasticsearch" --format "{{.Names}}" | grep -q elasticsearch; then
    echo -e "${GREEN}✓ Elasticsearch container is running${NC}"

    # Check if it's responding
    if curl -s http://localhost:9200 >/dev/null 2>&1; then
        echo -e "${GREEN}✓ Elasticsearch is responding${NC}"
    else
        echo -e "${RED}✗ Elasticsearch is not responding${NC}"
        echo -e "${YELLOW}  Check logs: docker logs ft-transcendence-elasticsearch${NC}"
    fi
else
    echo -e "${RED}✗ Elasticsearch container is not running${NC}"

    # Check if it exited
    if docker ps -a --filter "name=elasticsearch" --filter "status=exited" --format "{{.Names}}" | grep -q elasticsearch; then
        echo -e "${RED}  Container exited. Last 20 lines of logs:${NC}"
        docker logs --tail 20 ft-transcendence-elasticsearch 2>&1
    fi
fi
echo ""

# Check reverse proxy
echo -e "${YELLOW}5. Checking reverse proxy...${NC}"
if docker ps --filter "name=proxy" --format "{{.Names}}" | grep -q proxy; then
    echo -e "${GREEN}✓ Reverse proxy container is running${NC}"

    # Check if it's responding
    if curl -k -s https://localhost:8443 >/dev/null 2>&1; then
        echo -e "${GREEN}✓ HTTPS (8443) is responding${NC}"
    else
        echo -e "${RED}✗ HTTPS (8443) is not responding${NC}"
        echo -e "${YELLOW}  Check logs: docker logs ft-transcendence-proxy${NC}"
    fi
else
    echo -e "${RED}✗ Reverse proxy container is not running${NC}"
fi
echo ""

# Check user permissions
echo -e "${YELLOW}6. Checking user permissions...${NC}"
echo -e "${BLUE}Current user: $(whoami)${NC}"
echo -e "${BLUE}User groups: $(groups)${NC}"
if groups | grep -q docker; then
    echo -e "${GREEN}✓ User is in docker group${NC}"
else
    echo -e "${RED}✗ User is NOT in docker group${NC}"
    echo -e "${YELLOW}  Fix: sudo usermod -aG docker \$USER && newgrp docker${NC}"
fi
echo ""

# Check ulimit
echo -e "${YELLOW}7. Checking system limits...${NC}"
echo -e "${BLUE}Max open files: $(ulimit -n)${NC}"
echo -e "${BLUE}Max processes: $(ulimit -u)${NC}"
echo -e "${BLUE}Max locked memory: $(ulimit -l)${NC}"
if [ "$(ulimit -l)" = "unlimited" ] || [ "$(ulimit -l)" -gt 65536 ]; then
    echo -e "${GREEN}✓ Memory lock limit is sufficient${NC}"
else
    echo -e "${YELLOW}⚠ Memory lock limit is low (this is OK for school PC)${NC}"
fi
echo ""

# Summary
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}Summary:${NC}"
echo ""
echo -e "${CYAN}If Elasticsearch failed:${NC}"
echo -e "  1. Check logs: ${YELLOW}docker logs ft-transcendence-elasticsearch${NC}"
echo -e "  2. The rlimit error means we need to adjust the config"
echo ""
echo -e "${CYAN}If reverse proxy failed:${NC}"
echo -e "  1. Check logs: ${YELLOW}docker logs ft-transcendence-proxy${NC}"
echo -e "  2. Check nginx config syntax"
echo ""
echo -e "${CYAN}To access the app:${NC}"
echo -e "  ${GREEN}https://localhost:8443${NC}"
echo ""
echo -e "${CYAN}To restart everything:${NC}"
echo -e "  ${YELLOW}make reset-ubuntu && make start-ubuntu${NC}"
echo ""

