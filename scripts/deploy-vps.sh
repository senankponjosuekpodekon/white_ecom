#!/usr/bin/env bash
set -euo pipefail

# Backend update loop for the production VPS. Install it in cron, for example:
# */5 * * * * /root/apps/white-ecom/deploy-vps.sh >> /var/log/white-ecom-deploy.log 2>&1

APP_DIR=${APP_DIR:-/root/apps/white-ecom}
COMPOSE_FILE=${COMPOSE_FILE:-docker-compose.yml}
REMOTE_IMAGE=${BACKEND_IMAGE:-ghcr.io/senankponjosuekpodekon/white_ecom-api:latest}
LOCAL_IMAGE=${LOCAL_BACKEND_IMAGE:-white_ecom-backend:latest}
LOCK_FILE=${LOCK_FILE:-/tmp/white-ecom-deploy.lock}

exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  echo "[$(date -Is)] another deployment is already running"
  exit 0
fi

cd "$APP_DIR"

echo "[$(date -Is)] pulling $REMOTE_IMAGE"
docker pull "$REMOTE_IMAGE"

if [ "$LOCAL_IMAGE" != "$REMOTE_IMAGE" ]; then
  docker tag "$REMOTE_IMAGE" "$LOCAL_IMAGE"
fi

docker compose -f "$COMPOSE_FILE" up -d --remove-orphans

current_id=$(docker image inspect "$REMOTE_IMAGE" --format '{{.Id}}')
repository=${REMOTE_IMAGE%:*}

# Remove superseded tags only for this project's image repositories. A global
# `docker image prune -a` would be unsafe on the shared VPS.
for repo in "$repository" "ghcr.io/senankponjosuekpodekon/white_ecom/backend"; do
  docker images "$repo" --format '{{.Tag}} {{.ID}}' 2>/dev/null | while read -r tag id; do
    [ "$tag" = "<none>" ] && continue
    [ "$id" = "$current_id" ] && continue
    docker image rm "$repo:$tag" >/dev/null 2>&1 || true
  done
done

docker image prune -f >/dev/null

echo "[$(date -Is)] deployment finished"
