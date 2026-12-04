#!/usr/bin/env bash
# Creates one GitHub issue per ticket in docs/tickets/.
# Requirements: GitHub CLI (`sudo pacman -S github-cli`) and `gh auth login`.
# Usage (inside the repo folder):  ./scripts/create-github-issues.sh
# Tickets marked "Done" are created and closed immediately, so the history stays visible.
set -euo pipefail

cd "$(dirname "$0")/.."

for phase in 1 2 3 4; do
  gh label create "phase-$phase" --force --color "0E8A16" >/dev/null 2>&1 || true
done

for f in docs/tickets/T-*.md; do
  title="$(head -n 1 "$f" | sed 's/^# //')"
  label="$(grep -m1 '^\*\*Labels:\*\*' "$f" | sed 's/\*\*Labels:\*\* //' | tr -d ' ')"
  url="$(gh issue create --title "$title" --body-file "$f" --label "$label")"
  echo "Created: $url"
  if grep -q '^\*\*Status:\*\* Done' "$f"; then
    gh issue close "$url" --comment "Implemented in the MVP." >/dev/null
    echo "  closed (done)"
  fi
done
