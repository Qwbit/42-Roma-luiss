#!/bin/bash

# ELK Stack Test Script
# This script tests the ELK stack connectivity and functionality

set -e

echo "🧪 Testing ELK Stack connectivity and functionality..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test Elasticsearch
test_elasticsearch() {
    echo -e "${YELLOW}🔍 Testing Elasticsearch...${NC}"

    # Test cluster health
    if curl -f -s "http://localhost:9200/_cluster/health" > /dev/null; then
        echo -e "${GREEN}✅ Elasticsearch is accessible${NC}"

        # Get cluster info
        curl -s "http://localhost:9200/_cluster/health?pretty" | jq '.status'

        # List indices
        echo -e "${YELLOW}📊 Current indices:${NC}"
        curl -s "http://localhost:9200/_cat/indices?v"

    else
        echo -e "${RED}❌ Elasticsearch is not accessible${NC}"
        return 1
    fi
}

# Test Logstash
test_logstash() {
    echo -e "${YELLOW}📝 Testing Logstash...${NC}"

    if curl -f -s "http://localhost:9600/_node/stats" > /dev/null; then
        echo -e "${GREEN}✅ Logstash is accessible${NC}"

        # Send test log
        echo -e "${YELLOW}📤 Sending test log entry...${NC}"
        curl -X POST "http://localhost:8080" \
            -H "Content-Type: application/json" \
            -d '{
                "timestamp": "'$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)'",
                "level": "info",
                "service": "test-service",
                "event": "elk_test",
                "message": "ELK stack test message",
                "userId": 1,
                "metadata": {
                    "test": true,
                    "source": "elk-test-script"
                }
            }'

        echo -e "${GREEN}✅ Test log sent to Logstash${NC}"

    else
        echo -e "${RED}❌ Logstash is not accessible${NC}"
        return 1
    fi
}

# Test Kibana
test_kibana() {
    echo -e "${YELLOW}📊 Testing Kibana...${NC}"

    if curl -f -s "http://localhost:5601/api/status" > /dev/null; then
        echo -e "${GREEN}✅ Kibana is accessible${NC}"

        # Check Kibana status
        curl -s "http://localhost:5601/api/status" | jq '.status.overall.state'

    else
        echo -e "${RED}❌ Kibana is not accessible${NC}"
        return 1
    fi
}

# Test log ingestion
test_log_ingestion() {
    echo -e "${YELLOW}🔄 Testing log ingestion (waiting 10 seconds for processing)...${NC}"
    sleep 10

    # Search for our test log
    local today=$(date +%Y.%m.%d)
    local search_result=$(curl -s "http://localhost:9200/ft-transcendence-$today/_search" \
        -H "Content-Type: application/json" \
        -d '{
            "query": {
                "bool": {
                    "must": [
                        {"match": {"service": "test-service"}},
                        {"match": {"event": "elk_test"}}
                    ]
                }
            },
            "size": 1
        }')

    local hit_count=$(echo "$search_result" | jq '.hits.total.value // .hits.total')

    if [ "$hit_count" -gt 0 ]; then
        echo -e "${GREEN}✅ Log ingestion is working! Found $hit_count test log(s)${NC}"
        echo -e "${YELLOW}📋 Test log details:${NC}"
        echo "$search_result" | jq '.hits.hits[0]._source' 2>/dev/null || echo "Could not parse log details"
    else
        echo -e "${RED}❌ Log ingestion test failed - no test logs found${NC}"
        echo -e "${YELLOW}🔍 Debug info:${NC}"
        echo "$search_result" | jq '.' 2>/dev/null || echo "$search_result"
        return 1
    fi
}

# Test Kibana access through reverse proxy
test_kibana_proxy() {
    echo -e "${YELLOW}🌐 Testing Kibana access through reverse proxy...${NC}"

    if curl -f -s -k "https://localhost/kibana/api/status" > /dev/null; then
        echo -e "${GREEN}✅ Kibana is accessible through reverse proxy${NC}"
    else
        echo -e "${YELLOW}⚠️  Kibana reverse proxy test failed (may require authentication)${NC}"
    fi
}

# Main test sequence
main() {
    echo -e "${GREEN}🚀 Starting ELK Stack tests...${NC}"

    # Test individual components
    test_elasticsearch || exit 1
    test_logstash || exit 1
    test_kibana || exit 1

    # Test integration
    test_log_ingestion || exit 1
    test_kibana_proxy

    echo -e "${GREEN}🎉 All ELK Stack tests completed successfully!${NC}"
    echo -e "${GREEN}📊 Access Kibana at: https://localhost/kibana/${NC}"
    echo -e "${GREEN}🔍 Direct Elasticsearch: http://localhost:9200${NC}"
    echo -e "${GREEN}📝 Direct Logstash: http://localhost:9600${NC}"
}

# Check if jq is available
if ! command -v jq &> /dev/null; then
    echo -e "${YELLOW}⚠️  jq not found, JSON parsing will be limited${NC}"
fi

# Run main function
main "$@"
