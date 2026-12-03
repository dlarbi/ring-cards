#!/usr/bin/env bash
# Runs on the Lightsail instance, piped over ssh by scripts/deploy.ps1; nothing is left on the server.
#
#   bash -s -- <uploaded release .tgz> <its sha256> <commit it was built from>
#
# Puts the uploaded build live: the server .env is carried over untouched (mode 600), the build that
# was live becomes the rollback copy at backups/ring-cards-prev, and the service is restarted.
# Prints "name: value" lines for deploy.ps1. Exits 4 if the service does not answer after the restart.
set -euo pipefail

main() {
  local tgz="$1" sum="$2" commit="$3"
  local home=/home/admin live=/home/admin/ring-cards new=/home/admin/ring-cards.new prev=/home/admin/backups/ring-cards-prev

  cd "$home"
  echo "$sum  $tgz" | sha256sum --check --status
  test -f "$live/.env"

  rm -rf "$new"
  mkdir "$new"
  tar -xzf "$tgz" -C "$new"
  test -f "$new/server.js"
  test -d "$new/.next/static"
  test -d "$new/public/posters"
  test "$(cat "$new/DEPLOYED_COMMIT")" = "$commit"

  cp -p "$live/.env" "backups/ring-cards.env.$(date -u +%Y%m%dT%H%M%SZ)"
  cp -p "$live/.env" "$new/.env"
  chmod 600 "$new/.env"

  echo "memory before: $(free -m | awk 'NR==2 {print "used " $3 " MB, available " $7 " MB"}')"

  # From here on production changes; deploy.ps1 rolls back if anything below fails.
  echo "swap: started"
  rm -rf "$prev"
  mv "$live" "$prev"
  mv "$new" "$live"
  sudo -n systemctl restart ring-cards </dev/null
  rm -f "$tgz"

  # Readiness probes go straight to the Node server; deploy.ps1 counts them in the post pass.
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

  echo "swapped at: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "probes: $probes"
  echo "ready: $ready"
  echo "service: $(systemctl is-active ring-cards || true)"
  echo "caddy: $(systemctl is-active caddy-ring || true)"
  echo "live commit: $(cat "$live/DEPLOYED_COMMIT")"
  echo "live build: $(cat "$live/.next/BUILD_ID")"
  echo "rollback commit: $(cat "$prev/DEPLOYED_COMMIT" 2>/dev/null || echo 'not recorded')"
  echo "rollback build: $(cat "$prev/.next/BUILD_ID")"
  echo "env mode: $(stat -c '%a' "$live/.env")"
  echo "memory after: $(free -m | awk 'NR==2 {print "used " $3 " MB, available " $7 " MB"}')"

  if [ "$ready" != "yes" ]; then
    exit 4
  fi
}

main "$@"
