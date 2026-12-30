#!/bin/bash
# Delivers your work: commits, merges the shared branch `stad`, checks that everything loads and moves `stad` forward. usage: bash tools/stad/lever.sh "what you did"
# (who wrote it: Opus 5.6, or MODEL="Sonnet 5.6" bash tools/stad/lever.sh "...")
cd "$(git rev-parse --show-toplevel)" || exit 1
[ -n "$1" ] || { echo 'usage: bash tools/stad/lever.sh "what you did"'; exit 1; }
b=$(git branch --show-current); case "$b" in stad-*) ;; *) echo "not a working branch: $b"; exit 1;; esac
if [ -n "$(git ls-files -u)" ]; then echo "there are unsolved conflicts:"; git diff --name-only --diff-filter=U; exit 2; fi
git add -A && { git diff --cached --quiet || git commit -q -m "$1" -m "Co-Authored-By: Claude ${MODEL:-Opus 5.6} <noreply@anthropic.com>" || exit 1; }
exec 9>"$(git rev-parse --path-format=absolute --git-common-dir)/stad.lock"; flock -w 120 9 || { echo "somebody else is delivering, try again"; exit 1; }
git merge -q --no-edit stad >/dev/null 2>&1 || { echo "MERGE CONFLICT, solve these, then run this again:"; git diff --name-only --diff-filter=U; exit 2; }
node tools/stad/controle.mjs || { echo "NOT delivered: fix the check first"; exit 3; }
git push -q . "HEAD:refs/heads/stad" && echo "delivered: $(git log --oneline -1)"
