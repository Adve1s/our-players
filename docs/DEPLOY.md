# Deploying the backend and the web app

How the API, the ingestion scheduler and Postgres run on the Linode host, and how to set them up from zero, deploy, roll back, rebuild the data and rotate secrets. Design: `docs/superpowers/specs/2026-10-25-s10b-deploy.md` (D-054).

The API lives at `https://api.ourplayers.adveis.dev` and the web app at `https://ourplayers.adveis.dev` (section 10): the domain `adveis.dev` is registered at Cloudflare, which also hosts its DNS.

**Placeholder.** Replace this one everywhere, including the `<` `>`:
- `<server-ip>`: the Linode's public IPv4 address (Linode console → the Linode → Network).

**Where commands run.** Each block says **On your computer** (from the repo root) or **On the host**. Host commands run as `root` and start with `cd /opt/our-players`, because `docker compose` reads `compose.yaml` and `.env` from the current directory.

## 1. What runs where

```
internet ──443/80──▶ the host's Caddy (TLS) ──▶ api:3001 (Hono + scheduler) ──▶ db:5432 (postgres:17)
                     its own project            not published                       not published, volume pgdata
```

- **Host:** Linode Nanode 1 GB, Frankfurt, Ubuntu 24.04, Docker Engine with the compose plugin.
- **`/opt/our-players` on the host:** `compose.yaml` (copied from the repo's `deploy/` by `deploy/deploy.sh`) and `.env` (secrets; it exists only on the host and is never committed).
- **Compose project `our-players`:** services `db`, `api`; volume `our-players_pgdata` (the database).
- **The host's Caddy** holds ports 80 and 443 for every app on the host and gets the TLS certificates. It's a separate Compose project in `/opt/server`, kept in the owner's private `server` repo. It reaches only the API, as `our-players-api` on the network `web-our-players`, which that project creates. `deploy.sh` installs our site file, `deploy/our-players.caddy`, with `/opt/server/add-site`.
- **The API image** `localhost/our-players-api:<git-short-sha>` is built on your computer and streamed to the host over ssh (no registry). The host keeps the running image and the one it replaced, for a rollback.
- **Migrations** run on every API start (and before every job), so a deploy that brings a migration applies it by itself.
- **Logs:** Docker keeps up to 5 × 10 MB per service. The API's request log (path, status, ms; no query string, no IP) is the access log. Caddy writes no access log; its error log has query strings and client IPs filtered out, and gives no reason for a failed request (a 502), so look at the API's log.
- **Memory limits:** API 256 MB, Postgres 192 MB, each with a little swap on top (`deploy/compose.yaml`). A container that passes its limit is killed and restarted alone; a one-off `docker compose run` job has its own limit and isn't restarted (exit code 137). To see whether it happened: `dmesg -T | grep -i 'out of memory'`; for the API also `docker inspect -f '{{.RestartCount}}' our-players-api-1`, for Postgres `docker compose logs db | grep 'terminated by signal 9'` (only the connection with the large query is killed, so its container doesn't restart).
- **On the host, every script runs inside the API container:** `docker compose run --rm api node <script>.mjs …`. In production the server refuses to start without `CORS_ORIGINS` and `DATABASE_URL`, and `docker compose run` passes both. The image holds bundled files and no shell: `docker compose exec api sh` doesn't work, and an image from before D-092 (after a rollback) wants `tsx scripts/<script>.ts` instead of `node <script>.mjs`.
- **Long manual jobs** (a `backfill` of more than one day, `season-stats`): run `docker compose stop api` first and `docker compose up -d --wait` after. The job lock is per process, so the scheduler inside the running API could start the same job alongside yours. Short jobs can run with the API up.

`.env` keys (`deploy/.env.example` lists them):

| Key | Value | Notes |
| --- | --- | --- |
| `API_HOST` | `api.ourplayers.adveis.dev` | Used by the health checks. Caddy's copy is in `deploy/our-players.caddy`; change both together. |
| `POSTGRES_PASSWORD` | `openssl rand -hex 24` | **Hex only:** compose puts it into `DATABASE_URL` unescaped, so `@`, `/` or `:` would break the URL. |
| `CORS_ORIGINS` | `https://ourplayers.adveis.dev` | Browser origins allowed to read `/v1`: the web app's address (section 10). Comma-separated. |
| `API_TAG` | git short SHA | `deploy.sh` writes it. |
| `SCHEDULER_ENABLED` | `1` | `0` switches the scheduler off (used in the staleness check). |
| `CONTACT_URL` | empty | Optional contact URL in the upstream User-Agent; empty means the GitHub repo. |

## 2. First-time setup (from zero)

### 2.1 Consoles

