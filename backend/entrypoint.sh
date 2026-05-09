#!/bin/sh
set -e

mkdir -p data

alembic upgrade head
python -m app.seed

exec uvicorn main:app --host 0.0.0.0 --port 8000
