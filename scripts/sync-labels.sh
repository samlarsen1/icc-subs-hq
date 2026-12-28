#!/usr/bin/env bash
# Creates or updates the factory's labels in every icc-subs-* repo, from factory/labels.json.
# Uses your own GitHub sign-in. It never deletes a label. Run: scripts/sync-labels.sh
set -euo pipefail

labels="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/factory/labels.json"

for kind in hq contract api app infra; do
  jq -r '.[] | [.name, .color, .description] | @tsv' "$labels" |
    while IFS=$'\t' read -r name color description; do
      gh label create "$name" --repo "samlarsen1/icc-subs-$kind" \
        --color "$color" --description "$description" --force </dev/null
    done
  echo "labelled icc-subs-$kind"
done
