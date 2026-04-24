#!/bin/bash

# ELK Stack Initialization Script for ft-transcendence
# This script ensures proper startup order and configuration

set -e

echo "🚀 Starting ELK Stack initialization..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to wait for service
wait_for_service() {
    local service_name=$1
    local service_url=$2
    local max_attempts=30
    local attempt=1

    echo -e "${YELLOW}⏳ Waiting for $service_name to be ready...${NC}"

    while [ $attempt -le $max_attempts ]; do
        if curl -f -s "$service_url" > /dev/null 2>&1; then
            echo -e "${GREEN}✅ $service_name is ready!${NC}"
            return 0
        fi

        echo -e "${YELLOW}   Attempt $attempt/$max_attempts - $service_name not ready yet...${NC}"
        sleep 10
        attempt=$((attempt + 1))
    done

    echo -e "${RED}❌ $service_name failed to start within expected time${NC}"
    return 1
}

# Function to create index template
create_index_template() {
    echo -e "${YELLOW}📋 Creating Elasticsearch index template...${NC}"

    curl -X PUT "elasticsearch:9200/_index_template/ft-transcendence" \
        -H "Content-Type: application/json" \
        -d @/usr/share/logstash/templates/ft-transcendence.json

    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Index template created successfully${NC}"
    else
        echo -e "${RED}❌ Failed to create index template${NC}"
        return 1
    fi
}

# Function to create initial index
create_initial_index() {
    echo -e "${YELLOW}📊 Creating initial index...${NC}"

    local today=$(date +%Y.%m.%d)
    curl -X PUT "elasticsearch:9200/ft-transcendence-$today" \
        -H "Content-Type: application/json" \
        -d '{
            "settings": {
                "number_of_shards": 1,
                "number_of_replicas": 0
            }
        }'

    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Initial index created successfully${NC}"
    else
        echo -e "${RED}❌ Failed to create initial index${NC}"
        return 1
    fi
}

# Function to import Kibana dashboards
import_kibana_dashboards() {
    echo -e "${YELLOW}📈 Importing Kibana dashboards...${NC}"

    # Wait a bit more for Kibana to be fully ready
    sleep 30

    # Import saved objects if they exist
    if [ -f "/usr/share/kibana/dashboards/ft-transcendence-overview.json" ]; then
        curl -X POST "kibana:5601/api/saved_objects/_import" \
            -H "kbn-xsrf: true" \
            -H "Content-Type: application/json" \
            --form file=@/usr/share/kibana/dashboards/ft-transcendence-overview.json

        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✅ Kibana dashboards imported successfully${NC}"
        else
            echo -e "${YELLOW}⚠️  Dashboard import failed, but continuing...${NC}"
        fi
    else
        echo -e "${YELLOW}⚠️  No dashboard file found, skipping import${NC}"
    fi
}

# Main initialization sequence
main() {
    echo -e "${GREEN}🔧 Starting ELK Stack initialization sequence...${NC}"

    # Wait for Elasticsearch
    if ! wait_for_service "Elasticsearch" "http://elasticsearch:9200/_cluster/health"; then
        exit 1
    fi

    # Create index template
    if ! create_index_template; then
        echo -e "${YELLOW}⚠️  Index template creation failed, but continuing...${NC}"
    fi

    # Create initial index
    if ! create_initial_index; then
        echo -e "${YELLOW}⚠️  Initial index creation failed, but continuing...${NC}"
    fi

    # Wait for Logstash
    if ! wait_for_service "Logstash" "http://logstash:9600/_node/stats"; then
        echo -e "${YELLOW}⚠️  Logstash health check failed, but continuing...${NC}"
    fi

    # Wait for Kibana
    if ! wait_for_service "Kibana" "http://kibana:5601/api/status"; then
        echo -e "${YELLOW}⚠️  Kibana health check failed, but continuing...${NC}"
    fi

    # Import dashboards
    import_kibana_dashboards

    echo -e "${GREEN}🎉 ELK Stack initialization completed!${NC}"
    echo -e "${GREEN}📊 Kibana is available at: https://localhost/kibana/${NC}"
    echo -e "${GREEN}🔍 Elasticsearch is available at: http://localhost:9200${NC}"
    echo -e "${GREEN}📝 Logstash is available at: http://localhost:9600${NC}"
}

# Run main function
main "$@"