1. **Domain:** `adveis.dev`, registered at Cloudflare (Domains → Registrations), auto-renew on.
2. **Linode:** create it as the `server` repo's README says. Note its IPv4 address: that's `<server-ip>`.
3. **Cloudflare DNS:** adveis.dev → DNS → Records → Add record: type `A`, name `api.ourplayers`, IPv4 address `<server-ip>`, proxy status **DNS only** (grey cloud). Caddy gets its own certificate, and behind Cloudflare's proxy every visitor would share Cloudflare's addresses in the rate limit. Optionally an `AAAA` record with the Linode's IPv6 address, also DNS only. Check **on your computer**:
   ```bash
   getent hosts api.ourplayers.adveis.dev
   ```
   Success: it prints `<server-ip>` (or the IPv6 address). If it prints nothing, wait a few minutes for DNS.

### 2.2–2.6 The server

The Linode itself (updates, SSH with keys only, swap, firewall, Docker) and the Caddy in front of every app are set up from the owner's private `server` repo: do its README's "Set up a new server" up to and including `./deploy.sh`. Then log in for 2.7 with `ssh root@<server-ip>`.

### 2.7 The app directory and `.env`

**On the host:**
```bash
mkdir -p /opt/our-players
```
**On your computer** (repo root):
```bash
scp deploy/.env.example root@<server-ip>:/opt/our-players/.env
```
**On the host:**
```bash
cd /opt/our-players
chmod 600 .env
sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" .env
sed -i 's/^API_HOST=.*/API_HOST=api.ourplayers.adveis.dev/' .env
sed -i 's|^CORS_ORIGINS=.*|CORS_ORIGINS=https://ourplayers.adveis.dev|' .env
grep -v '^POSTGRES_PASSWORD=' .env
grep -cE '^POSTGRES_PASSWORD=[0-9a-f]{48}$' .env
```
Success: the first `grep` shows your `API_HOST` and `CORS_ORIGINS` (no `<` `>` left except in `API_TAG`, which the next step sets); the second prints `1` (a 48-character hex password is in place). Don't paste the password anywhere.

### 2.8 Ship the image (without starting anything)

