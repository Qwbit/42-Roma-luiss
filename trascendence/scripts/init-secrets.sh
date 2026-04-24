#!/bin/bash

# Initialize secrets for ft_transcendence
# This script sets up development secrets

set -e

echo "🔐 Initializing ft_transcendence secrets..."

# Create secrets directory
mkdir -p secrets

# Generate database credentials
echo "transcendence_user" > secrets/db_user.txt
echo "dev_password_$(date +%s)" > secrets/db_password.txt

# Generate JWT secret (32+ characters)
openssl rand -base64 32 > secrets/jwt_secret.txt

# OAuth credentials (placeholder - user needs to update these)
echo "your_github_client_id" > secrets/github_client_id.txt
echo "your_github_client_secret" > secrets/github_client_secret.txt
echo "your_google_client_id" > secrets/google_client_id.txt
echo "your_google_client_secret" > secrets/google_client_secret.txt

# Vault token
echo "dev-root-token" > secrets/vault_token.txt

# Set proper permissions
chmod 600 secrets/*

echo "✅ Secrets initialized successfully!"
echo ""
echo "⚠️  IMPORTANT: Update OAuth credentials in secrets/ directory:"
echo "   - secrets/github_client_id.txt"
echo "   - secrets/github_client_secret.txt"
echo "   - secrets/google_client_id.txt"
echo "   - secrets/google_client_secret.txt"
echo ""
echo "📝 To create OAuth apps:"
echo "   GitHub: https://github.com/settings/applications/new"
echo "   Google: https://console.developers.google.com/"
