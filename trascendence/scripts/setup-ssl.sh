#!/bin/bash

# Generate SSL certificates for development
set -e

echo "🔒 Generating SSL certificates for development..."

# Create SSL directory
mkdir -p infrastructure/reverse-proxy/ssl

# Generate private key
openssl genrsa -out infrastructure/reverse-proxy/ssl/key.pem 2048

# Generate certificate signing request
openssl req -new -key infrastructure/reverse-proxy/ssl/key.pem \
    -out infrastructure/reverse-proxy/ssl/cert.csr \
    -subj "/C=FR/ST=Paris/L=Paris/O=42School/OU=ft_transcendence/CN=localhost"

# Get host IP address for remote access
HOST_IP=$(hostname -I | awk '{print $1}' 2>/dev/null || echo "")

# Generate self-signed certificate with multiple hostnames/IPs
openssl x509 -req -days 365 \
    -in infrastructure/reverse-proxy/ssl/cert.csr \
    -signkey infrastructure/reverse-proxy/ssl/key.pem \
    -out infrastructure/reverse-proxy/ssl/cert.pem \
    -extensions v3_req \
    -extfile <(cat <<EOF
[v3_req]
keyUsage = keyEncipherment, dataEncipherment
extendedKeyUsage = serverAuth
subjectAltName = @alt_names

[alt_names]
DNS.1 = localhost
DNS.2 = *.localhost
IP.1 = 127.0.0.1
IP.2 = ::1
$([ -n "$HOST_IP" ] && echo "IP.3 = $HOST_IP")
EOF
)

# Clean up CSR
rm infrastructure/reverse-proxy/ssl/cert.csr

# Set proper permissions
chmod 600 infrastructure/reverse-proxy/ssl/key.pem
chmod 644 infrastructure/reverse-proxy/ssl/cert.pem

echo "✅ SSL certificates generated successfully!"
echo "📁 Certificates location: infrastructure/reverse-proxy/ssl/"
echo "🌐 Local access: https://localhost:8443"
if [ -n "$HOST_IP" ]; then
    echo "🌐 Remote access: https://$HOST_IP:8443"
fi
