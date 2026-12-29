#!/usr/bin/env bash
set -euo pipefail

# Backend update loop for the production VPS. Install it in cron, for example:
# */5 * * * * /root/apps/white-ecom/deploy-vps.sh >> /var/log/white-ecom-deploy.log 2>&1

APP_DIR=${APP_DIR:-/root/apps/white-ecom}
COMPOSE_FILE=${COMPOSE_FILE:-docker-compose.prod.yml}
ENV_FILE=${ENV_FILE-.env.production}
REMOTE_IMAGE=${BACKEND_IMAGE:-ghcr.io/senankponjosuekpodekon/white_ecom-api:latest}
LOCAL_IMAGE=${LOCAL_BACKEND_IMAGE:-white_ecom-backend:latest}
LOCK_FILE=${LOCK_FILE:-$APP_DIR/.deploy.lock}

cd "$APP_DIR"

# The default lock lives under /root, so a local user cannot pre-create or
# replace it with a symlink before the root cron runs.
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  echo "[$(date -Is)] another deployment is already running"
  exit 0
fi

previous_remote_id=$(docker image inspect "$REMOTE_IMAGE" --format '{{.Id}}' 2>/dev/null || true)
previous_local_id=$(docker image inspect "$LOCAL_IMAGE" --format '{{.Id}}' 2>/dev/null || true)

echo "[$(date -Is)] pulling $REMOTE_IMAGE"
docker pull "$REMOTE_IMAGE"

if [ "$LOCAL_IMAGE" != "$REMOTE_IMAGE" ]; then
  docker tag "$REMOTE_IMAGE" "$LOCAL_IMAGE"
fi

compose=(docker compose -f "$COMPOSE_FILE")
if [ -n "$ENV_FILE" ]; then
  compose=(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE")
fi
"${compose[@]}" up -d --remove-orphans

current_id=$(docker image inspect "$REMOTE_IMAGE" --format '{{.Id}}')
repository=${REMOTE_IMAGE%:*}

# Remove superseded tags only for this project's image repositories. A global
# prune, even without -a, would be unsafe on the shared VPS.
docker images --no-trunc "$repository" --format '{{.Tag}} {{.ID}}' 2>/dev/null | while read -r tag id; do
  [ "$tag" = "<none>" ] && continue
  [ "$repository:$tag" = "$REMOTE_IMAGE" ] && continue
  [ "$id" = "$current_id" ] && continue
  docker image rm "$repository:$tag" >/dev/null 2>&1 || true
done

for old_id in "$previous_remote_id" "$previous_local_id"; do
  [ -z "$old_id" ] && continue
  [ "$old_id" = "$current_id" ] && continue
  # A pinned client tag may still point at the previous image. Only remove the
  # image once moving our deployment tags has left it completely untagged.
  tag_count=$(docker image inspect "$old_id" --format '{{len .RepoTags}}' 2>/dev/null || echo unknown)
  if [ "$tag_count" = "0" ]; then
    docker image rm "$old_id" >/dev/null 2>&1 || true
  fi
done

echo "[$(date -Is)] deployment finished"
