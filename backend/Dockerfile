FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    DJANGO_DEBUG=False \
    DJANGO_BEHIND_PROXY=True \
    PORT=8080

WORKDIR /app

# Install Python dependencies first for better Docker layer caching.
COPY requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

# Copy Django source code (secrets and local artifacts are excluded via .dockerignore).
COPY . /app

# Collect static files with a throwaway build-time key (never stored as runtime ENV).
RUN DJANGO_SECRET_KEY="collectstatic-build-only-placeholder" \
    DJANGO_DEBUG=False \
    python manage.py collectstatic --noinput

# Run as a non-root user and ensure writable ownership for optional SQLite / static assets.
RUN chmod +x /app/entrypoint.sh \
    && adduser --disabled-password --gecos "" --home /app appuser \
    && chown -R appuser:appuser /app

USER appuser

EXPOSE 8080

CMD ["/app/entrypoint.sh"]
