# ELK Stack Configuration for ft-transcendence

This directory contains the complete ELK (Elasticsearch, Logstash, Kibana) stack configuration for the ft-transcendence project, providing centralized logging, monitoring, and observability.

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Services      │    │    Logstash     │    │ Elasticsearch   │
│ (auth, users,   │───▶│  (Log Parser)   │───▶│  (Log Storage)  │
│  game, etc.)    │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                                        │
                                                        ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Reverse Proxy  │◄───│     Kibana      │◄───│                 │
│    (Nginx)      │    │ (Visualization) │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 📁 Directory Structure

```
infrastructure/elk/
├── README.md                           # This file
├── init-elk.sh                        # ELK initialization script
├── test-elk.sh                        # ELK testing script
├── elasticsearch/
│   └── config/
│       └── elasticsearch.yml          # Elasticsearch configuration
├── logstash/
│   ├── config/
│   │   └── logstash.yml              # Logstash main configuration
│   ├── pipeline/
│   │   └── 10-ft-transcendence.conf  # Log processing pipeline
│   └── templates/
│       └── ft-transcendence.json     # Elasticsearch index template
└── kibana/
    ├── config/
    │   └── kibana.yml                # Kibana configuration
    └── dashboards/
        └── ft-transcendence-overview.json  # Pre-built dashboards
```

## 🚀 Quick Start

### 1. Start the ELK Stack

The ELK stack is automatically started with the main application:

```bash
docker-compose up -d
```

### 2. Verify ELK Stack Health

Run the test script to verify everything is working:

```bash
./infrastructure/elk/test-elk.sh
```

### 3. Access Kibana Dashboard

- **URL**: https://localhost/kibana/
- **Username**: admin (see `.htpasswd` file)
- **Password**: admin (see `.htpasswd` file)

## 🔧 Configuration Details

### Elasticsearch Configuration

**File**: `elasticsearch/config/elasticsearch.yml`

Key settings:
- **Cluster**: Single-node setup for development
- **Security**: Disabled for development (xpack.security.enabled: false)
- **Memory**: 512MB heap size
- **CORS**: Enabled for cross-origin requests

### Logstash Configuration

**File**: `logstash/pipeline/10-ft-transcendence.conf`

Pipeline stages:
1. **Input**: HTTP endpoint (port 8080) and Beats (port 5044)
2. **Filter**: JSON parsing, field extraction, timestamp handling
3. **Output**: Elasticsearch indexing with daily rotation

**Index Pattern**: `ft-transcendence-YYYY.MM.DD`

### Kibana Configuration

**File**: `kibana/config/kibana.yml`

Key features:
- **Elasticsearch**: Connected to local Elasticsearch instance
- **Security**: Disabled for development
- **Dashboards**: Pre-configured system overview dashboard
- **Index Pattern**: `ft-transcendence-*`

## 📊 Log Format

Services should send logs in the following JSON format:

```json
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "level": "info|warn|error|debug",
  "service": "auth-svc|users-svc|game-svc|etc",
  "event": "user_login|match_start|error_occurred",
  "message": "Human readable message",
  "userId": 123,
  "sessionId": "session-uuid",
  "requestId": "request-uuid",
  "metadata": {
    "additional": "context",
    "data": "here"
  },
  "error": {
    "name": "ValidationError",
    "message": "Invalid input",
    "code": "VAL_001",
    "category": "validation",
    "stack": "Error stack trace"
  },
  "performance": {
    "duration": 150,
    "memory": 1024
  }
}
```

## 🔍 Sending Logs to ELK

### From Application Services

Send HTTP POST requests to Logstash:

```bash
curl -X POST "http://logstash:8080" \
  -H "Content-Type: application/json" \
  -d '{
    "timestamp": "2024-01-15T10:30:00.000Z",
    "level": "info",
    "service": "auth-svc",
    "event": "user_login",
    "message": "User logged in successfully",
    "userId": 123
  }'
```

### From Frontend (JavaScript)

```javascript
async function sendLog(logData) {
  try {
    await fetch('/api/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logData)
    });
  } catch (error) {
    console.error('Failed to send log:', error);
  }
}
```

## 📈 Pre-built Dashboards

### System Overview Dashboard

**Access**: Kibana → Dashboard → "ft-transcendence System Overview"

