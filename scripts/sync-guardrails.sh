#!/usr/bin/env bash
# Copies the shared guardrails from icc-subs-hq into each sibling icc-subs-* repo and installs
# the git hooks there. Run from anywhere: scripts/sync-guardrails.sh
set -euo pipefail

hq="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
parent="$(dirname "$hq")"

for kind in hq contract api app infra; do
  repo="$parent/icc-subs-$kind"
  if [ ! -d "$repo/.git" ]; then
    echo "skip   icc-subs-$kind (not cloned next to icc-subs-hq)"
    continue
  fi
  cp "$hq/guardrails/pre-commit/$kind.yaml" "$repo/.pre-commit-config.yaml"
  cp "$hq/guardrails/common/.editorconfig" "$hq/guardrails/common/.markdownlint.yaml" \
    "$hq/guardrails/common/SECURITY.md" "$repo/"
  mkdir -p "$repo/.github/workflows"
  cp "$hq/guardrails/common/.github/workflows/"*.yml "$repo/.github/workflows/"
  cp "$hq/guardrails/dependabot/$kind.yml" "$repo/.github/dependabot.yml"
  (cd "$repo" && pre-commit install >/dev/null)
  echo "synced icc-subs-$kind"
done
