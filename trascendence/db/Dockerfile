FROM postgres:14-alpine

# Copy SQL files into the container with correct permissions
COPY init.sql /docker-entrypoint-initdb.d/01-init.sql
COPY run-migrations.sql /docker-entrypoint-initdb.d/02-run-migrations.sql
COPY migrations/*.sql /docker-entrypoint-initdb.d/migrations/

# Set correct permissions for all SQL files
RUN chmod -R 755 /docker-entrypoint-initdb.d/

# Run as postgres user
USER postgres
