#!/usr/bin/env bash
# Fork-only: bring BerriAI/litellm into this fork. main stays an exact copy of upstream,
# vi is main plus the Vietnamese translation. Needs a remote named "upstream".
# If the merge stops on a conflict: fix the files, git add them, git commit, then run this again.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "Uncommitted changes. Commit or stash them first." >&2
  exit 1
fi

git fetch --no-tags upstream main
git push origin refs/remotes/upstream/main:refs/heads/main
git switch vi
git merge --no-edit upstream/main

node scripts/i18n-vi.mjs
echo "Next: node scripts/i18n-vi.mjs --json > /tmp/vi.json, translate the values, then"
echo "node scripts/i18n-vi.mjs --apply /tmp/vi.json, npx vitest run src/i18n/locales/vi.test.ts, commit, git push origin vi"
