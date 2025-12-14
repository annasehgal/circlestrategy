#!/bin/bash
set -e
export DJANGO_SETTINGS_MODULE=circlestrategy.settings_gcp
echo "DJANGO_SETTINGS_MODULE=$DJANGO_SETTINGS_MODULE"
python manage.py collectstatic --noinput
python manage.py migrate --noinput

echo "Starting Gunicorn..."
gunicorn circlestrategy.wsgi:application \
    --bind 127.0.0.1:8000 \
    --workers 3 \
    --threads 4 \
    --log-level debug \
    --access-logfile - \
    --error-logfile - \
    --capture-output &

echo "Starting NGINX..."
nginx -g "daemon off;"