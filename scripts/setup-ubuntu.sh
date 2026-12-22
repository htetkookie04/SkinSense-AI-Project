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

set -euo pipefail

cd "$(dirname "$0")/.."
APP_DIR="$(pwd)"
WEB_PORT="${WEB_PORT:-5000}"
AI_PORT="${AI_PORT:-8000}"
DOMAIN="${DOMAIN:-}"

step() { printf '\n\033[1;35m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33mWARNING: %s\033[0m\n' "$*"; }

if [ "$(id -u)" -eq 0 ]; then
  warn "Running as root. It works, but a normal user with sudo is safer."
fi

# ---------------------------------------------------------------------------
step "1/8  System packages"
sudo apt-get update -y
sudo apt-get install -y git curl ca-certificates python3 python3-venv \
  python3-pip libglib2.0-0 ufw iproute2

# Node.js 18+ (NodeSource 22.x if missing or too old)
NODE_MAJOR=0
command -v node >/dev/null && NODE_MAJOR="$(node -v | tr -d v | cut -d. -f1)"
if [ "$NODE_MAJOR" -lt 18 ]; then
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
if [ "$MEM_MB" -lt 3000 ] && [ "$SWAP_MB" -lt 1000 ]; then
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
step "8/8  Firewall"
# Keep SSH open first, on the port this session is using
SSH_PORT="$(echo "${SSH_CONNECTION:-}" | awk '{print $4}')"
sudo ufw allow "${SSH_PORT:-22}/tcp"

if [ -n "$DOMAIN" ]; then
  sudo apt-get install -y nginx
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
  sudo ln -sf /etc/nginx/sites-available/skinsense /etc/nginx/sites-enabled/skinsense
  sudo rm -f /etc/nginx/sites-enabled/default
  sudo nginx -t
  sudo systemctl reload nginx
  sudo ufw allow 'Nginx Full'
else
  sudo ufw allow "$WEB_PORT/tcp"
fi
sudo ufw --force enable
sudo ufw status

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
echo "If the page does not open, also allow the port in the LightNode control panel firewall (if enabled)."
