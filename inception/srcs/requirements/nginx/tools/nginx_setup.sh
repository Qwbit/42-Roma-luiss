#!/bin/bash

# Genera certificato SSL self-signed
if [ ! -f /etc/nginx/ssl/nginx.crt ]; then
    echo "Generazione certificato SSL..."
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout /etc/nginx/ssl/nginx.key \
        -out /etc/nginx/ssl/nginx.crt \
        -subj "/C=IT/ST=Lazio/L=Roma/O=42Roma/CN=${DOMAIN_NAME}"
fi

# Sostituisci il placeholder del dominio
sed -i "s/DOMAIN_NAME_PLACEHOLDER/${DOMAIN_NAME}/g" /etc/nginx/sites-available/default

# Abilita il sito
ln -sf /etc/nginx/sites-available/default /etc/nginx/sites-enabled/

# Testa configurazione NGINX
nginx -t

# Avvia NGINX
exec nginx -g "daemon off;"
