#!/bin/bash
# Run once with sudo on the web server, from the folder that publiceer.sh sent (this kit, with the game in oetelcity/).
# 1. the folder of the game, owned by the user who runs this, so that later versions need no sudo; 2. the nginx route: checked before it is used, on an error the old one comes back;
# 3. asks for files on the public address and compares them. Can be run again. Nothing else on the server is touched.
set -euo pipefail; [ "$(id -u)" = 0 ] || { echo 'run with sudo'; exit 1; }
D=$(cd "$(dirname "$0")" && pwd -P); R=/var/www/www.nostalgiarealm.com; W=$R/oetelcity; U=${SUDO_USER:?run with sudo}; H=www.nostalgiarealm.com; A=https://$H/oetelcity/
S=/etc/nginx/snippets/oetelcity.conf; V=/etc/nginx/sites-available/nostalgiarealm.com; L='    include /etc/nginx/snippets/oetelcity.conf;'; N='    include /etc/nginx/snippets/security-txt.conf;'
(cd "$D" && sha256sum --quiet --strict -c SHA256SUMS)
[ ! -L "$R" ] && [ ! -L "$W" ] || { echo "$W is a link"; exit 1; }; install -d -m 755 "$R"
if [ ! -e "$W" ]; then [ -s "$D/oetelcity/index.html" ] && [ -s "$D/oetelcity/stad.json" ] || { echo 'the game is missing next to this script'; exit 1; }; mv "$D/oetelcity" "$W"; fi
chown -R "$U":www-data "$W"; find "$W" -type d -exec chmod 755 {} +; find "$W" -type f -exec chmod 644 {} +
B=$(mktemp -d /var/backups/oetelcity.XXXXXX); cp -p "$V" "$B/vhost"; if [ -f "$S" ]; then cp -p "$S" "$B/snippet"; fi
back() { cp -p "$B/vhost" "$V"; if [ -f "$B/snippet" ]; then cp -p "$B/snippet" "$S"; else rm -f "$S"; fi; echo "$1; the old configuration is back"; exit 1; }
install -m 644 "$D/oetelcity.conf" "$S"
if ! grep -qxF "$L" "$V"; then [ "$(grep -cxF "$N" "$V")" = 1 ] || back 'the place for the route was not found'; sed -i "s|^$N\$|&\n\n$L|" "$V"; fi
nginx -t || back 'nginx refused the route'; systemctl reload nginx; sleep 2; echo "route ready, the old configuration is in $B"
ask() { curl -fsS --resolve "$H:443:127.0.0.1" "$@"; }
n=0; while IFS= read -r f; do u=${f#index.html}; ask "$A$u" | cmp - "$W/$f" || { echo "$A$u does not answer as it should"; exit 1; }; n=$((n + 1)); done < <(cd "$W" && { find . -type f ! -name '*.gz' ! -path './stad/*/t/*' ! -path './stad/*/kaart/*' -printf '%P\n'; find stad -type f -path '*/t/*' | sort | awk 'NR % 150 == 1'; })
[ "$(curl -sS -o /dev/null -w '%{http_code}' --resolve "$H:443:127.0.0.1" "https://$H/")" = 200 ] || { echo "the website itself does not answer with 200, look at that first"; exit 1; }
echo "$n files compared, the website itself answers too. Ready: $A"
