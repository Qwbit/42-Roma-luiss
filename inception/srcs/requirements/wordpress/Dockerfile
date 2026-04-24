FROM debian:bullseye

# Installa PHP-FPM e dipendenze WordPress
RUN apt-get update && apt-get install -y \
    php7.4-fpm \
    php7.4-mysql \
    mariadb-client \
    php7.4-curl \
    php7.4-gd \
    php7.4-intl \
    php7.4-mbstring \
    php7.4-soap \
    php7.4-xml \
    php7.4-xmlrpc \
    php7.4-zip \
    curl \
    wget \
    && rm -rf /var/lib/apt/lists/*

# Installa WP-CLI
RUN curl -o /usr/local/bin/wp https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar && \
    chmod +x /usr/local/bin/wp

# Copia configurazioni
COPY conf/www.conf /etc/php/7.4/fpm/pool.d/www.conf
COPY tools/wordpress_setup.sh /usr/local/bin/wordpress_setup.sh

# Rendi eseguibile lo script
RUN chmod +x /usr/local/bin/wordpress_setup.sh

# Crea directory
RUN mkdir -p /var/www/html && \
    chown -R www-data:www-data /var/www/html && \
    mkdir -p /run/php

# Esponi porta 9000 (PHP-FPM)
EXPOSE 9000

ENTRYPOINT ["/usr/local/bin/wordpress_setup.sh"]
