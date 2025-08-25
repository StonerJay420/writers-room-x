#!/bin/bash
set -e

# Run database migrations
python -c "from app.db_migration import migrate_to_postgres; migrate_to_postgres()"

# Start the API server
exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080}