# Privacy Toolkit

A self-hosted personal privacy dashboard. It runs on your own computer in Docker
and opens in your browser at http://localhost:3000.

| Page | What it does |
|------|--------------|
| **Overview** | Your risk level and a prioritized "what to fix" list |
| **Breaches** | Which data breaches contain your email, and whether passwords leaked (free [XposedOrNot](https://xposedornot.com) lookup, or Have I Been Pwned with your own key). Also checks a password against Pwned Passwords without sending it anywhere |
| **People search** | 27 people-search sites (Spokeo, Whitepages, TruePeopleSearch, ...). One click opens a search pre-filled with your name and city; mark whether you're listed, then use the opt-out link. Status is tracked |
| **Removal** | One click emails deletion requests (CCPA / GDPR templates) to 75+ data brokers from your own email account, with history, a re-send cooldown and a list of brokers that need a web form |
| **Deep search** | Passive OSINT with [SpiderFoot](https://github.com/smicallef/spiderfoot): what public sources say about your email, name, phone and usernames |
| **Domain scan** | Vulnerability scan of websites/servers **you own**, using [Nuclei](https://github.com/projectdiscovery/nuclei) and [OWASP ZAP](https://www.zaproxy.org/). Ownership is verified with a DNS record or file |
| **Settings** | Email sending (Gmail / Outlook / any SMTP), your details, optional HIBP key, delete all data |

Everything is stored in a local SQLite database. Nothing is sent anywhere except
the lookups each page names.

## Quick start (one click)

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) (free).
2. Download this project and unzip it (or `git clone` it).
3. Double-click the launcher:
   - **Windows:** `Setup-Windows.bat`
   - **Mac:** `Setup-Mac.command` (the first time, right-click it and choose **Open**)
   - **Linux:** `bash scripts/setup.sh`

The launcher asks no questions. It starts Docker if needed, builds everything
(5-10 minutes the first time, seconds afterwards) and opens the app. Then:

1. Enter your name and email on the welcome screen and click **Start my scan**.
2. Work down the Overview list.
3. To send removal requests, connect your email under **Settings**. For Gmail you
   need an [App Password](https://myaccount.google.com/apppasswords) (Google
   requires 2-Step Verification for it); your normal password won't work.

Run the same launcher any time to start the app again.

## Manual start

```bash
cp .env.example .env            # then set ZAP_API_KEY to any random string
docker compose up --build -d
# open http://localhost:3000
docker compose down             # stop (data is kept)
docker compose down -v          # stop and delete all data
```

Development without Docker (domain and deep search need the containers):

```bash
npm install
npx prisma migrate dev   # Prisma settings are in prisma.config.ts
npx prisma db seed
npm run dev
```

## Limits worth knowing

- **People-search checks are manual.** These sites block automated lookups, so
  the app opens each search for you and you mark the result. Most opt-outs also
  need a web form and an email confirmation.
- **Breach lookups** through XposedOrNot are limited to about 25 per hour; results
  are cached for a day.
- **SpiderFoot** is no longer actively developed, so some of its modules return
  nothing. Deep search is passive only (it never touches your accounts).
- **Domain scans:** only scan systems you own or have written permission to test.
  Scanning other people's systems can be illegal. OpenVAS/Greenbone network
  scanning is not included.
- **No login.** The app only listens on this computer (127.0.0.1). Don't expose
  port 3000 to a network.
- **Your email password is stored unencrypted** in the local database (the
  `dbdata` Docker volume), so the app can send on your behalf. Use a Gmail App
  Password rather than your real password: you can revoke it at any time at
  myaccount.google.com/apppasswords. **Settings > Delete all my data** removes it.

## Development

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint (no warnings allowed)
npm test            # Vitest unit tests (tests/)
npm run build       # production build
```

CI (`.github/workflows/ci.yml`) runs all of these plus the migrations, seed,
worker bundle and Docker image builds on every push to `main` and every pull
request.

## Tech stack

Next.js 16 (App Router, server actions), React 19, Prisma 7 + SQLite (better-sqlite3
driver adapter, WAL mode), Tailwind,
nodemailer. Docker Compose services: `app` (web), `worker` (runs domain scans),
`zap` and `spiderfoot`.

## Troubleshooting

**Launcher window closes / errors** - Make sure Docker Desktop is installed and
running, then run the launcher again. Logs: `docker compose logs app`.

**Gmail says "Username and Password not accepted"** - Use a 16-character App
Password, not your normal password.

**Deep search or domain scan unavailable** - Check `docker compose ps`; all four
services should be running. Logs: `docker compose logs spiderfoot worker zap`.

**Start over** - Settings > Delete all my data, or `docker compose down -v`.

See [SETUP-GUIDE.md](lib/data-broker-remover/SETUP-GUIDE.md) for settings, VPN
routing and more.

## License

MIT License - see [LICENSE](LICENSE).

---

Originally built by [Visible](https://www.visible.cx) as Data Broker Remover. This
fork adds breach checks, people-search tracking, OSINT, domain scanning and a
one-click launcher.
