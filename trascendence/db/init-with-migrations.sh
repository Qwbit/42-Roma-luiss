#!/bin/bash
# Script per inizializzare il database con tutte le migrazioni
# Questo script viene eseguito automaticamente al primo avvio del container

set -e

echo "🔧 Inizializzazione database con migrazioni..."

# Attendi che PostgreSQL sia pronto
until PGPASSWORD=$POSTGRES_PASSWORD psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c '\q' 2>/dev/null; do
  echo "⏳ In attesa di PostgreSQL..."
  sleep 2
done

echo "✅ PostgreSQL pronto!"

# Esegui lo schema principale
echo "📋 Esecuzione schema principale (init.sql)..."
PGPASSWORD=$POSTGRES_PASSWORD psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /docker-entrypoint-initdb.d/init.sql

# Esegui tutte le migrazioni in ordine
echo "🔄 Esecuzione migrazioni..."
for migration in /docker-entrypoint-initdb.d/migrations/*.sql; do
    if [ -f "$migration" ]; then
        echo "  ➜ Esecuzione: $(basename "$migration")"
        PGPASSWORD=$POSTGRES_PASSWORD psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f "$migration"
    fi
done

echo "✅ Database inizializzato con successo!"
echo "👤 Utente admin creato: admin@pong.com / admin123"
