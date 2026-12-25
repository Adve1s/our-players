#!/usr/bin/env bash
# Builds the API image here, streams it to the host over ssh (no registry) and restarts the stack.
# Usage: deploy/deploy.sh <ssh-target> [--ship-only]. See docs/DEPLOY.md.
set -euo pipefail

usage() {
  echo "usage: deploy/deploy.sh <ssh-target> [--ship-only]   (e.g. root@<server-ip>)" >&2
  exit 2
}
[[ $# -ge 1 && $# -le 2 && $1 != -* ]] || usage
target=$1
ship_only=0
if [[ $# -eq 2 ]]; then
  [[ $2 == --ship-only ]] || usage
  ship_only=1
fi
remote_dir=/opt/our-players
add_site=/opt/server/add-site

cd "$(dirname "$0")/.."

# The tag names a commit, so the tree must be exactly that commit (untracked files would be built too).
if [[ -n $(git status --porcelain) ]]; then
  echo "refusing to deploy: the working tree has uncommitted or untracked changes (git status)" >&2
  exit 1
fi
branch=$(git rev-parse --abbrev-ref HEAD)
[[ $branch == main ]] || echo "warning: deploying from branch '$branch', not main" >&2
tag=$(git rev-parse --short HEAD)
image=localhost/our-players-api:$tag

# Fail before the slow build if the host isn't set up yet.
ssh "$target" "test -f $remote_dir/.env" || {
  echo "no $remote_dir/.env on $target: do the first-time setup in docs/DEPLOY.md first" >&2
  exit 1
}

ssh "$target" "grep -q '^API_HOST=.' $remote_dir/.env" || {
  echo "set API_HOST in $remote_dir/.env on $target" >&2
  exit 1
}
ssh "$target" "test -x $add_site && docker network inspect web-our-players >/dev/null" || {
  echo "the host's Caddy isn't set up on $target: do that first (docs/DEPLOY.md, section 1)" >&2
  exit 1
}
if [[ $ship_only -eq 0 ]]; then
  ssh "$target" "cd /opt/server && docker compose ps --status running --quiet caddy | grep -q ." || {
    echo "the host's Caddy isn't running on $target: start it in /opt/server first" >&2
    exit 1
  }
fi

if docker info >/dev/null 2>&1; then tool=docker; else tool=podman; fi
echo "building $image with $tool"
# --pull: a cached base never gets its OS security fixes; take the latest on every deploy.
"$tool" build --pull -t "$image" .

echo "shipping $image to $target"
"$tool" save "$image" | gzip | ssh "$target" 'gunzip | docker load'
scp deploy/compose.yaml "$target:$remote_dir/"
ssh "$target" "cd $remote_dir && if grep -q '^API_TAG=' .env; then sed -i 's/^API_TAG=.*/API_TAG=$tag/' .env; else echo 'API_TAG=$tag' >> .env; fi && grep '^API_TAG=' .env"

if [[ $ship_only -eq 1 ]]; then
  echo "shipped $tag (--ship-only: nothing restarted)"
  exit 0
fi

# The image a rollback would go back to; empty if none answers. It asks the API itself, because Docker's own health
# status can be 15 minutes old. Not `compose ps`: once this deploy has moved a tag, it shows a bare sha256.
health="fetch('http://localhost:3001/health', { signal: AbortSignal.timeout(5000) }).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
previous=$(ssh "$target" "{ docker exec our-players-api-1 node -e \"$health\" && docker inspect -f '{{.Config.Image}}' our-players-api-1; } 2>/dev/null || true")
# --wait returns once db and api report healthy (or fails if one doesn't).
ssh "$target" "cd $remote_dir && docker compose up -d --wait --wait-timeout 180 && docker compose ps"
# Keeps the previous site file if Caddy rejects this one.
ssh "$target" "$add_site our-players" < deploy/our-players.caddy
ssh "$target" "cd $remote_dir && curl -fsS --retry 5 --retry-delay 3 --retry-all-errors \"https://\$(grep '^API_HOST=' .env | cut -d= -f2)/health\" && echo"
# Keeps this version and the one it replaced. Without a healthy other one (first deploy, same commit again, a fix
# after a broken version) no version goes.
if [[ -n $previous && $previous != "$image" ]]; then
  ssh "$target" "docker images localhost/our-players-api --format '{{.Repository}}:{{.Tag}}' | grep -vxF -e '$image' -e '$previous' | xargs -r docker rmi" ||
    echo "warning: some old images weren't removed (docs/DEPLOY.md, section 4)" >&2
fi
# The same commit again leaves its older image without a tag. The label keeps other projects' images out of this.
ssh "$target" "docker image prune -f --filter label=app=our-players" ||
  echo "warning: untagged images weren't removed (docs/DEPLOY.md, section 4)" >&2
echo "deployed $tag"
