FROM debian:bullseye

# Installa NGINX e OpenSSL
RUN apt-get update && apt-get install -y \
    nginx \
    openssl \
    && rm -rf /var/lib/apt/lists/*

# Copia configurazioni
COPY conf/nginx.conf /etc/nginx/nginx.conf
COPY conf/default.conf /etc/nginx/sites-available/default
COPY tools/nginx_setup.sh /usr/local/bin/nginx_setup.sh

# Rendi eseguibile lo script
RUN chmod +x /usr/local/bin/nginx_setup.sh

# Crea directory per SSL
RUN mkdir -p /etc/nginx/ssl

# Esponi porta 443
EXPOSE 443

ENTRYPOINT ["/usr/local/bin/nginx_setup.sh"]
