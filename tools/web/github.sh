#!/bin/bash
# Puts the current state of `main` on GitHub as one new commit. The local history stays here: it holds a private e-mail address and old working notes.
#   bash tools/web/github.sh "what changed"
# The local branch `github` is what GitHub has. Its commits hold exactly the files of `main`, under the GitHub name and address. Never push `main` itself.
set -euo pipefail; cd "$(git rev-parse --show-toplevel)"
[ -n "${1:-}" ] || { echo 'usage: bash tools/web/github.sh "what changed"'; exit 1; }
if git grep -nIE "/home/[a-z]+/|claude-tmp|BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{20}" main -- ':!tools/web/github.sh'; then echo 'NOT sent: this does not belong on GitHub'; exit 1; fi
old=$(git rev-parse -q --verify refs/heads/github || true)
if [ -n "$old" ] && [ "$(git rev-parse "$old^{tree}")" = "$(git rev-parse 'main^{tree}')" ]; then echo 'no new files'; else
  export GIT_AUTHOR_NAME=NostalgiaRealm GIT_AUTHOR_EMAIL=66335078+NostalgiaRealm@users.noreply.github.com; export GIT_COMMITTER_NAME=$GIT_AUTHOR_NAME GIT_COMMITTER_EMAIL=$GIT_AUTHOR_EMAIL
  new=$(git commit-tree 'main^{tree}' ${old:+-p "$old"} -m "$1" -m 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>'); git update-ref refs/heads/github "$new" "$old"
fi
git push origin refs/heads/github:refs/heads/main
