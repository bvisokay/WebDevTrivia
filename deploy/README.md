# Deploying on Rocky Linux 10 (Nginx, shared VPS)

Layout on the server:

| Path | |
|---|---|
| `/srv/web-dev-trivia` | git checkout (owned by a deploy user, readable by `trivia` and `nginx`) |
| `/srv/web-dev-trivia/frontend/dist` | static build served by Nginx |
| `/srv/web-dev-trivia/backend/.venv` | API virtualenv |
| `/etc/web-dev-trivia/env` | API environment (`env.example`) |
| `/var/lib/web-dev-trivia/trivia.db` | SQLite database (systemd `StateDirectory`) |
| `/var/lib/web-dev-trivia/backups/` | nightly gzip'd backups (14 kept) |

uvicorn listens on `127.0.0.1:8010`. If that port is already taken by another app on the VPS, change it in both the unit and the Nginx `upstream`. SELinux is out of scope here. If it is enforcing, Nginx needs `httpd_can_network_connect` (or a port label) to reach uvicorn.

## First install

```bash
sudo dnf install -y nginx python3 python3-pip git nodejs npm certbot python3-certbot-nginx
sudo useradd --system --home-dir /var/lib/web-dev-trivia --shell /sbin/nologin trivia

sudo git clone <repo-url> /srv/web-dev-trivia      # then: git checkout main
cd /srv/web-dev-trivia

# API
python3 -m venv backend/.venv
backend/.venv/bin/pip install ./backend
sudo install -d -m 0750 -g trivia /etc/web-dev-trivia
sudo install -m 0640 -g trivia deploy/env.example /etc/web-dev-trivia/env

# Frontend (Node is only needed to build; you can also build elsewhere and copy dist/)
(cd frontend && npm ci && npm run build)

# systemd
sudo cp deploy/systemd/web-dev-trivia*.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now web-dev-trivia.service web-dev-trivia-backup.timer

# first admin + starter questions
sudo deploy/bin/trivia-admin create-admin you@example.com
sudo deploy/bin/trivia-admin seed

# Nginx: edit server_name / cert paths first
sudo cp deploy/nginx/web-dev-trivia.conf /etc/nginx/conf.d/
sudo mkdir -p /var/www/letsencrypt
# Get a cert before enabling the 443 block, for example comment it out, reload, then:
sudo certbot certonly --webroot -w /var/www/letsencrypt -d trivia.example.com
sudo nginx -t && sudo systemctl reload nginx
```

## Updating

```bash
cd /srv/web-dev-trivia && git pull
backend/.venv/bin/pip install ./backend
(cd frontend && npm ci && npm run build)
sudo systemctl restart web-dev-trivia      # ExecStartPre runs `trivia-admin migrate`
```

## Operations

- Logs: `journalctl -u web-dev-trivia -f`
- Health: `curl -s https://trivia.example.com/api/health`
- Backup now: `sudo systemctl start web-dev-trivia-backup`
- Restore: `sudo systemctl stop web-dev-trivia`, then `gunzip -c backups/trivia-….db.gz > trivia.db` (as `trivia`, inside `/var/lib/web-dev-trivia`), remove any `trivia.db-wal` and `trivia.db-shm`, then start the service.
- Admin tasks: `sudo deploy/bin/trivia-admin --help`