`compose` needs every required key, `API_TAG` included, even to start only the database, so the image is shipped first. **On your computer**, from a clean checkout (no uncommitted or untracked files):
```bash
deploy/deploy.sh root@<server-ip> --ship-only
```
It builds the image (with `docker`, or `podman` if Docker isn't usable), streams it to the host, copies `compose.yaml`, and sets `API_TAG`. The first run takes several minutes. It opens several SSH connections: if your key has a passphrase, run `ssh-add` once first so you type it only once. Success: it ends with `API_TAG=<sha>` and `shipped <sha> (--ship-only: nothing restarted)`. A warning that the branch isn't `main` is fine for the very first deploy.

### 2.9 The probe (both upstream APIs reachable from the host)

**On the host:**
```bash
cd /opt/our-players
docker compose run --rm --no-deps api node probe.mjs
```
Success: one line per endpoint, ending with `N/N ok` (all of them ok). Paste the output into the session (criterion 1). `--no-deps` keeps the database stopped; the probe doesn't need it.

### 2.10 Fill the database

Run section 5, "Rebuild from scratch", steps 1–5 (it ends by starting everything). The volume is empty the first time, so skip its step 0.

### 2.11 After the first start

**On your computer:**
```bash
curl -fsS https://api.ourplayers.adveis.dev/health; echo
curl -sS -m 5 http://<server-ip>:3001/health; echo "exit=$?"
```
Success: the first prints `{"ok":true,…}`. The second must fail (`exit=7` or `exit=28`): port 3001 isn't reachable from outside. If the first fails with a certificate error, Caddy may still be getting its certificate: wait a minute and retry, and check `cd /opt/server && docker compose logs caddy | grep -i certif` on the host.

Then run the post-deploy checks in section 7 (health, meta, the access-log line, Caddy without client IPs, search, the rate limit) and set up monitoring (section 8).

## 3. Deploy

Deploys go from a clean, up-to-date `main`. **On your computer:**
```bash
git switch main
git pull
deploy/deploy.sh root@<server-ip>
```
It builds and ships the image as in 2.8, then on the host runs `docker compose up -d --wait` (replaces the API container; the database and its data stay), `docker compose ps`, `/opt/server/add-site` (installs our site file; Caddy keeps the old one if it rejects it) and a `curl` of `https://$API_HOST/health`. Success: `docker compose ps` lists `db` and `api` as `Up (healthy)`, then `{"ok":true,…}` and `deployed <sha>`.

The API is unavailable for roughly 10–40 s while the new container starts and migrates; a running job tick gets up to 2 minutes to finish first. The scheduler catches up on anything it missed.

If it fails: on the host, `cd /opt/our-players && docker compose ps && docker compose logs --tail 100 api`, then roll back (section 4) if the new version doesn't start. If `add-site` failed instead, the new API is already running and Caddy still uses the previous site file: fix `deploy/our-players.caddy` and deploy again.

**Once, after deploying S19a (standings):** games already played have no team records yet (D-081), so fill them in. Do it during the European day, when no games are on: the API is down for about 5 minutes (one request per second, two per league for each day of the season). **On the host**, inside `tmux`:
```bash
cd /opt/our-players
docker compose stop api
```
Run the two season `backfill` commands from section 5, step 3. Success for each: `"status":"succeeded"`, with `recordsFilled` in its counts. Then start the API again:
```bash
docker compose up -d --wait
```
`/health/data` can answer 503 with `no successful standings run in 50 h` until the first `standings` run has succeeded for both leagues. The scheduler starts one as soon as the API is up.

**Once, after deploying D-086 (NHL season stats):** `/health/data` answers 503 with `NHL: REG season stats not updated since 2026-11-…` until the new stats are in; that is the new check seeing the old outage. The daily run at 11:00 UTC fixes it; to do it at once, **on the host** (the API is down for about a minute):
```bash
cd /opt/our-players
docker compose stop api
docker compose run --rm api node job.mjs season-stats --league nhl
docker compose up -d --wait
```
Success: `"status":"succeeded"` with `"requests":33` and several hundred `rows`. Then `/health/data` answers `{"ok":true}`, and `curl -s https://api.ourplayers.adveis.dev/v1/players/nhl-8478402` shows the `gamesPlayed` nhl.com has for McDavid (39 on 2026-12-25; it stood at 23).

**The tuning release (D-092)** changes Postgres' settings, so its container restarts too: the API is away for some seconds longer than usual. Its migration (`0004_indexes.sql`, two indexes) runs by itself. The first deploy also removes every older image but the one it replaces. Measure before and after (section 7, "What the stack uses").

**The playoff release (D-087)** has a migration (`0003_playoffs.sql`, two empty columns) that runs by itself at the start; nothing to run by hand. Check: `curl -sS https://api.ourplayers.adveis.dev/v1/bracket/NHL | head -c 300; echo` answers `{"league":"NHL","season":"2026-27","state":"projected","rounds":[]}` until about early March (D-089), then round 1's pairs. Rolling back is safe: the older version ignores the columns.

## 4. Rollback

The image the last deploy replaced stays on the host. To go back further, check out that commit on your computer and deploy it. **On the host:**
```bash
cd /opt/our-players
grep '^API_TAG=' .env
docker images localhost/our-players-api
```
The first line is the version running now; the list shows the tags still on the host, newest first. Pick the one before it (`git log --oneline` on your computer shows which commit each tag is) and put it in place of `<previous-tag>`:
```bash
sed -i 's/^API_TAG=.*/API_TAG=<previous-tag>/' .env
docker compose up -d --wait
curl -fsS "https://$(grep '^API_HOST=' .env | cut -d= -f2)/health"; echo
```
Success: `{"ok":true,…}`.

The compose file and the Caddy site file stay at the newer version; an older image runs with both (tested for D-092).

**Migrations only move forward.** The old version starts on the newer schema. That works when the newer migrations only added things or loosened them (new tables, new nullable columns, a dropped NOT NULL), which is true of all of them so far (look at the SQL in `apps/server/drizzle/` between the two commits). `0001_nullable_position` (S10b) lets a player's position be null; an image older than it still serves those rows, but its NBA adapter rejects the box-score shapes S10b fixed again (`docs/sources/espn-nba.md`, Quirks). If a migration renamed or dropped something, roll forward with a fix instead, or do the rebuild (section 5) on the old version.

**Rolled back to a version without standings** (before S19a)? It writes no team records. After deploying the newer version again, wait for a successful `standings` run of each league, then run the `backfill` from section 8 ("no successful standings run in 50 h") for both leagues and the days in between.

**Pruning old images.** `deploy.sh` does it: after a healthy deploy it keeps the new image and the one it replaced, and removes the rest, this project's untagged images included (from before D-092 they have no label: `docker image prune -f` once). It keeps everything if the replaced version didn't answer. By hand (`docker images` on Docker 29 shows about 324 MB "disk usage" and 160 MB "content" per image, 585 and 259 from before D-092; the disk is 25 GB):
```bash
docker images localhost/our-players-api
docker rmi localhost/our-players-api:<old-tag>
docker image prune -f
df -h /
```
`docker rmi` refuses to remove the image a container uses, so the running one is safe.

## 5. Rebuild from scratch

Rebuilds the whole database from the upstream APIs (D-021: nothing in it is lost for good). Used for the first fill and when the database is lost or broken. It runs with the API stopped, so no scheduler competes with the jobs (the job lock is per process).

**Preseason note:** `backfill` and `season-stats` fetch only the current season. A rebuild done before the regular season starts (roughly September to mid-October) stores no season stats for the season that just ended, so player pages show none until games are played. Late October onward this doesn't apply.

**Season starts (2026-27),** from `docs/sources/nhl.md` and checked against the schedule: NHL regular season from **2026-09-29**, NBA from **2026-10-20**. Update these for later seasons (the first regular-season date of each league).

Run it inside `tmux`, so a dropped SSH connection doesn't stop it. **On the host:**
```bash
tmux new -s rebuild -c /opt/our-players
```
(Detach with `Ctrl-b` then `d`; reattach with `tmux attach -t rebuild`.)

**Step 0 (recovery only, never the first time): delete the database.**
> **Warning:** this deletes every stored game, stat line and job run. Make sure this is the host you mean.
```bash
docker compose down
docker volume rm our-players_pgdata
```

**Step 1: start the database alone.**
```bash
docker compose up -d --wait db
```
Success: `Container our-players-db-1 Healthy`.

**Steps 2–4: the jobs.** Run them one at a time. Each prints progress lines and ends with a `"msg":"finished"` line and `requests by host: …`. Success is `"status":"succeeded"` in the finished line. If one ends `"status":"partial"`, its `error` names the games that failed: copy that line into the session and carry on (the scheduler and a later run of the same command retry them; jobs are idempotent).

Step 2, rosters (all current players, so the backfill finds them):
```bash
docker compose run --rm api node job.mjs roster --league nhl
docker compose run --rm api node job.mjs roster --league nba
```
Step 3, every game of the season so far, up to yesterday (UTC), with each team's record from before the game:
```bash
docker compose run --rm api node job.mjs backfill --league nhl --from 2026-09-29 --to "$(date -u -d yesterday +%F)"
docker compose run --rm api node job.mjs backfill --league nba --from 2026-10-20 --to "$(date -u -d yesterday +%F)"
```
Step 4, season stats:
```bash
docker compose run --rm api node job.mjs season-stats --league nhl
docker compose run --rm api node job.mjs season-stats --league nba
```
Jobs make at most one request per second per upstream host; a late-October rebuild is some hundreds of requests, well under an hour. If you run step 3 between about 00:00 and 08:00 UTC, last night's games may still be on: the scheduler picks them up after step 5.

**Step 5: start everything.**
```bash
docker compose up -d --wait
docker compose ps
```
Success: `db` and `api` `Up (healthy)`. On a new host, now install the site file, **on your computer**: `ssh root@<server-ip> "/opt/server/add-site our-players" < deploy/our-players.caddy`. On startup the scheduler runs a catch-up tick (schedule, results, standings, rosters, season stats).

**Step 6: totals.** Request count and duration of the rebuild (every job run before the scheduler's first `schedule` run):
```bash
docker compose exec -T db psql -U our_players <<'SQL'
select count(*) as runs,
       count(*) filter (where status <> 'succeeded') as not_succeeded,
       sum((counts->>'requests')::int) as requests,
       min(started_at) as first_start,
       max(finished_at) as last_finish,
       max(finished_at) - min(started_at) as duration
from job_runs
where started_at < coalesce((select min(started_at) from job_runs where job = 'schedule'), 'infinity');
SQL
```
Paste the output into the session; it goes in the table below. `duration` is wall time from the first job's start to the last one's end, including your pauses between commands.

**Recorded rebuilds**

| Date | Runs | Requests | Duration | Notes |
| --- | --- | --- | --- | --- |
| 2026-10-25 | 6 (1 partial) | 355 | 6 min 17 s | First fill of the Linode, back-to-back in tmux. NHL: 806 players, 179 games from 2026-09-29, 7,160 lines, 790 season rows. NBA: 518 players, 36 games from 2026-10-20 (34 with box scores), 940 lines, 319 season rows. NBA backfill `partial`: two box scores failed to parse (`MIN "--"`, position `"NA"`; fixed later in S10b and refetched). |

## 6. Rotating secrets

No API keys exist: both upstream APIs are keyless. The secrets are the database password, your SSH key and your Cloudflare login (it controls the DNS).

### Database password

The new password must be **hex only** (`openssl rand -hex 24`), because compose puts it into `DATABASE_URL` unescaped. **On the host:**
```bash
cd /opt/our-players
new=$(openssl rand -hex 24)
docker compose exec -T db psql -U our_players -c "ALTER USER our_players PASSWORD '$new'"
sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$new/" .env
unset new
docker compose up -d --wait api
curl -fsS "https://$(grep '^API_HOST=' .env | cut -d= -f2)/health"; echo
```
Success: `ALTER ROLE`, then `{"ok":true,…}`. Order matters: Postgres first, then `.env`, then the API restarts with the new `DATABASE_URL`. (`POSTGRES_PASSWORD` only sets the password when the volume is first created, so changing `.env` alone does nothing to the database.) If compose also recreates `db` because its environment changed, that's fine: the data is in the volume.

### SSH key

**On your computer:**
```bash
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_new
ssh-copy-id -i ~/.ssh/id_ed25519_new.pub root@<server-ip>
ssh -i ~/.ssh/id_ed25519_new root@<server-ip> echo new key works
```
Success: `new key works`. Then **on the host** remove the old key's line (it ends with the old key's comment, e.g. `you@yourcomputer`) from `/root/.ssh/authorized_keys` with `nano /root/.ssh/authorized_keys`, and on your computer move the new key into place (`mv ~/.ssh/id_ed25519_new ~/.ssh/id_ed25519` and the same for `.pub`). Also replace the key in Linode's "SSH Keys" profile, so a rebuilt Linode gets the new one.

### Cloudflare

Change the password under Manage account → Authentication, and keep two-factor authentication on. S14b's `CLOUDFLARE_API_TOKEN`: My Profile → API Tokens → roll it, then update the `production` environment's secret (`gh secret set CLOUDFLARE_API_TOKEN --env production`).

## 7. Checks

All **on the host** after `cd /opt/our-players`, unless marked otherwise. Security checks (scanners, headers, TLS, CORS, the host's ports and sshd, accounts) and the monthly host routine are in `docs/SECURITY-CHECKS.md`.

**Status and logs**
```bash
docker compose ps
docker compose logs --tail 100 api
```
`ps`: two services, `api` and `db`, `Up (healthy)`. Follow the API log live with `docker compose logs -f api` (`Ctrl-c` to stop).

**Health** (criterion 2):
```bash
curl -sS -w ' %{http_code}\n' https://api.ourplayers.adveis.dev/health
curl -sS -w ' %{http_code}\n' https://api.ourplayers.adveis.dev/health/data
curl -sS -w ' %{http_code}\n' https://api.ourplayers.adveis.dev/v1/meta
```
`/health`: `{"ok":true,"lastSuccess":{…}} 200` (the database answers). `/health/data`: `{"ok":true} 200`, or 503 with the reasons (section 8). `/v1/meta`: each league's `latestGameDate` is the last game night and `dataUpdatedAt` is recent.

**Job runs** (criterion 2, after a few hours: the scheduler's runs appear here):
```bash
docker compose exec -T db psql -U our_players <<'SQL'
select id, job, args->>'league' as league, status, started_at, finished_at, counts->>'requests' as requests
from job_runs order by id desc limit 20;
SQL
```

**Access log without query strings** (criterion 6):
```bash
curl -sS -o /dev/null -w '%{http_code}\n' "https://api.ourplayers.adveis.dev/v1/days/$(date -u -d yesterday +%F)?countries=LVA"
docker compose logs api | grep '/v1/days' | tail -1
```
Success: a line like `{"level":"info","msg":"request","method":"GET","path":"/v1/days/2026-10-26","status":200,"ms":12}`: the path without `?countries=LVA`. Paste it.

**No client IPs in Caddy's logs:**
```bash
(cd /opt/server && docker compose logs caddy) | grep -E '([0-9]{1,3}\.){3}[0-9]{1,3}' | grep -v '127\.0\.0\.1'
```
Success: no line about a client request (e.g. no TLS handshake error with a visitor's address). Caddy's own admin endpoint (`127.0.0.1:2019`) is filtered out above. Certificate lines are fine: `served key authentication certificate` with `"challenge":"tls-alpn-01"` and a `remote` address are Let's Encrypt's validation servers checking the name (several at once, when a certificate is issued or renewed); a `request` with `remote_ip` or `client_ip` isn't, so tell Claude.

**Search on Postgres** (the ICU collation):
```bash
curl -sS 'https://api.ourplayers.adveis.dev/v1/players/search?q=kris' | head -c 300; echo
```
Success: `{"players":[{"id":…,"firstName":"Kris",…`.

**Standings and a team page's data:**
```bash
curl -sS https://api.ourplayers.adveis.dev/v1/standings/NHL | head -c 300; echo
curl -sS https://api.ourplayers.adveis.dev/v1/teams/nhl-5 | head -c 300; echo
```
Success: `{"league":"NHL","season":"2026-27","updatedAt":"…","teams":[{…` with this season and a recent `updatedAt`, then `{"team":{"id":"nhl-5","league":"NHL","abbrev":"PIT","name":"Penguins"},"standing":{…`. `"teams":[]` or `"standing":null` means no `standings` run has succeeded yet.

**Rate limit** (criterion 10). **On your computer** (it waits for the next full minute, because the limit counts per clock minute):
```bash
sleep $((60 - 10#$(date +%S))); for i in $(seq 125); do curl -s -o /dev/null -w '%{http_code}\n' https://api.ourplayers.adveis.dev/v1/meta; done | uniq -c
curl -sS -i https://api.ourplayers.adveis.dev/v1/meta | grep -i '^HTTP\|^retry-after\|^{'
```
Success: `120 200` then `5 429`, and the second command shows `HTTP/2 429`, `retry-after: …` and `{"error":{"code":"RATE_LIMITED",…}}` (if the minute has rolled over by then it shows 200; run both again). If you see more than 120 × `200`, the loop crossed a minute boundary: run it again. Paste the output.

**Forced staleness: `/health/data` alerts** (criterion 7). Simulates a dead scheduler; nothing is lost. Do it during the European day, when last night's games started 5–20 hours ago, with the monitors from section 8 set up.
1. Stop the scheduler:
   ```bash
   sed -i 's/^SCHEDULER_ENABLED=.*/SCHEDULER_ENABLED=0/' .env
   docker compose up -d --wait api
   docker compose logs api | grep 'scheduler off'
   ```
   Success: `scheduler off (set SCHEDULER_ENABLED=1)`.
2. Make one of last night's games look as if its box score never arrived:
   ```bash
   docker compose exec -T db psql -U our_players <<'SQL'
   update games set boxscore_fetched_at = null
   where public_id = (select public_id from games where status = 'FINAL' and boxscore_fetched_at is not null
                      and start_time_utc between now() - interval '20 hours' and now() - interval '5 hours'
                      order by start_time_utc desc limit 1)
   returning public_id, start_time_utc;
   SQL
   ```
   Success: one row and `UPDATE 1`. (`UPDATE 0` means no game started 5–20 h ago; try later in the day after a game night.)
3. Check:
   ```bash
   curl -sS -w ' %{http_code}\n' https://api.ourplayers.adveis.dev/health/data
   curl -sS -w ' %{http_code}\n' https://api.ourplayers.adveis.dev/health
   ```
   Success: `{"error":{"code":"STALE","message":"<that game>: started over 4 h ago, no box score yet"}} 503`, while `/health` stays `200`. Within ~5–10 minutes UptimeRobot emails that the data monitor is down. Paste both lines and confirm the email.
4. Restore:
   ```bash
   sed -i 's/^SCHEDULER_ENABLED=.*/SCHEDULER_ENABLED=1/' .env
   docker compose up -d --wait api
   sleep 60
   curl -sS -w ' %{http_code}\n' https://api.ourplayers.adveis.dev/health/data
   ```
   Success: `{"ok":true} 200`: the startup catch-up fetched the box score again. UptimeRobot then emails that the monitor is up. Still 503? Wait a few minutes and run the curl again: the startup tick runs NHL's jobs before NBA's, and daily jobs may be due first.

**Lines within 15 minutes** (criterion 9). The morning after a game night the scheduler handled live (not a backfilled night: `backfill` sets `final_at` to its own run time, so the numbers would mean nothing). `current_date - 1` is last night's US game date when you run it in the European morning:
```bash
docker compose exec -T db psql -U our_players <<'SQL'
with r as (select started_at, args->>'league' as league from job_runs where job = 'results')
select g.public_id, g.final_at, g.boxscore_fetched_at,
       g.boxscore_fetched_at - (select max(r.started_at) from r
         where r.league = g.league::text
           and r.started_at < (select max(r2.started_at) from r r2 where r2.league = g.league::text and r2.started_at <= g.final_at)
       ) as delay
from games g where g.game_date = current_date - 1 and g.status = 'FINAL' order by delay desc;
SQL
```
`delay` is the box score's arrival minus the start of the last `results` run that still saw the game not final, an upper bound on "minutes after the final". Success: every `delay` is at most `00:15:00`. Paste the output.

**What the stack uses** (memory per container, disk, response sizes and times; reads only, and works for every version, so run it before and after a deploy that should change them). **On your computer:**
```bash
ssh root@<server-ip> 'bash -s' < deploy/measure.sh
```
For reference, on the laptop's copy of production (D-092): after a full round of jobs the API holds about 65 MB and Postgres about 25 MB.

**Disk and log sizes:**
```bash
df -h /
docker system df
du -sh /var/lib/docker/containers
free -h
```
The disk shouldn't pass ~80% (prune old images, section 4). Container logs stay under 50 MB per service (rotated).

**Latency on the host's Postgres** (reads only, safe with the API up). Pick a game day of this season with many games (both leagues playing):
```bash
docker compose run --rm api node latency.mjs --date <YYYY-MM-DD>
docker compose run --rm api node latency.mjs --date <YYYY-MM-DD> --countries LVA,USA,CAN
```
Paste both outputs. For comparison, locally on PGlite (2,881 games, 91,339 lines, 2025-12-23): LVA p95 128.8 ms, LVA,USA,CAN p95 424.7 ms. On the host (2026-10-25, 314 games, 8,155 lines, 2026-10-24): LVA p50 24.1 / p95 42.7 / max 151.5 ms; LVA,USA,CAN p50 101.6 / p95 222.3 / max 334.1 ms.

**The real playoff schedule, once, in early April 2027.** From about 2027-04-05 (the NHL's regular season ends 2027-04-10, the NBA's around 04-11, the play-in follows). It compares what the sources list with what D-087 assumed from last spring:
1. ESPN `scoreboard?dates=<each play-in day and the first weekend>`: is the play-in season type 5; what do undecided teams look like (we expect IDs that aren't positive, or an ID over 30) and is `timeValid` false on games without a time; do the headlines still say "Game N"?
2. NHL `schedule/<first playoff week>`: does every game have `seriesStatus`; how does it list undecided teams (one with a positive ID would be stored as a team, and `/v1/bracket/NHL` would answer 500)?
3. Production: `/v1/bracket/NHL` and `/v1/bracket/NBA` against nhl.com and nba.com, the check and lock marks too (never earlier than the leagues'; a few days later is normal, D-090); no "TBD" team in `teams`; warnings of the `schedule` runs in the log.
4. After the first round 1 night: series scores right on Today, `/health/data` ok, `season-stats` has POST rows two days later.

## 8. Monitoring

UptimeRobot, free plan (5-minute checks, email alerts). Create two **HTTP(s)** monitors, both alerting your email:

| Monitor | URL | Down means |
| --- | --- | --- |
| Our Players data | `https://api.ourplayers.adveis.dev/health/data` | The API answers but data is stale: lines are late, `results` keeps failing, no `schedule` or `standings` run succeeded for 50 h, or a league's season stats stopped changing while games were played. |
| Our Players host | `https://api.ourplayers.adveis.dev/health` | The host, Docker, Caddy, the API or the database is down (or DNS/TLS is broken). |

The first thing to look at:
- **Both down:** `ssh root@<server-ip>`, then `cd /opt/our-players && docker compose ps && docker compose logs --tail 100 api`, and the same for `caddy` in `/opt/server`. If SSH doesn't answer, look at the Linode in the Linode console (running? CPU/memory graphs) and use its web console (Lish).
- **Only data down:** `curl -sS https://api.ourplayers.adveis.dev/health/data` names the reasons:
  - `<game-id>: started over 4 h ago, no box score yet`: box scores aren't arriving. Is the scheduler running (`docker compose logs api | grep scheduler`)? Are `results` runs failing (the job-runs query in section 7, and `docker compose logs --tail 200 api | grep '"level":"error"'`)? A game stuck upstream alerts for at most 48 h; after 24 h only a catch-up run polls it again (`docker compose restart api`, whose startup tick is one).
    A game still live alerts only 8 h after its start, as a playoff game can take six (D-087).
  - `<league>: last 3 results runs failed or partial`: the upstream API is down or changed; the runs' `error` column says which (a partial run logs at `info`, so the `"level":"error"` grep above doesn't show it). If it changed shape, the adapter needs a fix (a session with Claude).
  - `<league>: REG season stats not updated since <date>` (or `POST`, or `never stored`): games were played, but no player's season numbers changed for two daily runs. Scores and stat lines aren't affected. Read the `error` of that league's `season-stats` runs in `job_runs`; a run that says `succeeded` means the source itself stands still (D-086). Once fixed, run `season-stats` by hand (below) or wait for the daily run at 11:00 UTC.
  - `<league>: no successful schedule run in 50 h`: that league's daily `schedule` job failed twice; same places to look.
  - `<league>: no successful standings run in 50 h`: the league's table can't be read, so its standings and the records on new games are out of date; scores and stat lines aren't affected. Only a fully successful run counts (a failed fetch ends `partial`): read the `error` of the `standings` runs in `job_runs`. In the NBA's opening week, a team with no games yet may be the cause (D-081).

    While the fetch fails, upcoming games keep getting the old table's records, and a game that starts meanwhile keeps the wrong one. Once a `standings` run has succeeded again, repair the played games. The days are US game dates, from the day the runs began to fail to yesterday. Do it during the European day, when no games are on. **On the host** (inside `tmux` for more than a few days):
    ```bash
    cd /opt/our-players
    docker compose stop api
    docker compose run --rm api node job.mjs backfill --league <nhl|nba> --from <first-day> --to <last-day>
    docker compose up -d --wait
    ```
    Success: `"status":"succeeded"`, with `recordsFilled` in its counts (0 when every record was already right, unless the log also warns `no records`: then ESPN sent none). A repaired NBA game has a record but no place (D-081).

These rules live in `apps/server/src/api/data-health.ts`; postponed and cancelled games are skipped. A new ESPN/NHL payload shape shows up as a data-monitor email: read `job_runs.error`.

## 9. Production API URL

`https://api.ourplayers.adveis.dev`. It's S14b's `WEB_API_URL` repo variable and the API URL of the Android production build profile (set in S11).

## 10. Web app

The Expo web export runs on Cloudflare Workers static assets: the Worker `our-players` (no Worker code, `apps/mobile/wrangler.jsonc`) at the custom domain `https://ourplayers.adveis.dev`. Cloudflare creates the domain's DNS record and certificate on the first deploy; there is no `workers.dev` address (D-061). It's built from `apps/mobile` with the API URL baked in: the `WEB_API_URL` repo variable, `https://api.ourplayers.adveis.dev`. Design: `docs/superpowers/specs/2026-10-26-s14b-web-live.md`.

The privacy policy is `apps/mobile/public/privacy.html`, served at `/privacy` and deployed with the site; check it by its text, because a missing file answers 200 with the app: `curl -sS https://ourplayers.adveis.dev/privacy | grep -c 'Privacy policy'`.

### 10.1 First-time setup

1. **API token (for CI):** Cloudflare → My Profile → API Tokens → Create Token → template **Edit Cloudflare Workers**. Account Resources: your account. Zone Resources: Specific zone → `adveis.dev`. Continue → Create → copy the token (it's shown once).
2. **The `production` environment, its secrets and the repo variable.** The two Cloudflare secrets live on the `production` environment, not the repo, so only the deploy job (which names it) gets them. GitHub → the repo → Settings → Environments → New environment → `production` → Deployment branches and tags → Selected branches and tags → add `main` → Save. Then **on your computer:**
   ```bash
   gh secret set CLOUDFLARE_API_TOKEN --env production
   gh secret set CLOUDFLARE_ACCOUNT_ID --env production
   gh variable set WEB_API_URL --body https://api.ourplayers.adveis.dev
   ```
   Paste the token for the first and the account ID for the second (Cloudflare dashboard → account home → "Copy account ID"). Success: `gh secret list --env production` shows both secrets, `gh secret list` shows neither, and `gh variable list` shows `WEB_API_URL`.
3. **The first deploy may run from your computer** (the workflow deploys only `main`). **On your computer:**
   ```bash
   cd apps/mobile
   pnpm exec wrangler login
   EXPO_PUBLIC_API_URL=https://api.ourplayers.adveis.dev pnpm build:web
   pnpm exec wrangler deploy
   pnpm exec wrangler logout
   ```
   Success: `deploy` ends with `ourplayers.adveis.dev (custom domain)` and a version ID; the checks in 10.4 pass.

### 10.2 Deploy

Automatic: a push to `main` that touches `apps/mobile/**`, `packages/shared/**`, `pnpm-lock.yaml` or `.github/workflows/deploy-web.yml` runs the **Deploy web** workflow. By hand: GitHub → Actions → Deploy web → Run workflow (branch `main`). **On your computer**, `gh run list --workflow deploy-web.yml` shows the runs. Success: the run is green, then the checks in 10.4 pass.

### 10.3 Rollback

Cloudflare dashboard → Workers & Pages → `our-players` → Deployments → pick the previous one → Rollback. Or **on your computer**, logged in: `cd apps/mobile && pnpm exec wrangler rollback`. A rollback lasts until the next push deploys.

### 10.4 Checks

**On your computer:**
```bash
curl -sS -o /dev/null -w '%{http_code} %{content_type}\n' https://ourplayers.adveis.dev/player/nhl-8478402
curl -sS -o /dev/null -w '%{http_code} %{content_type}\n' https://ourplayers.adveis.dev/manifest.json
curl -sS -i -H 'Origin: https://ourplayers.adveis.dev' https://api.ourplayers.adveis.dev/v1/meta
curl -sS -i -H 'Origin: https://evil.example' https://api.ourplayers.adveis.dev/v1/meta
```
Success: the deep link gives `200 text/html…` (the app's `index.html`); the manifest `200 application/json`; the first CORS call `200` with `access-control-allow-origin: https://ourplayers.adveis.dev`; the second `200` with no `access-control-allow-origin` header (the browser blocks the read). Then open the site in a browser: Today loads.

If the token stops working (a failed run with an authentication error), section 6 "Cloudflare" covers rolling it.
