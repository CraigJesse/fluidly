# Build the React frontend.
FROM node:22-slim AS web
WORKDIR /src/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Serve the frontend and PHP API together.
FROM php:8.3-cli
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && docker-php-ext-install pdo_mysql \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY backend/ backend/
COPY --from=web /src/backend/public/app backend/public/app
ENV PHP_CLI_SERVER_WORKERS=4
EXPOSE 10000
CMD ["sh", "-c", "php -S 0.0.0.0:${PORT:-10000} -t backend/public backend/public/router.php"]
