# Privacy Toolkit - Setup Guide

## Quick start

Double-click `Setup-Windows.bat` (Windows) or `Setup-Mac.command` (Mac), or run
`bash scripts/setup.sh` (Linux). The launcher:

1. checks that Docker is installed and starts it if needed,
2. creates `.env` with a random `ZAP_API_KEY` if it doesn't exist,
3. runs `docker compose up --build -d`,
4. waits for the app and opens http://localhost:3000.

Everything else (your details, email account, HIBP key) is set in the browser.

## Connecting your email (for removal requests)

Open **Settings > Email sending** and pick a provider.

### Gmail (recommended, 500 emails/day)

Gmail doesn't let apps sign in with your normal password. You create a separate
16-character **App Password** for this app:

1. Turn on [2-Step Verification](https://myaccount.google.com/signinoptions/twosv).
2. Create an App Password at https://myaccount.google.com/apppasswords.
3. Paste it into the Password field (spaces are fine), click **Save**, then **Send test email**.

You can revoke the App Password at any time without changing your Google password.

### Outlook / Hotmail

Uses `smtp-mail.outlook.com:587`. Microsoft has been turning off password sign-in
for SMTP on many accounts; if the test fails, use Gmail or Other.

### Other (any SMTP)

Any provider that gives you SMTP details (Fastmail, Zoho, iCloud with an
app-specific password, Brevo or Resend with a verified domain, ...).

## Breach lookups

By default the Breaches page uses the free [XposedOrNot API](https://xposedornot.com/api_doc)
(about 25 lookups per hour; results are cached for 24 hours). To use Have I Been
Pwned's database instead, buy a key at https://haveibeenpwned.com/API/Key and paste
it under **Settings > Breach lookup**.

The password checker hashes your password in the browser and sends only the first
5 characters of the hash to Pwned Passwords (k-anonymity), so the password itself
never leaves your computer.

## Domain scan

For websites and servers you own. Add a target, prove ownership with one of:

- a DNS TXT record at `_surface-scanner.<your-domain>` containing the token shown, or
- a file at `https://<your-domain>/.well-known/surface-scanner.txt` containing the token.

Private addresses (192.168.x.x, 10.x.x.x, localhost, ...) only need a checkbox
confirming you own them.

Scan profiles:

| Profile | Tools | Notes |
|---------|-------|-------|
| Quick | Nuclei (safe templates) | A few minutes |
| Standard | Nuclei + ZAP spider and passive scan | Doesn't send attack payloads |
| Full | Adds ZAP active scan | Sends attack payloads; can change data or slow the site |

Nuclei never runs DoS, fuzzing, brute-force or intrusive templates. Results can be
exported as JSON or CSV.

OpenVAS/Greenbone (network vulnerability scanning) is not included: it needs
several GB of feed data and its own set of containers.

## Settings in `.env`

You normally don't edit `.env`. Restart with the launcher (or
`docker compose up -d`) after changing it.

| Variable | Default | Description |
|----------|---------|-------------|
| `ZAP_API_KEY` | (random, set by launcher) | Shared secret for the ZAP container. Required |
| `COOLDOWN_DAYS` | `45` | Days before removal requests can be re-sent |
| `EMAIL_SEND_DELAY_MS` | `2000` | Pause between removal emails |
| `NUCLEI_RATE_LIMIT` | `50` | Nuclei requests per second |
| `ZAP_SPIDER_MINUTES` | `10` | Max ZAP spider time |
| `ZAP_ACTIVE_MINUTES` | `60` | Max ZAP active scan time |
| `REQUIRE_VERIFICATION` | `true` | Set `false` to scan public targets without the ownership check |
| `ALLOWED_HOSTS` | - | Extra hostnames allowed to open the app (comma-separated) |
| `SPIDERFOOT_URL` | `http://spiderfoot:5001` | Where the app reaches SpiderFoot |
| `ZAP_URL` | `http://zap:8080` | Where the worker reaches ZAP |

Older versions kept email settings in `.env` (`SMTP_HOST`, `SMTP_PORT`,
`SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `REPLY_TO`, `HIBP_API_KEY`).
Those are still used if nothing has been saved on the Settings page.

## NordVPN (optional)

Routes the app's outbound traffic (removal emails, breach lookups, deep search and
scans) through NordVPN.

1. Get a token at https://my.nordaccount.com/dashboard/nordvpn/manual-configuration/
   and add `NORDVPN_TOKEN=...` to `.env`.
2. Add `SPIDERFOOT_URL=http://127.0.0.1:5001` to `.env` (in VPN mode the app and
   SpiderFoot share the VPN container's network).
3. Create `docker-compose.override.yml`:

```yaml
services:
  app:
    ports: !reset []
    network_mode: "service:vpn"
  worker:
    network_mode: "service:vpn"
  spiderfoot:
    network_mode: "service:vpn"

  vpn:
    image: ghcr.io/bubuntux/nordvpn
    cap_add:
      - NET_ADMIN
      - NET_RAW
    environment:
      - TOKEN=${NORDVPN_TOKEN}
      - CONNECT=United_States
      - TECHNOLOGY=NordLynx
      - NETWORK=192.168.1.0/24
    sysctls:
      - net.ipv6.conf.all.disable_ipv6=1
    ports:
      - "127.0.0.1:3000:3000"
    restart: unless-stopped
```

4. Run the launcher again (or `docker compose up --build -d`).

ZAP stays outside the VPN; its traffic only goes to targets you have verified.

## Data

All data is in the `dbdata` Docker volume (SQLite at `/app/data/databroker.db`);
SpiderFoot keeps its scans in `sfdata`.

- Delete your personal data: **Settings > Delete all my data**
- Delete everything, including domain-scan history: `docker compose down -v`

## Troubleshooting

**Launcher closes or shows an error** - Start Docker Desktop and run it again.
Logs: `docker compose logs app`.

**"Username and Password not accepted" (Gmail)** - Use an App Password (see above).

**Breach lookup says rate limited** - XposedOrNot allows about 25 lookups an hour.
Wait, or add an HIBP key.

**Domain scan stuck at "queued"** - Check `docker compose logs worker`. The first
scan downloads Nuclei templates, which takes a minute.

**Deep search unavailable** - `docker compose ps` should show `spiderfoot` running;
check `docker compose logs spiderfoot`.

**NordVPN not connecting** - Check the token, try another country in `CONNECT`,
and check `docker compose logs vpn`.
