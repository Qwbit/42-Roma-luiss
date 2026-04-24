#!/bin/bash

cd /var/www/html

# Scarica WordPress se non esiste
if [ ! -f wp-config.php ]; then
    echo "Scaricamento WordPress..."
    wp core download --allow-root || { echo "Errore download WordPress"; exit 1; }
    
    echo "Configurazione WordPress..."
    wp config create \
        --dbname="${MYSQL_DATABASE}" \
        --dbuser="${MYSQL_USER}" \
        --dbpass="${MYSQL_PASSWORD}" \
        --dbhost="mariadb:3306" \
        --allow-root || { echo "Errore creazione wp-config.php"; exit 1; }
    
    # Attendi che il database sia pronto
    for i in {1..10}; do
        wp db check --allow-root && break
        echo "Attendo il database... ($i)"
        sleep 5
    done
    
    echo "Installazione WordPress..."
    wp core install \
        --url="https://${DOMAIN_NAME}" \
        --title="Inception WordPress" \
        --admin_user="${WP_ADMIN_USER}" \
        --admin_password="${WP_ADMIN_PASSWORD}" \
        --admin_email="${WP_ADMIN_EMAIL}" \
        --skip-email \
        --allow-root || { echo "Errore installazione WordPress"; exit 1; }
    
    echo "Creazione utente normale..."
    wp user create "${WP_USER}" "${WP_USER_EMAIL}" \
        --user_pass="${WP_USER_PASSWORD}" \
        --role=author \
        --allow-root || { echo "Errore creazione utente"; exit 1; }
    
    echo "WordPress configurato!"
fi

# Imposta permessi
chown -R www-data:www-data /var/www/html
chmod -R 755 /var/www/html

# Avvia PHP-FPM
exec php-fpm7.4 -F

