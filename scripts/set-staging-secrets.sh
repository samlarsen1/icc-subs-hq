#!/usr/bin/env bash
# Copies the test site's settings from your shell into the "staging" GitHub environments of
# icc-subs-api and icc-subs-app. Run it yourself, with the settings already in your shell.
# It never opens a .env file and prints names only.
#
# The two Stripe secrets are left out on purpose: the test site has its own Stripe sandbox and
# webhook, so the ones used on your machine are the wrong ones. Add those on GitHub.
set -euo pipefail

owner=samlarsen1
export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-${TF_VAR_cloudflare_account_id:-}}"
api=(CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID AUTH0_DOMAIN AUTH0_AUDIENCE BOOTSTRAP_ADMIN_EMAILS)
app=(CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID EXPO_PUBLIC_AUTH0_DOMAIN EXPO_PUBLIC_AUTH0_CLIENT_ID EXPO_PUBLIC_AUTH0_AUDIENCE)

missing=()
for name in "${api[@]}" "${app[@]}"; do
  [ -n "${!name:-}" ] || missing+=("$name")
done
if [ "${#missing[@]}" -gt 0 ]; then
  echo "error: not set in this shell: ${missing[*]}" >&2
  exit 1
fi

put() {
  local repo="$1" name
  shift
  for name in "$@"; do
    printf '%s' "${!name}" | gh secret set "$name" --repo "$owner/$repo" --env staging >/dev/null
    echo "$repo: set $name"
  done
}
put icc-subs-api "${api[@]}"
put icc-subs-app "${app[@]}"
