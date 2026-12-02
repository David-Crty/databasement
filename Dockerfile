ARG BASE_IMAGE=davidcrty/databasement-php:latest
FROM ${BASE_IMAGE} AS backend-build

USER 1000

COPY --chown=1000:1000 . /app

RUN composer install --dev --no-interaction --no-progress --no-suggest --optimize-autoloader
RUN php artisan vendor:publish --force --tag=livewire:assets
# The Vite build below has no PHP, so the typed route helpers are generated here.
RUN php artisan wayfinder:generate --with-form --skip-database


FROM node:22-slim AS frontend-build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

COPY --from=backend-build /app /app
RUN SKIP_WAYFINDER=1 npm run build


ARG BASE_IMAGE=davidcrty/databasement-php:latest
FROM ${BASE_IMAGE}

ARG APP_COMMIT_HASH=""
ARG APP_VERSION=""
ENV APP_ENV="production"
ENV APP_DEBUG="false"
ENV LOG_CHANNEL="stdio"
ENV APP_COMMIT_HASH="${APP_COMMIT_HASH}"
ENV APP_VERSION="${APP_VERSION}"

COPY --from=backend-build /app /app
COPY --from=frontend-build /app/public/build /app/public/build

RUN cp /usr/local/etc/php/php.ini-production /usr/local/etc/php/php.ini
RUN cp /usr/local/etc/php/php-custom-production.ini /usr/local/etc/php/conf.d/zz-php-custom-production.ini

# fix permission for rootless
RUN chmod -R 777 /app/storage /app/bootstrap/cache
