# HashiCorp Vault configuration for ft_transcendence

# Development mode configuration
ui = true
disable_mlock = true

# Storage backend (file for development)
storage "file" {
  path = "/vault/data"
}

# Listener configuration
listener "tcp" {
  address = "0.0.0.0:8200"
  tls_disable = true
}

# API address
api_addr = "http://0.0.0.0:8200"

# Cluster address
cluster_addr = "http://0.0.0.0:8201"

# Log level
log_level = "Info"

# Default lease TTL
default_lease_ttl = "168h"
max_lease_ttl = "720h"
