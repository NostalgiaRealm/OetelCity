#!/bin/bash
# Puts the current game online: makes the web folder and sends it. See docs/online.md.
#   bash tools/web/publiceer.sh [ssh name of the server, default: server]
# The first time everything goes to ~/oetelcity-web on the server and one step with sudo is needed there; after that a new version goes straight to its place.
# Order: first the files with a name of their own (city version, assets), last the two files that point at them. So a visitor never gets half a version. The version before stays for pages that are still open.
set -euo pipefail; cd "$(dirname "$0")/../.."; H=${1:-server}; W=/var/www/www.nostalgiarealm.com/oetelcity; U=uitgave/oetelcity
node tools/web/maak.mjs; V=$(node -p "JSON.parse(require('fs').readFileSync('public/stad.json')).version")
send() { rsync -rt --chmod=D755,F644 --info=stats1 "$@" | grep -E 'transferred|error' || true; }
if ssh -o BatchMode=yes "$H" "test -w $W/index.html"; then
  send "$U/stad" "$U/assets" "$H:$W/"; send "$U/ov" "$U"/bronnen.txt* "$H:$W/"; send --delay-updates "$U"/stad.json* "$U"/index.html* "$H:$W/"
  ssh -o BatchMode=yes "$H" "cd $W/stad && ls -1t | grep -vx '$V' | tail -n +2 | grep -xE '[0-9a-f]{12}' | xargs -r rm -r --" # keeps this version and the one before
  node tools/web/controle.mjs
else
  T=$(mktemp -d); trap 'rm -r "$T"' EXIT; cp tools/web/oetelcity.conf tools/web/install-on-server.sh "$T/"; (cd "$T" && sha256sum oetelcity.conf install-on-server.sh > SHA256SUMS)
  send --delete "$U" "$H:oetelcity-web/"; send "$T/" "$H:oetelcity-web/"; echo "Sent. One step left, on this computer:"; echo "ssh -t $H 'sudo bash ~/oetelcity-web/install-on-server.sh'"
fi
