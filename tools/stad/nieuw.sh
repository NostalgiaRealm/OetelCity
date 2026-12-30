#!/bin/bash
# nieuw.sh name... : a working copy per builder in $OETEL_WERK/w/<name> (default: the temporary folder) on branch stad-<name>, from the shared branch `stad`
M=$(git worktree list --porcelain | sed -n "1s/^worktree //p"); S=${OETEL_WERK:-${TMPDIR:-/tmp}/oetelcity}
for n in "$@"; do d=$S/w/$n; [ -e "$d" ] && { echo "$n exists"; continue; }
  git -C "$M" worktree add -q -b "stad-$n" "$d" stad || exit 1
  mkdir -p "$d/data" && ln -s "$M/data/raw" "$d/data/raw" && ln -s "$M/node_modules" "$d/node_modules" && echo "$d ready"; done
