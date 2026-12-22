#!/usr/bin/env bash
# One-time setup of SkinSense on a fresh Ubuntu VPS (e.g. LightNode).
# Tested target: Ubuntu 24.04 (Python 3.12). Ubuntu 22.04 also works.
#
# Run from the project folder, as a normal user with sudo rights:
#   bash scripts/setup-ubuntu.sh
#       -> site on http://<server-ip>:<port>   (port 5000, or the next free one)
#   DOMAIN=skin.example.com bash scripts/setup-ubuntu.sh
#       -> nginx serves the site on port 80 for your domain
#
# Optional settings: WEB_PORT (default 5000), AI_PORT (default 8000).
# If a port is taken, the next free one is used.
# Safe to run again (e.g. after git pull): it reinstalls and restarts.
#
# Shared server? It leaves other projects alone: no system upgrade, never
# replaces an existing Node.js, never turns the firewall on, never removes
# other nginx sites, and only manages its own PM2 apps (skinsense-*).

set -euo pipefail

cd "$(dirname "$0")/.."
APP_DIR="$(pwd)"
WEB_PORT="${WEB_PORT:-5000}"
AI_PORT="${AI_PORT:-8000}"
DOMAIN="${DOMAIN:-}"

step() { printf '\n\033[1;35m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33mWARNING: %s\033[0m\n' "$*"; }

# Show what is on this server first, and ask before changing anything
bash "$APP_DIR/scripts/check-server.sh" || true
if [ -t 0 ] && [ "${YES:-}" != "1" ]; then
  printf '\nContinue with the setup? [y/N] '
  read -r answer
  case "$answer" in y | Y | yes) ;; *) echo "Stopped. Nothing was changed."; exit 0 ;; esac
fi

if [ "$(id -u)" -eq 0 ]; then
  warn "Running as root. It works, but a normal user with sudo is safer."
fi

# ---------------------------------------------------------------------------
step "1/8  System packages"
sudo apt-get update -y
sudo apt-get install -y git curl ca-certificates python3 python3-venv \
  python3-pip libglib2.0-0 iproute2

# Node.js 18+. Install Node 22 only if Node is missing: an existing older
# Node may be needed by other projects, so it is never replaced.
if command -v node >/dev/null; then
  if [ "$(node -v | tr -d v | cut -d. -f1)" -lt 18 ]; then
    echo "Node.js $(node -v) is installed but SkinSense needs 18+." >&2
    echo "Not replacing it (other apps may use it). Install a newer one with nvm," >&2
    echo "e.g. https://github.com/nvm-sh/nvm, then run this script again." >&2
    exit 1
  fi
else
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
echo "Node $(node -v), $(python3 --version)"

# The M1 model was saved with scikit-learn 1.9, which needs Python 3.11+
if ! python3 -c 'import sys; sys.exit(sys.version_info < (3, 11))'; then
  warn "Python is older than 3.11. Model M1 may fail to load. Ubuntu 24.04 is recommended."
fi

# ---------------------------------------------------------------------------
step "2/8  Memory"
MEM_MB="$(free -m | awk '/^Mem:/ {print $2}')"
SWAP_MB="$(free -m | awk '/^Swap:/ {print $2}')"
echo "RAM ${MEM_MB} MB, swap ${SWAP_MB} MB"
if [ "$MEM_MB" -lt 3000 ] && [ "$SWAP_MB" -lt 1000 ] && [ ! -e /swapfile ]; then
  echo "Adding a 2 GB swap file so PyTorch has enough memory..."
  sudo fallocate -l 2G /swapfile || sudo dd if=/dev/zero of=/swapfile bs=1M count=2048
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
fi

# ---------------------------------------------------------------------------
step "3/8  Ports"
# Ports used by an earlier run of this app may be busy with our own processes
if command -v pm2 >/dev/null; then pm2 delete skinsense-web skinsense-ai >/dev/null 2>&1 || true; fi

port_free() { ! ss -ltnH "sport = :$1" | grep -q .; }
next_free() {
  local port="$1"
  while ! port_free "$port" || [ "$port" = "${2:-}" ]; do port=$((port + 1)); done
  echo "$port"
}
WEB_PORT="$(next_free "$WEB_PORT")"
AI_PORT="$(next_free "$AI_PORT" "$WEB_PORT")"
echo "Website + API port: $WEB_PORT (public)"
echo "AI service port:    $AI_PORT (private, 127.0.0.1 only)"

# ---------------------------------------------------------------------------
step "4/8  AI service (Python)"
cd "$APP_DIR/ai-service"
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/pip install --upgrade pip
# CPU-only PyTorch: the default Linux wheel pulls in several GB of CUDA
.venv/bin/pip install --index-url https://download.pytorch.org/whl/cpu torch torchvision
.venv/bin/pip install -r requirements.txt

