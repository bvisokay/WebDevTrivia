# Deploying on Rocky Linux 10 (Nginx, shared VPS)

The API runs from a git checkout on the server. The UI is built on your own machine and uploaded, so the server does not need Node.

## Choose the address

The app can live on a subdomain of a domain you already use, or on its own domain. Only the values below and the DNS records differ.

| | Subdomain | Full domain |
|---|---|---|
| `SITE` (main hostname) | `trivia.domain1.com` | `domain2.com` |
| `NAMES` (all hostnames) | `trivia.domain1.com` | `domain2.com www.domain2.com` |

Set them in each shell you use, on the server and on your own machine. The commands below rely on them.

```bash
# Subdomain
SITE=trivia.domain1.com
NAMES="$SITE"

# or full domain (leave out www.$SITE if you do not want www)
SITE=domain2.com
NAMES="$SITE www.$SITE"
```

The app must be at the root of its hostname. A path such as `domain1.com/trivia` is not supported.

## Layout

| Path on the server | |
|---|---|
| `/opt/web-dev-trivia` | git checkout, owned by your login user (backend and deploy files) |
| `/opt/web-dev-trivia/backend/.venv` | API virtualenv |
| `/var/www/$SITE/html` | built UI, served by Nginx |
| `/etc/nginx/conf.d/$SITE.conf` | Nginx site |
| `/etc/web-dev-trivia/.env` | API environment (`env.example`) |
| `/etc/web-dev-trivia/smtp.env` | optional mail login for support messages (`smtp.env.example`) |
| `/var/lib/web-dev-trivia/trivia.db` | SQLite database (systemd `StateDirectory`) |
| `/var/lib/web-dev-trivia/backups/` | nightly gzip'd backups (14 kept) |

Keep the checkout out of `/var/www`. Only the built UI belongs there, so a web server mistake cannot expose the source or `.git`.

## How sites share the server's IP

All sites listen on ports 80 and 443 of the same IP. Nginx compares the requested hostname with each `server_name` and uses the matching block. A new subdomain or domain therefore needs DNS, its own file in `/etc/nginx/conf.d/`, and a certificate. The existing sites' files do not change.

uvicorn listens only on `127.0.0.1:8010`. Each app needs its own port. Check that it is free with `sudo ss -ltnp | grep :8010`; if it is taken, change it in both `web-dev-trivia.service` and the Nginx `upstream`.

SELinux is out of scope here. If it is enforcing, Nginx needs `httpd_can_network_connect` to reach uvicorn.

## First install

### 1. DNS

Point every hostname in `NAMES` to the server's IPv4 address with an `A` record:

- **Subdomain:** in `domain1.com`'s DNS, add a CNAME record for `trivia`.
- **Full domain:** in `domain2.com`'s DNS, add a record for `@` (the domain itself) and, if you use it, one for `www`.

Add matching `AAAA` records only if the server is reachable over IPv6. Before step 4, check that each name returns the server's IP:

```bash
for n in $NAMES; do echo "$n: $(dig +short "$n")"; done
```

### 2. API (on the server)

Run as your normal login user, not root.

```bash
sudo dnf install -y nginx python3 python3-pip git rsync     # certbot is assumed to be installed already
sudo useradd --system --home-dir /var/lib/web-dev-trivia --shell /sbin/nologin trivia
```

_note: The command above creates a system user account named trivia, typically used to run an application or service securely on Linux._


```bash
sudo install -d -o trivia -g "$(id -gn)" /opt/web-dev-trivia
git clone -b v2.0 https://github.com/bvisokay/WebDevTrivia.git /opt/web-dev-trivia   # use main once v2.0 is merged
git clone  https://github.com/bvisokay/WebDevTrivia.git /opt/web-dev-trivia   # use main once v2.0 is merged
cd /opt/web-dev-trivia

python3 -m venv backend/.venv
backend/.venv/bin/pip install ./backend

sudo install -d -m 0750 -g trivia /etc/web-dev-trivia
sudo install -m 0640 -g trivia deploy/env.example /etc/web-dev-trivia/.env

sudo cp deploy/systemd/web-dev-trivia*.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now web-dev-trivia.service web-dev-trivia-backup.timer
curl -s http://127.0.0.1:8010/api/health

# ensure proper permissions
sudo chown -R "$USER:$(id -gn)" /opt/web-dev-trivia
sudo chmod -R a+rX /opt/web-dev-trivia

# first admin + starter questions
sudo deploy/bin/trivia-admin create-admin you@example.com
sudo deploy/bin/trivia-admin seed
```

