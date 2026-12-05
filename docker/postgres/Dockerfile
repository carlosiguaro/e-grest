FROM postgres:17-alpine

ENV TZ=UTC
ENV PGTZ=UTC

COPY init.sql /docker-entrypoint-initdb.d/01-init-databases.sql