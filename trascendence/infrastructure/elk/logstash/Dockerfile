FROM docker.elastic.co/logstash/logstash:8.11.0

# Copy configuration files directly into the image with correct ownership
COPY --chown=logstash:logstash config/ /usr/share/logstash/config/
COPY --chown=logstash:logstash pipeline/ /usr/share/logstash/pipeline/
COPY --chown=logstash:logstash templates/ /usr/share/logstash/templates/

# Ensure correct permissions
USER logstash