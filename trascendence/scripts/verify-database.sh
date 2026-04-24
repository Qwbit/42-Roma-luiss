#!/bin/bash
# Script per verificare che il database sia stato inizializzato correttamente

set -e

echo "🔍 Verifica configurazione database..."
echo ""

# Verifica che il container sia in esecuzione
if ! docker ps | grep -q ft-transcendence-db; then
    echo "❌ Il container del database non è in esecuzione!"
    echo "   Esegui: make up-ubuntu"
    exit 1
fi

echo "✅ Container database in esecuzione"
echo ""

# Verifica che la tabella users esista
echo "📋 Verifica tabella users..."
docker exec ft-transcendence-db psql -U ft_transcendence_user -d ft_transcendence -c "\d users" > /dev/null 2>&1
if [ $? -eq 0 ]; then
    echo "✅ Tabella users esiste"
else
    echo "❌ Tabella users NON esiste!"
    exit 1
fi

# Verifica che la colonna role esista
echo "📋 Verifica colonna role..."
if docker exec ft-transcendence-db psql -U ft_transcendence_user -d ft_transcendence -c "\d users" | grep -q "role"; then
    echo "✅ Colonna role presente"
else
    echo "❌ Colonna role NON presente - migrazioni non eseguite!"
    echo "   Soluzione: make first-run-ubuntu"
    exit 1
fi

# Verifica che l'utente admin esista
echo "👤 Verifica utente admin..."
ADMIN_COUNT=$(docker exec ft-transcendence-db psql -U ft_transcendence_user -d ft_transcendence -t -c "SELECT COUNT(*) FROM users WHERE email='admin@pong.com';" | tr -d ' ')
if [ "$ADMIN_COUNT" = "1" ]; then
    echo "✅ Utente admin presente"
    # Mostra i dettagli dell'admin
    docker exec ft-transcendence-db psql -U ft_transcendence_user -d ft_transcendence -c "SELECT id, email, display_name, role, is_active FROM users WHERE email='admin@pong.com';"
else
    echo "❌ Utente admin NON presente!"
    echo "   Soluzione: make first-run-ubuntu"
    exit 1
fi

echo ""
echo "✅ Database configurato correttamente!"
echo ""
echo "🔑 Credenziali admin:"
echo "   Email: admin@pong.com"
echo "   Password: admin123"
echo ""

# Mostra tutte le tabelle
echo "📊 Tabelle presenti nel database:"
docker exec ft-transcendence-db psql -U ft_transcendence_user -d ft_transcendence -c "\dt"

exit 0
