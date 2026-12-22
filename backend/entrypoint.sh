#!/bin/sh
set -eu

# Automatically apply migrations for ephemeral SQLite mode, or when explicitly opted in
# for PostgreSQL (recommended: run migrations as a single Cloud Run Job in multi-instance prod).
db_engine="$(printf '%s' "${DB_ENGINE:-sqlite}" | tr '[:upper:]' '[:lower:]')"
run_migrations="$(printf '%s' "${RUN_MIGRATIONS:-false}" | tr '[:upper:]' '[:lower:]')"

if [ "$db_engine" = "sqlite" ] || [ "$run_migrations" = "true" ] || [ "$run_migrations" = "1" ]; then
  python manage.py migrate --noinput
fi

exec gunicorn config.wsgi:application \
  --bind "0.0.0.0:${PORT:-8080}" \
  --workers "${GUNICORN_WORKERS:-2}" \
  --threads "${GUNICORN_THREADS:-4}" \
  --timeout "${GUNICORN_TIMEOUT:-60}" \
  --access-logfile - \
  --error-logfile -
