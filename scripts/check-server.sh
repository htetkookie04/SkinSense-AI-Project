#!/usr/bin/env bash
# Read-only check: does SkinSense fit on this server, next to what already
# runs here? Changes nothing and needs no sudo. Run it before setup-ubuntu.sh:
#   bash scripts/check-server.sh
#
# What SkinSense needs (measured):
#   disk  ~1.5 GB  (PyTorch CPU ~0.7-1 GB, other Python libs, Node deps, models)
#   RAM   ~0.6-1 GB while analyzing (AI service), ~60 MB for the web server
#   ports one public (default 5000), one private (default 8000)
#   CPU   about 0.5-1 s of CPU per photo analyzed (limited to 2 threads)

NEED_DISK_MB=2500 # 1.5 GB plus room for build files and uploads
NEED_RAM_MB=1200  # available RAM + free swap

ok() { printf '  \033[32m✓\033[0m %s\n' "$*"; }
bad() { printf '  \033[31m✗\033[0m %s\n' "$*"; PROBLEMS=$((PROBLEMS + 1)); }
note() { printf '  \033[33m!\033[0m %s\n' "$*"; }
head1() { printf '\n\033[1m%s\033[0m\n' "$*"; }
PROBLEMS=0

head1 "System"
. /etc/os-release 2>/dev/null && echo "  OS:  ${PRETTY_NAME:-unknown}"
echo "  CPU: $(nproc) core(s), load average: $(cut -d' ' -f1-3 /proc/loadavg)"

head1 "Disk (folder: $(pwd))"
FREE_DISK_MB="$(df -Pm . | awk 'NR==2 {print $4}')"
df -h . | awk 'NR==2 {printf "  size %s, used %s (%s), free %s\n", $2, $3, $5, $4}'
if [ "$FREE_DISK_MB" -ge "$NEED_DISK_MB" ]; then
  ok "Enough free disk (need about $((NEED_DISK_MB / 1000)).5 GB)"
else
  bad "Only ${FREE_DISK_MB} MB free; SkinSense needs about ${NEED_DISK_MB} MB"
fi

head1 "Memory"
free -m | awk '/^Mem:/ {printf "  RAM:  total %d MB, available %d MB\n", $2, $7}
               /^Swap:/ {printf "  swap: total %d MB, free %d MB\n", $2, $4}'
AVAIL_MB="$(free -m | awk '/^Mem:/ {print $7}')"
SWAP_FREE_MB="$(free -m | awk '/^Swap:/ {print $4}')"
TOTAL_MB="$(free -m | awk '/^Mem:/ {print $2}')"
if [ "$AVAIL_MB" -ge "$NEED_RAM_MB" ]; then
  ok "Enough available RAM for the AI service"
elif [ $((AVAIL_MB + SWAP_FREE_MB)) -ge "$NEED_RAM_MB" ]; then
  note "Tight: works using swap, but analysis will be slower and other apps may slow down"
elif [ "$TOTAL_MB" -lt 3000 ] && [ ! -e /swapfile ]; then
  note "Low RAM. setup-ubuntu.sh will add a 2 GB swap file; analysis may be slow"
else
  bad "Not enough memory: ${AVAIL_MB} MB available + ${SWAP_FREE_MB} MB swap (need ~${NEED_RAM_MB} MB)"
fi

head1 "Software already installed"
if command -v node >/dev/null; then
  NODE_MAJOR="$(node -v | tr -d v | cut -d. -f1)"
  if [ "$NODE_MAJOR" -ge 18 ]; then ok "Node.js $(node -v) (will be reused)"
  else bad "Node.js $(node -v) is too old (need 18+). Other apps may depend on it, so setup will not replace it: use nvm, or ask before upgrading"
  fi
else
  ok "Node.js not installed (setup will install Node 22)"
fi
if command -v python3 >/dev/null; then
  if python3 -c 'import sys; sys.exit(sys.version_info < (3, 11))'; then
    ok "$(python3 --version) (SkinSense uses its own venv, other apps unaffected)"
  else
    note "$(python3 --version): model M1 needs 3.11+; Ubuntu 24.04 recommended"
  fi
fi

head1 "Ports"
port_user() {
  ss -ltnpH "sport = :$1" 2>/dev/null | grep -o 'users:(("[^"]*"' | head -1 | cut -d'"' -f2
}
for port in 5000 8000 80 443; do
  if ss -ltnH "sport = :$port" 2>/dev/null | grep -q .; then
    user="$(port_user "$port")"
    case "$port" in
      5000 | 8000) note "$port in use${user:+ by $user}: setup will pick the next free port" ;;
      *) echo "  · $port in use${user:+ by $user}" ;;
    esac
  else
    case "$port" in
      5000 | 8000) ok "$port free" ;;
      *) echo "  · $port free" ;;
    esac
  fi
done

head1 "Other projects on this server"
FOUND=0
if command -v pm2 >/dev/null; then
  APPS="$(pm2 jlist 2>/dev/null | grep -o '"name":"[^"]*"' | cut -d'"' -f4 | grep -v '^skinsense-' | sort -u | tr '\n' ' ')"
  if [ -n "$APPS" ]; then
    echo "  PM2 apps: $APPS"
    note "They keep running. SkinSense only adds skinsense-web and skinsense-ai."
    FOUND=1
  fi
fi
for svc in nginx apache2 httpd caddy docker mysql postgresql mongod; do
  if systemctl is-active --quiet "$svc" 2>/dev/null; then
    echo "  Service running: $svc"
    FOUND=1
  fi
done
if command -v docker >/dev/null && docker ps >/dev/null 2>&1; then
  COUNT="$(docker ps -q | wc -l)"
  [ "$COUNT" -gt 0 ] && echo "  Docker containers running: $COUNT" && FOUND=1
fi
if [ -d /etc/nginx/sites-enabled ]; then
  SITES="$(ls /etc/nginx/sites-enabled 2>/dev/null | grep -v '^skinsense$' | tr '\n' ' ')"
  [ -n "$SITES" ] && echo "  nginx sites: $SITES" && FOUND=1
fi
[ "$FOUND" -eq 0 ] && ok "No other web projects found"

head1 "Firewall"
if command -v ufw >/dev/null; then
  STATUS="$(sudo -n ufw status 2>/dev/null | head -1)"
  if [ -z "$STATUS" ]; then
    echo "  Run 'sudo ufw status' to see it (needs sudo)."
  else
    echo "  $STATUS"
    case "$STATUS" in
      *inactive*) note "ufw is off. Setup will NOT turn it on (that could block other projects); open the port in the LightNode panel if it has a firewall." ;;
    esac
  fi
else
  echo "  ufw not installed"
fi

head1 "Result"
if [ "$PROBLEMS" -eq 0 ]; then
  ok "SkinSense fits on this server. Next: bash scripts/setup-ubuntu.sh"
else
  bad "$PROBLEMS problem(s) above. Fix them before running setup-ubuntu.sh."
fi
