#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Detect docker compose command
if command -v docker-compose >/dev/null 2>&1; then
    DOCKER_COMPOSE="docker-compose"
elif docker compose version >/dev/null 2>&1; then
    DOCKER_COMPOSE="docker compose"
else
    DOCKER_COMPOSE="docker-compose"
fi

echo -e "${BLUE}🚀 Starting ft_transcendence from zero (Ubuntu)...${NC}"
echo -e "${YELLOW}Step 1/5: Checking Docker and Docker Compose...${NC}"

# Check if Docker is installed
if ! command -v docker >/dev/null 2>&1; then
    echo -e "${RED}Docker is not installed!${NC}"
    echo -e "${YELLOW}Would you like to install Docker? [y/N]${NC}"
    read -r response
    if [ "$response" = "y" ] || [ "$response" = "Y" ]; then
        echo -e "${YELLOW}Installing Docker...${NC}"
        sudo apt-get update
        sudo apt-get install -y ca-certificates curl gnupg lsb-release
        sudo mkdir -p /etc/apt/keyrings
        curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
        echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
        sudo apt-get update
        sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
        sudo usermod -aG docker $USER
        echo -e "${GREEN}✓ Docker installed successfully!${NC}"
        echo -e "${YELLOW}Please log out and log back in, then run 'make start-ubuntu' again${NC}"
        exit 0
    else
        echo -e "${RED}Docker installation cancelled. Exiting...${NC}"
        exit 1
    fi
fi

# Check Docker permissions
if ! docker ps >/dev/null 2>&1; then
    echo -e "${YELLOW}Docker permissions issue detected. Trying to fix...${NC}"
    if groups | grep -q docker; then
        echo -e "${YELLOW}User is in docker group but permissions not active. Activating...${NC}"
        exec sg docker -c "$0"
    else
        echo -e "${YELLOW}User not in docker group. Adding user to docker group...${NC}"
        echo -e "${YELLOW}This requires sudo privileges:${NC}"
        sudo usermod -aG docker $USER
        echo -e "${GREEN}✓ User added to docker group${NC}"
        echo -e "${YELLOW}Activating group permissions...${NC}"
        exec sg docker -c "$0"
    fi
fi

# Docker permissions are OK, proceed with main setup
echo -e "${BLUE}🚀 Continuing ft_transcendence setup with Docker permissions...${NC}"
echo -e "${YELLOW}Step 2/5: Setting up basic configuration...${NC}"

# Create secrets directory and files
mkdir -p secrets
[ ! -f secrets/db_user.txt ] && echo -n 'ft_transcendence_user' > secrets/db_user.txt
[ ! -f secrets/db_password.txt ] && echo -n 'ft_transcendence_password_123' > secrets/db_password.txt
[ ! -f secrets/jwt_secret.txt ] && echo -n 'your-super-secret-jwt-key-change-this-in-production' > secrets/jwt_secret.txt
[ ! -f secrets/github_client_id.txt ] && echo -n 'your_github_client_id_here' > secrets/github_client_id.txt
[ ! -f secrets/github_client_secret.txt ] && echo -n 'your_github_client_secret_here' > secrets/github_client_secret.txt
[ ! -f secrets/google_client_id.txt ] && echo -n 'your_google_client_id_here' > secrets/google_client_id.txt
[ ! -f secrets/google_client_secret.txt ] && echo -n 'your_google_client_secret_here' > secrets/google_client_secret.txt
[ ! -f secrets/vault_token.txt ] && echo -n 'dev-root-token' > secrets/vault_token.txt

echo -e "${YELLOW}Step 3/5: Generating SSL certificates...${NC}"
chmod +x scripts/setup-ssl.sh
./scripts/setup-ssl.sh

echo -e "${YELLOW}Step 4/5: Building all Docker images...${NC}"
echo -e "${CYAN}This may take several minutes on first run...${NC}"
$DOCKER_COMPOSE build --parallel

echo -e "${YELLOW}Step 5/5: Starting all services...${NC}"
echo -e "${CYAN}Cleaning up any orphaned containers first...${NC}"
$DOCKER_COMPOSE down --remove-orphans 2>/dev/null || true
$DOCKER_COMPOSE up -d --force-recreate

echo -e "${YELLOW}Waiting for services to be ready...${NC}"
sleep 15

# Get host IP for remote access info
HOST_IP=$(hostname -I | awk '{print $1}' 2>/dev/null || echo "")

echo -e "${GREEN}✅ ft_transcendence is ready!${NC}"
echo ""
echo -e "${CYAN}🌐 Access URLs:${NC}"
echo -e "${BLUE}   Local:  https://localhost:8443${NC}"
if [ -n "$HOST_IP" ]; then
    echo -e "${BLUE}   Remote: https://$HOST_IP:8443${NC}"
fi
echo ""
echo -e "${CYAN}🎮 Multiplayer Gaming:${NC}"
echo -e "${BLUE}   Same machine:    https://localhost:8443/lobby${NC}"
if [ -n "$HOST_IP" ]; then
    echo -e "${BLUE}   Other machines:  https://$HOST_IP:8443/lobby${NC}"
fi
echo ""
echo -e "${CYAN}🔧 Management:${NC}"
echo -e "${BLUE}   API: https://localhost:8443/api${NC}"
echo -e "${BLUE}   Kibana: http://localhost:5601${NC}"
echo -e "${BLUE}   Vault: http://localhost:8200${NC}"
echo ""
echo -e "${YELLOW}⚠️  Note: Update OAuth credentials in secrets/ directory for full functionality${NC}"
echo -e "${CYAN}ℹ  Run 'make health-ubuntu' to check service status${NC}"
