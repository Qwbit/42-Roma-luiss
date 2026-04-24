#!/bin/bash

echo "=== COMMIT AND PUSH ==="
git add -A
git commit -m "Fix: Matchmaking config + force stdout logging for errors"
git push origin main

echo ""
echo "=== ON SCHOOL PC RUN: ==="
echo "git pull"
echo "docker-compose down"
echo "docker-compose build auth-svc matchmaking-svc"
echo "docker-compose up -d"
echo "sleep 30"
echo "docker logs ft-transcendence-auth 2>&1 | tee auth.logs"
echo "docker logs ft-transcendence-matchmaking 2>&1 | tee match.logs"
echo ""
echo "Then check auth.logs and match.logs for detailed errors"
