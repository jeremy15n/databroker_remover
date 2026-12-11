#!/bin/bash
# Privacy Toolkit - start script for macOS and Linux.
# On a Mac you can double-click "Setup-Mac.command" instead of running this.
# Everything else (email account, your details) is set up in the browser.
set -e
cd "$(dirname "$0")/.."

fail() { echo ""; echo "ERROR: $1"; echo ""; read -rp "Press Enter to close" _; exit 1; }
open_url() { (command -v open >/dev/null && open "$1") || (command -v xdg-open >/dev/null && xdg-open "$1") || true; } 2>/dev/null

echo "============================================"
echo "  Privacy Toolkit"
echo "============================================"
echo ""

if ! command -v docker >/dev/null 2>&1; then
    echo "Docker is required and is not installed. Opening the download page..."
    open_url "https://docs.docker.com/get-docker/"
    fail "Install Docker, then run this again."
fi

if ! docker info >/dev/null 2>&1; then
    echo "Starting Docker (this can take a minute)..."
    if [[ "$OSTYPE" == darwin* ]]; then open -a Docker || true; fi
    for _ in $(seq 1 60); do
        sleep 3
        docker info >/dev/null 2>&1 && break
    done
    docker info >/dev/null 2>&1 || fail "Docker did not start. Start it manually, then run this again."
fi
docker compose version >/dev/null 2>&1 || fail "Docker Compose v2 is required (included with Docker Desktop)."
echo "Docker is running."

# Only a random key for the internal scanner service; everything else is set in the browser
if ! grep -qE '^ZAP_API_KEY=[^[:space:]]+' .env 2>/dev/null; then
    KEY=$(LC_ALL=C tr -dc 'a-f0-9' </dev/urandom | head -c 48)
    umask 077
    [ -s .env ] && [ "$(tail -c1 .env)" != "" ] && echo >> .env
    printf '# Internal key for the website scanner (generated, keep private)\nZAP_API_KEY=%s\n' "$KEY" >> .env
    umask 022
fi

echo ""
echo "Building and starting (the first time takes 5-10 minutes)..."
docker compose up --build -d || fail "Docker could not start the app. See the messages above."

echo "Waiting for the app..."
ready=no
for _ in $(seq 1 90); do
    sleep 2
    if curl -fs -o /dev/null http://localhost:3000; then ready=yes; break; fi
done

echo ""
if [ "$ready" = yes ]; then
    echo "============================================"
    echo "  Ready!  http://localhost:3000"
    echo "============================================"
    open_url "http://localhost:3000"
else
    echo "The app is taking longer than expected. Check: docker compose logs app"
fi
echo ""
echo "Finish setting up in the browser (your details, then Settings > Email)."
echo "To stop it: docker compose down    To start again: run this script again"
echo ""