**Panels**:
1. **Service Status Distribution**: Pie chart showing log distribution by service
2. **Error Rate Over Time**: Timeline of error occurrences
3. **Request Volume by Service**: Histogram of request volumes

### Custom Queries

**Find all errors in the last hour**:
```
level:error AND @timestamp:[now-1h TO now]
```

**Find authentication failures**:
```
service:auth-svc AND event:auth_failure
```

**Find user-specific logs**:
```
userId:123 AND @timestamp:[now-24h TO now]
```

## 🛠️ Troubleshooting

### Common Issues

#### 1. Kibana Cannot Connect to Elasticsearch

**Symptoms**: Kibana shows "Unable to connect to Elasticsearch"

**Solutions**:
- Check Elasticsearch health: `curl http://localhost:9200/_cluster/health`
- Verify Docker networks: `docker network ls`
- Check service dependencies in docker-compose.yml

#### 2. Logs Not Appearing in Kibana

**Symptoms**: No logs visible in Kibana discover

**Solutions**:
- Verify Logstash is receiving logs: `curl http://localhost:9600/_node/stats`
- Check index creation: `curl http://localhost:9200/_cat/indices`
- Test log ingestion: `./infrastructure/elk/test-elk.sh`

#### 3. Kibana Dashboard Empty

**Symptoms**: Dashboard loads but shows no data

**Solutions**:
- Check time range in Kibana (top right)
- Verify index pattern: Kibana → Stack Management → Index Patterns
- Ensure logs are being sent with correct format

### Debug Commands

```bash
# Check Elasticsearch cluster health
curl http://localhost:9200/_cluster/health?pretty

# List all indices
curl http://localhost:9200/_cat/indices?v

# Check Logstash node stats
curl http://localhost:9600/_node/stats?pretty

# Test Kibana API
curl http://localhost:5601/api/status

# View recent logs directly from Elasticsearch
curl "http://localhost:9200/ft-transcendence-$(date +%Y.%m.%d)/_search?pretty&size=5&sort=@timestamp:desc"
```

## 🔒 Security Considerations

### Development Environment

- **Authentication**: Basic auth for Kibana (admin/admin)
- **Encryption**: HTTPS through reverse proxy
- **Network**: Internal Docker networks for service communication

### Production Recommendations

- Enable Elasticsearch security (xpack.security.enabled: true)
- Use proper SSL certificates
- Implement role-based access control
- Set up log retention policies
- Enable audit logging
- Use secrets management for credentials

## 📊 Performance Tuning

### Elasticsearch

```yaml
# Increase heap size for production
ES_JAVA_OPTS: "-Xms1g -Xmx1g"

# Enable memory lock
bootstrap.memory_lock: true

# Adjust refresh interval
index.refresh_interval: "30s"
```

### Logstash

```yaml
# Increase worker threads
pipeline.workers: 4

# Adjust batch size
pipeline.batch.size: 1000
```

### Index Management

```bash
# Set up index lifecycle management
curl -X PUT "localhost:9200/_ilm/policy/ft-transcendence-policy" \
  -H "Content-Type: application/json" \
  -d '{
    "policy": {
      "phases": {
        "hot": {
          "actions": {
            "rollover": {
              "max_size": "1GB",
              "max_age": "7d"
            }
          }
        },
        "delete": {
          "min_age": "30d",
          "actions": {
            "delete": {}
          }
        }
      }
    }
  }'
```

## 🔄 Maintenance

### Daily Tasks

- Monitor disk usage: `df -h`
- Check service health: `docker-compose ps`
- Review error logs: Check Kibana error dashboard

### Weekly Tasks

- Clean old indices: `curl -X DELETE "localhost:9200/ft-transcendence-$(date -d '7 days ago' +%Y.%m.%d)"`
- Update dashboards if needed
- Review log retention policies

### Monthly Tasks

- Update ELK stack versions
- Review and optimize queries
- Backup important dashboards and configurations

## 📚 Additional Resources

- [Elasticsearch Documentation](https://www.elastic.co/guide/en/elasticsearch/reference/current/index.html)
- [Logstash Documentation](https://www.elastic.co/guide/en/logstash/current/index.html)
- [Kibana Documentation](https://www.elastic.co/guide/en/kibana/current/index.html)
- [ELK Stack Best Practices](https://www.elastic.co/guide/en/elastic-stack/current/index.html)
