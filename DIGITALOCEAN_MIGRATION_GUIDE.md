# DigitalOcean Migration Guide for Writers' Room X

This guide provides step-by-step instructions for migrating the Writers' Room X application to DigitalOcean, including setting up all necessary components and services.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [DigitalOcean Account Setup](#digitalocean-account-setup)
3. [Infrastructure Setup](#infrastructure-setup)
   - [App Platform Setup](#app-platform-setup)
   - [Database Setup](#database-setup)
   - [Managed Kubernetes Setup (Optional)](#managed-kubernetes-setup-optional)
4. [Application Configuration](#application-configuration)
   - [Environment Variables](#environment-variables)
   - [Secrets Management](#secrets-management)
5. [Deployment Process](#deployment-process)
   - [API Deployment](#api-deployment)
   - [UI Deployment](#ui-deployment)
   - [Chroma Vector Database Deployment](#chroma-vector-database-deployment)
6. [Agent Configuration for DigitalOcean](#agent-configuration-for-digitalocean)
7. [Continuous Integration/Continuous Deployment](#continuous-integrationcontinuous-deployment)
8. [Monitoring and Logging](#monitoring-and-logging)
9. [Backup and Disaster Recovery](#backup-and-disaster-recovery)
10. [Cost Optimization](#cost-optimization)
11. [Troubleshooting](#troubleshooting)

## Prerequisites

Before beginning the migration, ensure you have the following:

- A DigitalOcean account
- The `doctl` CLI tool installed and configured
- Docker installed locally for building and testing containers
- Git for version control
- Access to the Writers' Room X repository

### Installing doctl

```bash
# For macOS using Homebrew
brew install doctl

# For Linux
cd ~
wget https://github.com/digitalocean/doctl/releases/download/v1.101.0/doctl-1.101.0-linux-amd64.tar.gz
tar xf doctl-1.101.0-linux-amd64.tar.gz
sudo mv doctl /usr/local/bin

# For Windows using Chocolatey
choco install doctl

# Configure doctl with your API token
doctl auth init
```

## DigitalOcean Account Setup

1. **Create a DigitalOcean Account**:
   - Go to [DigitalOcean](https://www.digitalocean.com/) and sign up for an account
   - Verify your email address and set up billing information

2. **Generate API Token**:
   - Navigate to API > Tokens/Keys
   - Click "Generate New Token"
   - Name it "writers-room-x-token"
   - Set appropriate read/write permissions
   - Copy and securely store the token

3. **Set Up Project**:
   - Create a new project named "Writers Room X"
   - This will help organize all resources related to the application

## Infrastructure Setup

### App Platform Setup

DigitalOcean's App Platform provides a simple way to deploy applications without managing the underlying infrastructure.

1. **Create a New App**:
   ```bash
   doctl apps create --spec app-spec.yaml
   ```

2. **App Specification File** (create this file in your repository):

```yaml
# app-spec.yaml
name: writers-room-x
region: nyc
services:
  - name: writers-room-api
    github:
      repo: StonerJay420/writers-room-x
      branch: digitalocean-migration
      deploy_on_push: true
    source_dir: api
    dockerfile_path: docker/Dockerfile.api
    http_port: 8080
    instance_size_slug: basic-xs
    instance_count: 1
    routes:
      - path: /api
    envs:
      - key: DATABASE_URL
        value: ${db.DATABASE_URL}
      - key: CHROMA_HOST
        value: ${chroma-db.HOSTNAME}
      - key: CHROMA_PORT
        value: "8000"
      - key: OPENROUTER_API_KEY
        type: SECRET
        value: ""
      - key: GIT_USER_NAME
        value: "DigitalOcean App"
      - key: GIT_USER_EMAIL
        value: "app@digitalocean.com"

  - name: writers-room-ui
    github:
      repo: StonerJay420/writers-room-x
      branch: digitalocean-migration
      deploy_on_push: true
    source_dir: ui
    dockerfile_path: docker/Dockerfile.ui
    http_port: 3000
    instance_size_slug: basic-xs
    instance_count: 1
    routes:
      - path: /
    envs:
      - key: API_BASE
        value: ${_self.APP_URL}/api
      - key: NEXT_PUBLIC_ENABLE_THEME_TOGGLE
        value: "true"
      - key: NEXT_PUBLIC_ACCENT_PRIMARY
        value: "#8A2BE2"
      - key: NEXT_PUBLIC_ACCENT_SECONDARY
        value: "#00FFFF"
      - key: NEXT_PUBLIC_READONLY
        value: "false"

databases:
  - name: writers-room-db
    engine: PG
    version: "15"
    production: false
    cluster_name: writers-room-postgres
    db_name: writers_room
    db_user: writers_room_user
```

### Database Setup

Writers' Room X uses SQLite by default, but for a production deployment on DigitalOcean, we'll migrate to PostgreSQL:

1. **Create a Managed Database**:
   - This is defined in the app-spec.yaml above
   - Alternatively, create it manually:

   ```bash
   doctl databases create writers-room-postgres --engine pg --version 15 --region nyc1 --size db-s-1vcpu-1gb --num-nodes 1
   ```

2. **Update Database Connection**:
   - Modify the application to use PostgreSQL instead of SQLite
   - Create a new file in the repository to handle database migrations:

```python
# api/app/db_migration.py
"""Database migration utilities for PostgreSQL."""

import os
import logging
from sqlalchemy import create_engine, text
from alembic.config import Config
from alembic import command

logger = logging.getLogger(__name__)

def migrate_to_postgres():
    """Run database migrations for PostgreSQL."""
    database_url = os.getenv("DATABASE_URL")
    if not database_url or not database_url.startswith("postgresql"):
        logger.error("DATABASE_URL environment variable not set or not a PostgreSQL URL")
        return False
    
    try:
        # Test connection
        engine = create_engine(database_url)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        
        # Run migrations
        alembic_cfg = Config("alembic.ini")
        alembic_cfg.set_main_option("sqlalchemy.url", database_url)
        command.upgrade(alembic_cfg, "head")
        
        logger.info("Database migration completed successfully")
        return True
    except Exception as e:
        logger.error(f"Database migration failed: {str(e)}")
        return False
```

### Chroma Vector Database Deployment

For the Chroma vector database, we'll use a DigitalOcean Kubernetes cluster:

1. **Create a Kubernetes Cluster** (Optional - if you prefer Kubernetes over App Platform for Chroma):

```bash
doctl kubernetes cluster create writers-room-k8s --region nyc1 --size s-2vcpu-4gb --count 2
```

2. **Deploy Chroma to Kubernetes**:
   - Create Kubernetes deployment files in the repository:

```yaml
# k8s/chroma-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: chroma-db
  labels:
    app: chroma-db
spec:
  replicas: 1
  selector:
    matchLabels:
      app: chroma-db
  template:
    metadata:
      labels:
        app: chroma-db
    spec:
      containers:
      - name: chroma
        image: ghcr.io/chroma-core/chroma:latest
        ports:
        - containerPort: 8000
        volumeMounts:
        - name: chroma-data
          mountPath: /chroma
      volumes:
      - name: chroma-data
        persistentVolumeClaim:
          claimName: chroma-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: chroma-service
spec:
  selector:
    app: chroma-db
  ports:
  - port: 8000
    targetPort: 8000
  type: ClusterIP
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: chroma-pvc
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
```

3. **Alternative: Deploy Chroma as an App Platform Service**:
   - Add this to your app-spec.yaml:

```yaml
  - name: chroma-db
    image:
      registry_type: DOCKER_HUB
      repository: ghcr.io/chroma-core/chroma
      tag: latest
    http_port: 8000
    instance_size_slug: basic-s
    instance_count: 1
    routes:
      - path: /chroma
    volumes:
      - name: chroma-data
        mount_path: /chroma
        size_gb: 10
```

## Application Configuration

### Environment Variables

Update the application to use environment variables provided by DigitalOcean:

1. **Create a new .env.digitalocean file**:

```
# .env.digitalocean
DATABASE_URL=${DATABASE_URL}
CHROMA_HOST=${CHROMA_HOST}
CHROMA_PORT=${CHROMA_PORT}
OPENROUTER_API_KEY=${OPENROUTER_API_KEY}
API_PORT=8080
UI_PORT=3000
GIT_USER_NAME=DigitalOcean App
GIT_USER_EMAIL=app@digitalocean.com
```

2. **Update config.py to handle DigitalOcean environment**:

```python
# Add to api/app/config.py
class DigitalOceanSettings(Settings):
    """Settings specific to DigitalOcean deployment."""
    
    def __init__(self) -> None:
        super().__init__()
        
        # Override database URL for PostgreSQL
        if os.getenv("DATABASE_URL") and "postgresql" in os.getenv("DATABASE_URL", ""):
            self.database_url = os.getenv("DATABASE_URL")
            
        # Override Chroma connection for DigitalOcean
        if os.getenv("CHROMA_HOST"):
            self.chroma_host = os.getenv("CHROMA_HOST")
            self.chroma_port = int(os.getenv("CHROMA_PORT", "8000"))
```

### Secrets Management

1. **Set up secrets in DigitalOcean**:
   - Navigate to App Platform > Your App > Settings > Environment Variables
   - Add the OPENROUTER_API_KEY as an encrypted variable

2. **Access secrets in the application**:
   - The secrets will be available as environment variables
   - No code changes needed as the application already reads from environment variables

## Deployment Process

### API Deployment

1. **Update the API Dockerfile**:
   - Create a new Dockerfile optimized for DigitalOcean:

```dockerfile
# docker/Dockerfile.api.digitalocean
FROM python:3.11-slim as base

ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1
ENV PORT 8080

# Install system dependencies for spaCy and build tools
RUN apt-get update && \
    apt-get install -y --no-install-recommends gcc g++ build-essential libffi-dev && \
    rm -rf /var/lib/apt/lists/*

# Create working directory
WORKDIR /app

# Copy requirements and install
COPY api/requirements.txt ./api/requirements.txt
RUN pip install --upgrade pip && \
    pip install --no-cache-dir -r api/requirements.txt && \
    pip install psycopg2-binary alembic  # Add PostgreSQL support

# Download spaCy model during build for deterministic runtime
RUN python -m spacy download en_core_web_sm

# Copy the rest of the application
COPY api /app/api
COPY alembic.ini /app/alembic.ini
COPY migrations /app/migrations

WORKDIR /app/api

# Add database migration script
COPY api/app/db_migration.py /app/api/app/db_migration.py

# Add startup script
COPY scripts/start-api.sh /app/start-api.sh
RUN chmod +x /app/start-api.sh

EXPOSE 8080

CMD ["/app/start-api.sh"]
```

2. **Create a startup script**:

```bash
# scripts/start-api.sh
#!/bin/bash
set -e

# Run database migrations
python -c "from app.db_migration import migrate_to_postgres; migrate_to_postgres()"

# Start the API server
exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080}
```

### UI Deployment

1. **Update the UI Dockerfile**:

```dockerfile
# docker/Dockerfile.ui.digitalocean
FROM node:20-alpine

ENV NODE_ENV=production
ENV PORT 3000

# Create app directory
WORKDIR /app

# Copy package files and install dependencies
COPY ui/package.json ui/package-lock.json* ./
RUN npm install --production --legacy-peer-deps

# Copy application code
COPY ui .

# Build the application
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

2. **Update next.config.js**:

```javascript
// ui/next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  // Enable for DigitalOcean App Platform
  experimental: {
    outputFileTracingRoot: __dirname,
  },
}

module.exports = nextConfig
```

### Chroma Vector Database Deployment

If using Kubernetes:

1. **Apply the Kubernetes configuration**:

```bash
doctl kubernetes cluster kubeconfig save writers-room-k8s
kubectl apply -f k8s/chroma-deployment.yaml
```

2. **Verify the deployment**:

```bash
kubectl get pods
kubectl get services
```

## Agent Configuration for DigitalOcean

The Writers' Room X application uses various AI agents. We need to ensure they work properly in the DigitalOcean environment:

1. **Create a DigitalOcean-specific agent configuration file**:

```yaml
# configs/agents_digitalocean.yaml
# Agent configurations for DigitalOcean deployment
agents:
  supervisor:
    model: "openai/gpt-4-turbo"
    tools: []
  
  alt_endings:
    model: "openai/gpt-4-turbo"
    tools: []
  
  chaos:
    model: "openai/gpt-4-turbo"
    tools: []
  
  co_author:
    model: "openai/gpt-4-turbo"
    tools: []
  
  dialogue_demon:
    model: "openai/gpt-4-turbo"
    tools: []
  
  dialogue_improv:
    model: "openai/gpt-4-turbo"
    tools: []
  
  dreamscape:
    model: "openai/gpt-4-turbo"
    tools: []
  
  foreshadow_auditor:
    model: "openai/gpt-4-turbo"
    tools: []
  
  genre_reimagine:
    model: "openai/gpt-4-turbo"
    tools: []
  
  grim_editor:
    model: "openai/gpt-4-turbo"
    tools: []
  
  lore_archivist:
    model: "openai/gpt-4-turbo"
    tools: []
  
  moodboard:
    model: "openai/gpt-4-turbo"
    tools: []
  
  pacing_surgeon:
    model: "openai/gpt-4-turbo"
    tools: []
  
  plot_twister:
    model: "openai/gpt-4-turbo"
    tools: []
  
  pov_flip:
    model: "openai/gpt-4-turbo"
    tools: []
  
  red_team:
    model: "openai/gpt-4-turbo"
    tools: []
  
  reviewer_pack:
    model: "openai/gpt-4-turbo"
    tools: []
  
  subplot_weaver:
    model: "openai/gpt-4-turbo"
    tools: []
  
  symbolism_mapper:
    model: "openai/gpt-4-turbo"
    tools: []
  
  theme_analyzer:
    model: "openai/gpt-4-turbo"
    tools: []
  
  tone_metrics:
    model: "openai/gpt-4-turbo"
    tools: []
  
  voice_simulator:
    model: "openai/gpt-4-turbo"
    tools: []
```

2. **Update the config loader to use the DigitalOcean configuration**:

```python
# api/app/utils/config_loader.py
# Add this function
def is_digitalocean_environment():
    """Check if running in DigitalOcean environment."""
    # DigitalOcean App Platform sets this environment variable
    return os.getenv("DIGITALOCEAN_APP_NAME") is not None

# Modify the load_agents_cfg function
def load_agents_cfg():
    """Load agent configurations from YAML file."""
    if is_digitalocean_environment():
        config_path = Path(__file__).parent.parent.parent.parent / "configs" / "agents_digitalocean.yaml"
    else:
        config_path = Path(__file__).parent.parent.parent.parent / "configs" / "agents.yaml"
    
    if not config_path.exists():
        raise FileNotFoundError(f"Agent configuration file not found: {config_path}")
    
    with open(config_path, "r") as f:
        return yaml.safe_load(f)
```

## Continuous Integration/Continuous Deployment

Set up CI/CD for automatic deployments to DigitalOcean:

1. **Create GitHub Actions workflow**:

```yaml
# .github/workflows/deploy-digitalocean.yml
name: Deploy to DigitalOcean

on:
  push:
    branches:
      - digitalocean-migration

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout code
        uses: actions/checkout@v3

      - name: Install doctl
        uses: digitalocean/action-doctl@v2
        with:
          token: ${{ secrets.DIGITALOCEAN_ACCESS_TOKEN }}

      - name: Deploy to DigitalOcean App Platform
        run: doctl apps update ${{ secrets.DIGITALOCEAN_APP_ID }} --spec app-spec.yaml
```

2. **Set up GitHub Secrets**:
   - DIGITALOCEAN_ACCESS_TOKEN: Your DigitalOcean API token
   - DIGITALOCEAN_APP_ID: The ID of your DigitalOcean App Platform application

## Monitoring and Logging

Set up monitoring and logging for your DigitalOcean deployment:

1. **Enable DigitalOcean Monitoring**:
   - Navigate to your App Platform application
   - Go to the Monitoring tab
   - Enable alerts for CPU, memory, and disk usage

2. **Set up Application Logging**:
   - Update the logging configuration to work with DigitalOcean:

```python
# api/app/utils/logging.py
# Add DigitalOcean-specific logging configuration
def setup_logging():
    """Configure structured logging for the application."""
    is_digitalocean = os.getenv("DIGITALOCEAN_APP_NAME") is not None
    
    log_config = {
        "processors": [
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.stdlib.add_log_level,
            structlog.processors.StackInfoRenderer(),
            structlog.processors.format_exc_info,
            structlog.processors.UnicodeDecoder(),
            structlog.processors.JSONRenderer(),
        ],
        "context_class": dict,
        "logger_factory": structlog.stdlib.LoggerFactory(),
        "wrapper_class": structlog.stdlib.BoundLogger,
        "cache_logger_on_first_use": True,
    }
    
    # In DigitalOcean, ensure logs go to stdout in JSON format
    if is_digitalocean:
        logging.basicConfig(
            format="%(message)s",
            level=logging.INFO,
            handlers=[logging.StreamHandler(sys.stdout)]
        )
    else:
        logging.basicConfig(
            format="%(message)s",
            level=logging.INFO,
            handlers=[logging.StreamHandler(sys.stderr)]
        )
    
    structlog.configure(**log_config)
```

## Backup and Disaster Recovery

Set up backup and disaster recovery procedures:

1. **Database Backups**:
   - DigitalOcean Managed Databases include automated backups
   - Configure backup frequency in the database settings

2. **Application Data Backups**:
   - Create a backup script for Chroma data:

```bash
# scripts/backup-chroma.sh
#!/bin/bash
set -e

# Set variables
BACKUP_DIR="/app/backups"
TIMESTAMP=$(date +%Y%m%d%H%M%S)
BACKUP_FILE="chroma_backup_${TIMESTAMP}.tar.gz"

# Create backup directory if it doesn't exist
mkdir -p ${BACKUP_DIR}

# Create backup of Chroma data
tar -czf ${BACKUP_DIR}/${BACKUP_FILE} /chroma

# Upload to DigitalOcean Spaces (if configured)
if [ -n "$DO_SPACE_NAME" ] && [ -n "$DO_SPACE_KEY" ] && [ -n "$DO_SPACE_SECRET" ]; then
  s3cmd --access_key=${DO_SPACE_KEY} --secret_key=${DO_SPACE_SECRET} \
    put ${BACKUP_DIR}/${BACKUP_FILE} s3://${DO_SPACE_NAME}/backups/
fi

# Keep only the 5 most recent backups
ls -t ${BACKUP_DIR}/chroma_backup_*.tar.gz | tail -n +6 | xargs -r rm

echo "Backup completed: ${BACKUP_FILE}"
```

3. **Set up DigitalOcean Spaces for backup storage**:
   - Create a new Space in your DigitalOcean account
   - Generate access keys
   - Configure the backup script with your Space details

## Cost Optimization

Optimize costs for your DigitalOcean deployment:

1. **Right-size Resources**:
   - Start with smaller instance sizes and scale up as needed
   - Monitor resource usage to identify optimization opportunities

2. **Use Autoscaling**:
   - Configure autoscaling for your App Platform services based on traffic patterns

3. **Optimize Database Usage**:
   - Use connection pooling to reduce database connections
   - Implement caching for frequently accessed data

4. **Monitor Costs**:
   - Regularly review your DigitalOcean billing dashboard
   - Set up billing alerts to avoid unexpected charges

## Troubleshooting

Common issues and solutions:

1. **Database Connection Issues**:
   - Check that the DATABASE_URL environment variable is correctly set
   - Verify that the database is accessible from your App Platform services
   - Check for firewall rules that might be blocking connections

2. **Chroma Connection Issues**:
   - Verify that the CHROMA_HOST and CHROMA_PORT environment variables are correctly set
   - Check that the Chroma service is running and accessible

3. **Application Deployment Failures**:
   - Check the deployment logs in the DigitalOcean App Platform dashboard
   - Verify that your Dockerfiles are correctly configured
   - Ensure that all required environment variables are set

4. **Performance Issues**:
   - Monitor resource usage in the DigitalOcean dashboard
   - Consider scaling up resources if consistently high utilization is observed
   - Implement caching for frequently accessed data

5. **API Key Issues**:
   - Verify that the OPENROUTER_API_KEY is correctly set as a secret
   - Check API key permissions and quotas

For additional support, refer to the [DigitalOcean Documentation](https://docs.digitalocean.com/) or contact DigitalOcean support.