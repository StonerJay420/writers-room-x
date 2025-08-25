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