#!/usr/bin/env bash
# Runs the whole of Subs on this machine in one terminal: the API, the app, and Stripe's test
# messages. Ctrl+C stops everything. Uses whichever branches icc-subs-api and icc-subs-app are on.
#
# Stripe's messages need the Stripe CLI, signed in (`stripe login`) to the sandbox whose key the
# API uses. Its signing secret is passed to the API, so it does not need copying anywhere.
set -euo pipefail

repos="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
webhook=localhost:8787/api/stripe/webhook
events=checkout.session.completed,checkout.session.expired
events+=,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed

for port in 8787 8081; do
  if (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then
    echo "error: something is already running on port $port. Stop it first." >&2
    exit 1
  fi
done

# Starts a command in the background with its name in front of every line. Each gets a session of
# its own, so stopping it cannot reach this terminal or anything else running in it.
parts=()
run() {
  local name="$1"
  shift
  setsid "$@" < /dev/null > >(while IFS= read -r line; do printf '%-7s| %s\n' "$name" "$line"; done) 2>&1 &
  parts+=("$!")
}

stop() {
  trap - EXIT INT TERM HUP
  echo "Stopping" || true
  local part
  for part in "${parts[@]}"; do
    kill -TERM -- "-$part" 2>/dev/null || true
  done
  wait || true
}

secret=""
if ! command -v stripe >/dev/null; then
  echo "note: the Stripe CLI is not installed, so payments will not be confirmed." >&2
elif ! secret="$(stripe listen --print-secret 2>/dev/null)" || [[ "$secret" != whsec_* ]]; then
  secret=""
  echo "note: run 'stripe login' first, or payments will not be confirmed." >&2
fi

(cd "$repos/icc-subs-api" && npm run db:migrate)

trap stop EXIT
trap 'exit 130' INT TERM HUP
cd "$repos/icc-subs-api"
if [ -n "$secret" ]; then
  run api npm run dev -- --var "STRIPE_WEBHOOK_SECRET:$secret"
  run stripe stripe listen --events "$events" --forward-to "$webhook"
else
  run api npm run dev
fi
cd "$repos/icc-subs-app"
# Without this, a browser opened from here would close with it.
BROWSER=none run app npm run web

echo "Subs will be at http://localhost:8081. Press Ctrl+C to stop."
# If any part stops, stop the rest, so nothing is left half running.
wait -n || true
