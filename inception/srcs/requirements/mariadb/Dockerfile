FROM debian:bullseye

# Installa MariaDB
RUN apt-get update && apt-get install -y \
    mariadb-server \
    mariadb-client \
    && rm -rf /var/lib/apt/lists/*

# Copia script di configurazione
COPY conf/50-server.cnf /etc/mysql/mariadb.conf.d/50-server.cnf
COPY tools/mariadb_setup.sh /usr/local/bin/mariadb_setup.sh

# Rendi eseguibile lo script
RUN chmod +x /usr/local/bin/mariadb_setup.sh

# Crea directory per MariaDB
RUN mkdir -p /var/run/mysqld && \
    chown -R mysql:mysql /var/run/mysqld && \
    chown -R mysql:mysql /var/lib/mysql

# Esponi porta 3306
EXPOSE 3306

# Avvia MariaDB
ENTRYPOINT ["/usr/local/bin/mariadb_setup.sh"]
