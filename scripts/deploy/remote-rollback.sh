#!/usr/bin/env bash
# Runs on the Lightsail instance, piped over ssh by scripts/deploy.ps1; nothing is left on the server.
#
#   bash -s
#
# Puts the rollback copy (backups/ring-cards-prev) back live, keeping the server .env (mode 600).
# The build that was live moves to ring-cards.failed, and the rollback copy stays where it is.
# Prints "name: value" lines for deploy.ps1. Exits 4 if the service does not answer after the restart.
set -euo pipefail

main() {
  local home=/home/admin live=/home/admin/ring-cards failed=/home/admin/ring-cards.failed prev=/home/admin/backups/ring-cards-prev

  cd "$home"
  test -f "$prev/server.js"
  test -f "$prev/.env"

  # The rollback copy carries the .env it ran with; a newer one from the failed build wins.
  rm -rf "$failed"
  if [ -e "$live" ]; then
    mv "$live" "$failed"
  fi
  cp -a "$prev" "$live"
  if [ -f "$failed/.env" ]; then
    cp -p "$failed/.env" "$live/.env"
  fi
  chmod 600 "$live/.env"
  sudo -n systemctl restart ring-cards </dev/null

  local probes=0 ready=no code
  for _ in $(seq 1 30); do
    sleep 1
    probes=$((probes + 1))
    code=$(curl -s -o /dev/null -m 5 -w '%{http_code}' http://127.0.0.1:3000/robots.txt </dev/null || true)
    if [ "$code" = "200" ]; then
      ready=yes
      break
    fi
  done

  echo "rolled back at: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "probes: $probes"
  echo "ready: $ready"
  echo "service: $(systemctl is-active ring-cards || true)"
  echo "caddy: $(systemctl is-active caddy-ring || true)"
  echo "live commit: $(cat "$live/DEPLOYED_COMMIT" 2>/dev/null || echo 'not recorded')"
  echo "live build: $(cat "$live/.next/BUILD_ID")"
  echo "env mode: $(stat -c '%a' "$live/.env")"

  if [ "$ready" != "yes" ]; then
    exit 4
  fi
}

main "$@"
