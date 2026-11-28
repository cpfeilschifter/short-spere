#!/usr/bin/env bash
# Shorts-Sperre – Installation für Firefox unter Linux
# Aufruf:  sudo ./install-linux.sh /pfad/zu/shorts-sperre.xpi
#    oder: sudo ./install-linux.sh https://addons.mozilla.org/…/shorts_sperre-1.1.0.xpi
# Optional: ROOT=/tmp/test sudo -E ./install-linux.sh …  (Testlauf in anderes Verzeichnis)
set -euo pipefail

ROOT="${ROOT:-}"
EXT_ID="shorts-sperre@pfeilschifter.local"
POLDIR="$ROOT/etc/firefox/policies"

[[ $EUID -eq 0 ]] || { echo "Bitte mit sudo ausführen."; exit 1; }
XPI="${1:-}"
if [[ "$XPI" == https://* ]]; then
  XPI_URL="$XPI"                      # Download-Link der signierten xpi von addons.mozilla.org
elif [[ -f "$XPI" ]]; then
  XPI_URL="file://$POLDIR/shorts-sperre.xpi"
else
  echo "Aufruf: sudo $0 /pfad/zu/shorts-sperre.xpi   (oder https://…-Link zur xpi)"; exit 1
fi

echo "== Shorts-Sperre für Firefox einrichten =="
while :; do
  read -rsp "Eltern-Passwort: " PW1; echo
  read -rsp "Passwort wiederholen: " PW2; echo
  [[ -n "$PW1" && "$PW1" == "$PW2" ]] && break
  echo "Passwörter stimmen nicht überein oder sind leer – nochmal."
done
HASH=$(printf '%s' "shorts-sperre:$PW1" | sha256sum | cut -d' ' -f1)
unset PW1 PW2

ask() { local v; read -rp "$1 [$2]: " v; echo "${v:-$2}"; }
DAILY=$(ask "YouTube-Minuten pro Tag (Mo–Fr), leer = unbegrenzt mit 'x'" 60)
WEEKEND=$(ask "YouTube-Minuten Sa/So" 120)
HOURS=$(ask "Erlaubte Uhrzeit (z. B. 07:00-20:00), 'x' = immer" "07:00-20:00")
MAXUNLOCK=$(ask "Längste Freigabe mit Passwort (Minuten)" 60)
echo "Home Assistant (optional): komplette Adresse, z. B. http://homeassistant.local:8123/api/shorts_sperre/<token>"
HAURL=$(ask "Home-Assistant-Adresse, 'x' = ohne" "x")

mkdir -p "$POLDIR"
[[ -f "$XPI" ]] && install -m 0644 "$XPI" "$POLDIR/shorts-sperre.xpi"

# Bestehende policies.json sichern
[[ -f "$POLDIR/policies.json" ]] && cp "$POLDIR/policies.json" "$POLDIR/policies.json.bak.$(date +%s)"

HAURL="$HAURL" DAILY="$DAILY" WEEKEND="$WEEKEND" HOURS="$HOURS" MAXUNLOCK="$MAXUNLOCK" HASH="$HASH" \
EXT_ID="$EXT_ID" XPI_URL="$XPI_URL" OUT="$POLDIR/policies.json" \
python3 - <<'PY'
import json, os
e = os.environ
cfg = {"passwordSha256": e["HASH"], "maxUnlockMinutes": int(e["MAXUNLOCK"])}
if e["DAILY"].strip().lower() != "x":   cfg["dailyYoutubeMinutes"] = int(e["DAILY"])
if e["WEEKEND"].strip().lower() != "x" and "dailyYoutubeMinutes" in cfg:
    cfg["weekendYoutubeMinutes"] = int(e["WEEKEND"])
if e["HOURS"].strip().lower() != "x":   cfg["allowedHours"] = e["HOURS"].strip()
if e["HAURL"].strip().lower() not in ("x", ""): cfg["haUrl"] = e["HAURL"].strip()

out = e["OUT"]
try:
    data = json.load(open(out))
except Exception:
    data = {}
pol = data.setdefault("policies", {})
pol.setdefault("ExtensionSettings", {})[e["EXT_ID"]] = {
    "installation_mode": "force_installed", "install_url": e["XPI_URL"]}
pol["ExtensionSettings"]["*"] = {"installation_mode": "blocked",
    "blocked_install_message": "Erweiterungen sind auf diesem PC gesperrt."}
pol["ExtensionSettings"]["uBlock0@raymondhill.net"] = {"installation_mode": "force_installed",
    "install_url": "https://addons.mozilla.org/firefox/downloads/latest/ublock-origin/latest.xpi",
    "private_browsing": True}
pol["DisableDeveloperTools"] = True
pol["DisablePrivateBrowsing"] = True
pol["BlockAboutConfig"] = True
pol.setdefault("3rdparty", {}).setdefault("Extensions", {})[e["EXT_ID"]] = cfg
json.dump(data, open(out, "w"), indent=2)
os.chmod(out, 0o644)
print("Einstellungen:", {k: v for k, v in cfg.items() if k != "passwordSha256"})
PY

# YouTube in Chrome/Chromium komplett sperren (falls installiert), damit nur Firefox bleibt
for d in "$ROOT/etc/opt/chrome/policies/managed" "$ROOT/etc/chromium/policies/managed"; do
  mkdir -p "$d"
  cat > "$d/youtube-sperren.json" <<'JSON'
{ "URLBlocklist": ["youtube.com", "youtube-nocookie.com", "youtu.be"] }
JSON
  chmod 0644 "$d/youtube-sperren.json"
done

echo
echo "Fertig. Firefox komplett schließen und neu starten, dann about:policies prüfen."
echo "Richtlinie: $POLDIR/policies.json"
