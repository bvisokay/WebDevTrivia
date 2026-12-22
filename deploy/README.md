# Deploying on Rocky Linux 10 (Nginx, shared VPS)

The API runs from a git checkout on the server. The UI is built on your own machine and uploaded, so the server does not need Node.

These steps use the subdomain `trivia.domain1.com`. Replace it with your own; a full domain works the same way.

| Path on the server | |
|---|---|
| `/opt/web-dev-trivia` | git checkout, owned by your login user (backend and deploy files) |
| `/opt/web-dev-trivia/backend/.venv` | API virtualenv |
| `/var/www/trivia.domain1.com/html` | built UI, served by Nginx |
| `/etc/nginx/conf.d/trivia.domain1.com.conf` | Nginx site |
| `/etc/web-dev-trivia/env` | API environment (`env.example`) |
| `/var/lib/web-dev-trivia/trivia.db` | SQLite database (systemd `StateDirectory`) |
| `/var/lib/web-dev-trivia/backups/` | nightly gzip'd backups (14 kept) |

Keep the checkout out of `/var/www`. Only the built UI belongs there, so a web server mistake cannot expose the source or `.git`.

## How a subdomain shares the server's IP

All sites listen on ports 80 and 443 of the same IP. Nginx compares the requested hostname with each `server_name` and uses the matching block. A new subdomain therefore needs a DNS record, its own file in `/etc/nginx/conf.d/`, and a certificate. The existing sites' files do not change.

uvicorn listens only on `127.0.0.1:8010`. Each app needs its own port. Check that it is free with `sudo ss -ltnp | grep :8010`; if it is taken, change it in both `web-dev-trivia.service` and the Nginx `upstream`.

SELinux is out of scope here. If it is enforcing, Nginx needs `httpd_can_network_connect` to reach uvicorn.

## First install

### 1. DNS

Add an `A` record for `trivia` pointing to the server's IPv4 address. Add an `AAAA` record only if the server is reachable over IPv6. Check it with `dig +short trivia.domain1.com`.

### 2. API (on the server)

Run as your normal login user, not root.

```bash
sudo dnf install -y nginx python3 python3-pip git rsync     # certbot is assumed to be installed already
sudo useradd --system --home-dir /var/lib/web-dev-trivia --shell /sbin/nologin trivia

sudo install -d -o "$USER" -g "$(id -gn)" /opt/web-dev-trivia
git clone -b v2.0 https://github.com/bvisokay/WebDevTrivia.git /opt/web-dev-trivia   # use main once v2.0 is merged
cd /opt/web-dev-trivia

python3 -m venv backend/.venv
backend/.venv/bin/pip install ./backend

sudo install -d -m 0750 -g trivia /etc/web-dev-trivia
sudo install -m 0640 -g trivia deploy/env.example /etc/web-dev-trivia/env

sudo cp deploy/systemd/web-dev-trivia*.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now web-dev-trivia.service web-dev-trivia-backup.timer
curl -s http://127.0.0.1:8010/api/health

# first admin + starter questions
sudo deploy/bin/trivia-admin create-admin you@example.com
sudo deploy/bin/trivia-admin seed
```

### 3. UI

On the server, create the web directory, owned by the user you connect as over SSH:

```bash
sudo install -d -o "$USER" -g "$(id -gn)" /var/www/trivia.domain1.com /var/www/trivia.domain1.com/html
```

On your own machine, in the project:

```bash
(cd frontend && npm ci)      # first time, or when dependencies change
deploy/bin/deploy-frontend user@server trivia.domain1.com
```

The script builds, uploads, and removes files left over from older builds. It stops if the target directory holds a different site.

### 4. Nginx and HTTPS (on the server)

```bash
cd /opt/web-dev-trivia
sed 's/trivia\.domain1\.com/trivia.YOURDOMAIN.com/g' deploy/nginx/web-dev-trivia.conf \
  | sudo tee /etc/nginx/conf.d/trivia.YOURDOMAIN.com.conf > /dev/null
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx --redirect -d trivia.YOURDOMAIN.com
```

Certbot edits the installed file the same way it did for your other sites: it adds the `listen 443 ssl` and certificate lines and a redirect from port 80. It renews this certificate along with the others. Do not copy the template over the installed file later, because that would remove Certbot's lines.

Sign in only after HTTPS works: the session cookie is marked `Secure`, so login does not work over plain HTTP.

## Updating

API, on the server:

```bash
cd /opt/web-dev-trivia && git pull
backend/.venv/bin/pip install ./backend
sudo systemctl restart web-dev-trivia      # ExecStartPre runs `trivia-admin migrate`
```

UI, on your own machine: `deploy/bin/deploy-frontend user@server trivia.domain1.com`

When a release changes both, update the API first.

## Operations

- Logs: `journalctl -u web-dev-trivia -f`
- Health: `curl -s https://trivia.domain1.com/api/health`
- Backup now: `sudo systemctl start web-dev-trivia-backup`
- Restore: `sudo systemctl stop web-dev-trivia`, then `gunzip -c backups/trivia-….db.gz > trivia.db` (as `trivia`, inside `/var/lib/web-dev-trivia`), remove any `trivia.db-wal` and `trivia.db-shm`, then start the service.
- Admin tasks: `sudo /opt/web-dev-trivia/deploy/bin/trivia-admin --help`
