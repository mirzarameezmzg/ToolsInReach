FROM debian:trixie-slim
ARG WITH_SERVER_TOOLS=0
RUN set -eux; \
    apt-get update; \
    apt-get install -y --no-install-recommends apache2 libapache2-mod-php php-cli php-mysql ca-certificates; \
    a2enmod headers rewrite; \
    if [ "$WITH_SERVER_TOOLS" = 1 ]; then \
        apt-get install -y --no-install-recommends python3 python3-venv ffmpeg tesseract-ocr tesseract-ocr-eng libreoffice-core-nogui libreoffice-writer-nogui libreoffice-calc-nogui libreoffice-impress-nogui fonts-dejavu-core; \
    fi; \
    rm -rf /var/lib/apt/lists/*
WORKDIR /var/www/html
COPY requirements.txt ./
RUN if [ "$WITH_SERVER_TOOLS" = 1 ]; then \
        python3 -m venv /opt/toolsinreach && \
        /opt/toolsinreach/bin/pip install --no-cache-dir -r requirements.txt; \
    fi
ENV TOOLSHUB_PYTHON=/opt/toolsinreach/bin/python
COPY deploy/apache-container.conf /etc/apache2/sites-available/000-default.conf
COPY deploy/production.ini /etc/php/8.4/apache2/conf.d/99-toolsinreach.ini
COPY public/ ./public/
COPY private/ ./private/
RUN chmod -R a+rX public private \
 && chown www-data:www-data private/data \
 && chmod 0700 private/data
RUN install -d -o www-data -g www-data -m 0700 /run/toolshub
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s CMD php -r 'exit(@file_get_contents("http://127.0.0.1/health.php") === "{\"status\":\"ok\"}" ? 0 : 1);'
CMD ["apache2ctl", "-D", "FOREGROUND"]
