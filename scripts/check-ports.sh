#!/usr/bin/env bash
# Show which ports are free on this (Linux) server, so you can pick ports
# for SkinSense. Usage:
#   bash scripts/check-ports.sh              # checks the usual candidates
#   bash scripts/check-ports.sh 5000 8000    # checks the ports you list
#
# SkinSense needs: one public port (Express: website + API, default 5000)
# and one private port (AI service, default 8000). With nginx in front,
# nginx uses 80/443 and Express can stay private as well.

case "$(uname -s)" in
  MINGW* | MSYS* | CYGWIN*)
    echo "On Windows, run: powershell -ExecutionPolicy Bypass -File scripts/check-ports.ps1" >&2
    exit 1
    ;;
esac

PORTS=("$@")
if [ ${#PORTS[@]} -eq 0 ]; then
  PORTS=(80 443 3000 5000 5001 8000 8001 8080 8081 9000)
fi

listening() {
  if command -v ss >/dev/null 2>&1; then
    ss -ltnpH "sport = :$1" 2>/dev/null
  elif command -v lsof >/dev/null 2>&1; then
    lsof -nP -iTCP:"$1" -sTCP:LISTEN 2>/dev/null | tail -n +2
  elif command -v netstat >/dev/null 2>&1; then
    netstat -ltnp 2>/dev/null | awk -v p=":$1" '$4 ~ p"$"'
  else
    echo "Install ss (iproute2), netstat or lsof to check ports." >&2
    exit 1
  fi
}

printf "%-7s %-8s %s\n" "PORT" "STATUS" "USED BY"
for port in "${PORTS[@]}"; do
  info=$(listening "$port")
  if [ -n "$info" ]; then
    who=$(echo "$info" | grep -o 'users:(("[^"]*"' | head -1 | cut -d'"' -f2)
    [ -z "$who" ] && who=$(echo "$info" | awk '{print $NF}' | head -1)
    printf "%-7s %-8s %s\n" "$port" "IN USE" "${who:-unknown (run with sudo to see)}"
  else
    printf "%-7s %-8s\n" "$port" "free"
  fi
done

# Firewall hint: a free port must also be open to the outside to be reachable
if command -v ufw >/dev/null 2>&1; then
  echo
  echo "Firewall (ufw):"
  sudo -n ufw status 2>/dev/null || echo "  run 'sudo ufw status' to see which ports are open"
fi
