#!/usr/bin/env bash
# Prints what the stack uses on the host: memory, disk, response sizes and times. Reads only; same output format
# for every version, so a run before and after a deploy can be compared. See docs/DEPLOY.md, section 7.
# It sends 86 requests and the API allows 120 a minute, so wait a minute between two runs.
# Usage, on your computer: ssh root@<server-ip> 'bash -s' < deploy/measure.sh
set -euo pipefail
cd /opt/our-players
url=https://$(grep '^API_HOST=' .env | cut -d= -f2)
grep '^API_TAG=' .env

echo "== memory in MB: now = what the kernel can't take back, peak = the most since the container started, file cache included"
for name in our-players-api-1 our-players-db-1 server-caddy-1; do
  pid=$(docker inspect -f '{{.State.Pid}}' "$name")
  group=/sys/fs/cgroup$(cut -d: -f3 "/proc/$pid/cgroup")
  now=$(awk '$1 == "anon" || $1 == "shmem" { sum += $2 } END { print int(sum / 1e6) }' "$group/memory.stat")
  swap=$(($(cat "$group/memory.swap.current") / 1000000))
  echo "$name now=$now swapped=$swap peak=$(($(cat "$group/memory.peak") / 1000000)) up since $(docker inspect -f '{{.State.StartedAt}}' "$name" | cut -c1-16)"
done
free -m

echo "== disk"
docker images localhost/our-players-api
echo "the database's files in MB, its write-ahead log apart"
docker exec our-players-db-1 du -sm /var/lib/postgresql/data/pg_wal /var/lib/postgresql/data
df -h /

echo "== bytes sent and median ms of 15 requests, from the host itself"
day=$(curl -fsS "$url/v1/meta" | grep -o '"latestGameDate":"[^"]*"' | cut -d'"' -f4 | sort | tail -1)
for path in /v1/meta "/v1/days/$day?countries=LVA" "/v1/days/$day?countries=LVA,USA,CAN" /v1/standings/NHL /v1/teams/nhl-5; do
  curl -fsS -o /dev/null -H 'Accept-Encoding: gzip' "$url$path"
  bytes=$(curl -fsS -o /dev/null -H 'Accept-Encoding: gzip' -w '%{size_download}' "$url$path")
  # One connection, so the TLS handshake counts once.
  ms=$(for _ in $(seq 15); do echo "url=\"$url$path\""; echo 'output=/dev/null'; done |
    curl -fsS -H 'Accept-Encoding: gzip' -w '%{time_total}\n' -K - | sort -n | awk 'NR == 8 { print int($1 * 1000) }')
  echo "$path  $bytes bytes  $ms ms"
done