# ---------------------------------------------------------------------------
step "5/8  Website and server (Node.js)"
cd "$APP_DIR"
npm --prefix server ci --omit=dev
npm --prefix client ci
npm --prefix client run build
# The built site is in client/dist; the build tools are no longer needed
rm -rf "$APP_DIR/client/node_modules"

# ---------------------------------------------------------------------------
step "6/8  Configuration (server/.env)"
ENV_FILE="$APP_DIR/server/.env"
if [ -n "$DOMAIN" ]; then HOST=127.0.0.1; else HOST=0.0.0.0; fi
[ -f "$ENV_FILE" ] && cp "$ENV_FILE" "$ENV_FILE.bak"
cat >"$ENV_FILE" <<EOF
# Written by scripts/setup-ubuntu.sh (previous file: server/.env.bak)
PORT=$WEB_PORT
HOST=$HOST
AI_SERVICE_URL=http://127.0.0.1:$AI_PORT
EOF
cat "$ENV_FILE"

# ---------------------------------------------------------------------------
step "7/8  Start with PM2 (restarts on crash and after reboot)"
command -v pm2 >/dev/null || sudo npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 save
sudo env PATH="$PATH" "$(command -v pm2)" startup systemd -u "$USER" --hp "$HOME" >/dev/null

# ---------------------------------------------------------------------------
step "8/8  Web access (nginx, firewall)"
if [ -n "$DOMAIN" ]; then
  # Port 80 taken by something other than nginx (e.g. Apache): don't fight it
  if ss -ltnpH "sport = :80" 2>/dev/null | grep -q . &&
    ! ss -ltnpH "sport = :80" 2>/dev/null | grep -q nginx &&
    ! sudo ss -ltnpH "sport = :80" 2>/dev/null | grep -q nginx; then
    warn "Port 80 is used by another web server, not nginx. Skipping nginx."
    warn "SkinSense runs on port $WEB_PORT; add a proxy for $DOMAIN in that server."
    DOMAIN=""
  elif grep -rqs "server_name[^;]*\b$DOMAIN\b" /etc/nginx/sites-enabled/ --exclude=skinsense; then
    warn "Another nginx site already uses $DOMAIN. Skipping nginx."
    DOMAIN=""
  fi
fi

if [ -n "$DOMAIN" ]; then
  command -v nginx >/dev/null || sudo apt-get install -y nginx
  sudo tee /etc/nginx/sites-available/skinsense >/dev/null <<EOF
server {
    listen 80;
    server_name $DOMAIN;
    client_max_body_size 6m;

    location / {
        proxy_pass http://127.0.0.1:$WEB_PORT;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 120s;
    }
}
EOF
  # Only our own site is added; other sites (including "default") stay
  sudo ln -sf /etc/nginx/sites-available/skinsense /etc/nginx/sites-enabled/skinsense
  if ! sudo nginx -t; then
    sudo rm -f /etc/nginx/sites-enabled/skinsense
    warn "nginx config test failed, so the SkinSense site was removed again."
    DOMAIN=""
  else
    sudo systemctl reload nginx
  fi
fi

# Firewall: only add rules when ufw is already on. Turning it on could block
# ports that other projects on this server rely on.
if sudo ufw status 2>/dev/null | grep -q "Status: active"; then
  if [ -n "$DOMAIN" ]; then sudo ufw allow 'Nginx Full'; else sudo ufw allow "$WEB_PORT/tcp"; fi
else
  echo "ufw is off; not turning it on (could block other projects)."
fi

# ---------------------------------------------------------------------------
step "Checking"
echo "Waiting for the AI models to load..."
for _ in $(seq 1 60); do
  curl -fs "http://127.0.0.1:$AI_PORT/health" >/dev/null && break
  sleep 2
done
curl -fs "http://127.0.0.1:$AI_PORT/health" >/dev/null &&
  echo "AI service:  OK" || warn "AI service did not answer. See: pm2 logs skinsense-ai"
curl -fs "http://127.0.0.1:$WEB_PORT/api/health" >/dev/null &&
  echo "Web server:  OK" || warn "Web server did not answer. See: pm2 logs skinsense-web"

SERVER_IP="$(hostname -I | awk '{print $1}')"
echo
if [ -n "$DOMAIN" ]; then
  echo "SkinSense is running: http://$DOMAIN  (point the domain's A record to $SERVER_IP)"
  echo "For HTTPS: sudo apt-get install -y certbot python3-certbot-nginx && sudo certbot --nginx -d $DOMAIN"
else
  echo "SkinSense is running: http://$SERVER_IP:$WEB_PORT"
fi
echo "If the page does not open, allow port ${DOMAIN:+80}${DOMAIN:-$WEB_PORT} in the LightNode control panel firewall (if enabled)."