### 3. UI

On the server, create the web directory, owned by the user you connect as over SSH:

```bash
sudo install -d -o "$USER" -g "$(id -gn)" "/var/www/$SITE" "/var/www/$SITE/html"
```

On your own machine, in the project:

```bash
(cd frontend && npm ci)      # first time, or when dependencies change
# build manually (delete existing frontend dist/ directory if it exists)
npm run build

# alternatively
deploy/bin/deploy-frontend user@server "$SITE"
```

The script builds, uploads, and removes files left over from older builds. It stops if the target directory holds a different site.

### 4. Nginx and HTTPS (on the server)

```bash
cd /opt/web-dev-trivia
sed -e "s/@SITE@/$SITE/g" -e "s/@NAMES@/$NAMES/g" deploy/nginx/web-dev-trivia.conf \
  | sudo tee "/etc/nginx/conf.d/$SITE.conf" > /dev/null
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx --redirect -d "${NAMES// /,}"      # one certificate for all names
```

Certbot edits the installed file the same way it did for your other sites: it adds the `listen 443 ssl` and certificate lines and a redirect from port 80. It renews this certificate along with the others. Do not copy the template over the installed file later, because that would remove Certbot's lines.

Sign in only after HTTPS works: the session cookie is marked `Secure`, so login does not work over plain HTTP.

## Support messages by email (optional)

A timer emails new support messages once a day at 2pm New York time. It logs in to an existing mail account over TLS, so the VPS does not run a mail server, opens no ports, and needs no SPF or DKIM records of its own.

Use a password made only for this, such as a Gmail app password (needs 2-Step Verification) or an SMTP key from a mail service. Then, on the server:

```bash
cd /opt/web-dev-trivia
sudo install -m 0600 deploy/smtp.env.example /etc/web-dev-trivia/smtp.env
sudoedit /etc/web-dev-trivia/smtp.env
sudo cp deploy/systemd/web-dev-trivia-support-email.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload

# send a test: submit the support form once, then
sudo systemctl start web-dev-trivia-support-email
journalctl -u web-dev-trivia-support-email -n 20

sudo systemctl enable --now web-dev-trivia-support-email.timer
```

The file is readable only by root, and systemd passes it only to this job, not to the API. If the test times out, the VPS provider may be blocking outgoing port 465; try `TRIVIA_SMTP_PORT=587`. Messages stay pending until the mail server accepts them, so a failed day is included in the next email.

To read new messages without email: `sudo deploy/bin/trivia-admin email-support --dry-run`

## Updating

API, on the server:

```bash
cd /opt/web-dev-trivia && git pull
backend/.venv/bin/pip install ./backend
sudo systemctl restart web-dev-trivia      # ExecStartPre runs `trivia-admin migrate`
```

UI, on your own machine: `deploy/bin/deploy-frontend user@server "$SITE"`

When a release changes both, update the API first.

systemd: the installed units are copies, so `git pull` does not change them. After a release that changes `deploy/systemd/`, copy them again before restarting:

```bash
sudo cp deploy/systemd/web-dev-trivia*.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
```

The API settings file is `/etc/web-dev-trivia/.env`. If your server still has it as `env`, rename it first: `sudo mv -n /etc/web-dev-trivia/env /etc/web-dev-trivia/.env`

Nginx: Certbot has edited the installed file, so copy changes to `deploy/nginx/web-dev-trivia.conf` across by hand. If yours has no `trivia_support`, add the `limit_req_zone ... zone=trivia_support` line at the top and the `location = /api/support` block next to the login one, then run `sudo nginx -t && sudo systemctl reload nginx`.

Question packs, on the server after `git pull` (safe to repeat; existing questions are skipped):

```bash
cd /opt/web-dev-trivia/backend
sudo ../deploy/bin/trivia-admin import-csv question_packs/*.csv
```

## Operations

- Logs: `journalctl -u web-dev-trivia -f`
- Health: `curl -s "https://$SITE/api/health"`
- Backup now: `sudo systemctl start web-dev-trivia-backup`
- Restore: `sudo systemctl stop web-dev-trivia`, then `gunzip -c backups/trivia-….db.gz > trivia.db` (as `trivia`, inside `/var/lib/web-dev-trivia`), remove any `trivia.db-wal` and `trivia.db-shm`, then start the service.
- Admin tasks: `sudo /opt/web-dev-trivia/deploy/bin/trivia-admin --help`
