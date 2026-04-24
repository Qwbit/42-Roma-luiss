#!/bin/bash

# Inizializza il database se non esiste
if [ ! -d "/var/lib/mysql/mysql" ]; then
    echo "Inizializzazione database MariaDB..."
    mysql_install_db --user=mysql --datadir=/var/lib/mysql
fi

# Avvia MariaDB in modalità sicura
mysqld_safe --datadir=/var/lib/mysql --user=mysql &

# Attendi che MariaDB si avvii
sleep 5

# Configura il database
mysql -u root <<EOF
-- Imposta password root
ALTER USER 'root'@'localhost' IDENTIFIED BY '${MYSQL_ROOT_PASSWORD}';

-- Crea database WordPress
CREATE DATABASE IF NOT EXISTS ${MYSQL_DATABASE};

-- Crea utente WordPress
CREATE USER IF NOT EXISTS '${MYSQL_USER}'@'%' IDENTIFIED BY '${MYSQL_PASSWORD}';

-- Assegna privilegi
GRANT ALL PRIVILEGES ON ${MYSQL_DATABASE}.* TO '${MYSQL_USER}'@'%';

-- Applica modifiche
FLUSH PRIVILEGES;
EOF

echo "Database configurato correttamente!"

# Ferma MariaDB temporaneamente
mysqladmin -u root -p${MYSQL_ROOT_PASSWORD} shutdown

# Riavvia MariaDB in modalità normale
exec mysqld --user=mysql --datadir=/var/lib/mysql
