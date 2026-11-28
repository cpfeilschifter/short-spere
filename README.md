# Shorts-Sperre (v1.2)

Browser-Erweiterung (Chrome, Edge, Firefox – unter Windows, Linux und macOS). Sie blockiert YouTube Shorts und lässt sich nur mit dem Eltern-Passwort zeitweise entsperren. Per Richtlinie fest installiert, kann das Kinderkonto sie weder entfernen noch deaktivieren.

## Was blockiert wird
- Direkter Aufruf von `youtube.com/shorts/…` → Sperrseite
- Navigation innerhalb von YouTube zu Shorts → Sperrseite
- Shorts-API (`/youtubei/v1/reel/…`) → der Shorts-Player lädt nicht
- Shorts-Regale, Shorts-Kacheln, Shorts-Tab und Seitenleisten-Eintrag werden ausgeblendet
- **YouTube-Zeitlimit:** Tagesbudget (optional anders am Wochenende) und erlaubtes Zeitfenster. Gezählt wird, solange ein YouTube-Tab sichtbar ist oder ein Video läuft. Mehrere Tabs zählen nicht doppelt. Die Restminuten stehen am Erweiterungssymbol. Ist das Budget aufgebraucht, erscheint statt YouTube eine Sperrseite, auch bei eingebetteten Videos auf anderen Seiten.
- Freigeben: Klick auf das Erweiterungssymbol → Passwort → 15–240 Min. (Obergrenze per Richtlinie). Shorts und Zeitlimit sind dann aufgehoben, die freigegebene Zeit zählt nicht zum Budget. Danach wird automatisch wieder gesperrt. Nach 5 Fehlversuchen ist das Freigeben 10 Min. gesperrt.

## Einstellungen (in der Richtlinie)
| Schlüssel | Beispiel | Bedeutung |
|---|---|---|
| `passwordSha256` | – | Hash des Eltern-Passworts |
| `maxUnlockMinutes` | 60 | Längste Freigabe am Stück |
| `dailyYoutubeMinutes` | 60 | Tagesbudget; weglassen = unbegrenzt |
| `weekendYoutubeMinutes` | 120 | Budget Sa/So; weglassen = wie Werktag |
| `allowedHours` | `07:00-20:00` | Erlaubtes Fenster; weglassen = immer. Über Mitternacht geht auch (`20:00-02:00`) |

## Einrichtung

**Voraussetzung:** Das Kind nutzt ein **Standardkonto ohne Admin-Rechte**. Sonst kann es die Richtlinien löschen.

1. **Passwort-Hash erzeugen:** `tools/passwort-hash.sh` (Linux/macOS) oder `tools/passwort-hash.ps1` (Windows).
   Das Passwort selbst steht nirgends, nur der Hash, und auch der ist für das Kind nicht lesbar.
2. **Erweiterung signieren/veröffentlichen** (`shorts-sperre.zip` hochladen):
   - **Chrome:** Chrome Web Store, Sichtbarkeit „Nicht gelistet“ (einmalig 5 $ Entwicklergebühr) → Erweiterungs-ID notieren.
   - **Edge:** Microsoft Partner Center / Edge-Add-ons (kostenlos), ebenfalls „ausgeblendet“ möglich → ID notieren.
   - **Firefox:** addons.mozilla.org → „Selbst verteilen“ (kostenlos, wird nur signiert) → `.xpi` herunterladen.
   Grund: Chrome und Edge installieren auf privaten Windows-/Mac-Rechnern nur Store-Erweiterungen zwangsweise.
3. **Richtlinie eintragen** (`EXTENSION_ID_…` und `HASH_HIER_EINTRAGEN` ersetzen):
   | System | Datei | Ziel |
   |---|---|---|
   | Windows | `policies/windows/chrome-edge.reg` | als Admin doppelklicken |
   | Windows | `policies/windows/firefox-policies.json` | `C:\Program Files\Mozilla Firefox\distribution\policies.json`, xpi nach `C:\ProgramData\ShortsSperre\` |
   | Linux | `policies/linux/chrome-shorts-sperre.json` | `/etc/opt/chrome/policies/managed/` (Chromium: `/etc/chromium/policies/managed/`) |
   | Linux | `policies/linux/firefox-policies.json` | `/etc/firefox/policies/policies.json`, xpi nach `/opt/shorts-sperre/` |
4. **Browser neu starten und prüfen:** `chrome://policy` / `edge://policy` / `about:policies`. In der Erweiterungsliste sollte „Von deiner Organisation verwaltet“ stehen.

Die Richtlinien installieren außerdem den Werbeblocker uBlock Origin fest, sperren die Installation anderer Erweiterungen und schalten Entwicklertools, Inkognito/InPrivate, Gastmodus und neue Profile ab, damit sich die Sperre nicht umgehen lässt.

## Bekannte Lücken
- **Andere Browser:** Chrome lässt sich ohne Admin-Rechte pro Benutzer installieren. Unter Windows andere Browser über Microsoft Family Safety oder AppLocker sperren, unter Linux z. B. per `noexec` auf `/home`.
- **Handy/Tablet/TV:** Dort gilt die Sperre nicht. Für die YouTube-App: Shorts-Timer auf 0 im betreuten Konto.
- **Trick mit `/watch?v=ID`:** Ein einzelner Short lässt sich als normales Video öffnen, aber ohne den endlosen Shorts-Feed.
- **Uhrzeit verstellen:** Das Limit hängt an der Systemuhr. Standardkonten dürfen die Uhr unter Windows normalerweise nicht ändern, unter Linux ebenfalls nicht ohne sudo.
- **YouTube ändert das HTML gelegentlich:** Dann ggf. Selektoren in `extension/content.css` anpassen. Die API-Sperre und die URL-Sperre sind davon unabhängig.

## Home Assistant (optional)

Steuerung über Home Assistant: Tageslimits, Extrazeit, Uhrzeiten, „YouTube sofort sperren“, „Shorts erlauben“, „Alles freigeben“. Dazu gibt es die Sensoren „Heute genutzt“, „Heute übrig“, „Status“ und „Zuletzt gemeldet“. Die Erweiterung gleicht sich jede Minute ab. Ist Home Assistant nicht erreichbar, gelten die zuletzt geholten Werte weiter (maximal 12 h, danach die Werte aus der Richtlinie).

1. Über HACS: HACS → ⋮ → Benutzerdefinierte Repositories → `https://github.com/cpfeilschifter/short-spere`, Typ „Integration“ → „Shorts-Sperre“ herunterladen → Home Assistant neu starten. (Alternativ den Ordner `custom_components/shorts_sperre` nach `/config/custom_components/` kopieren.)
2. Einstellungen → Geräte & Dienste → Integration hinzufügen → **Shorts-Sperre** → Namen vergeben (z. B. „Kinder-PC“).
3. Beim neuen Gerät unter „Diagnose“ den Sensor **API-Pfad** öffnen (`/api/shorts_sperre/…`).
4. Auf dem Kinder-PC `sudo ./tools/install-linux.sh …` erneut ausführen und als Home-Assistant-Adresse eingeben: `http://<IP-von-HA>:8123` + API-Pfad.
5. Prüfen: Das Popup der Erweiterung zeigt „Home Assistant verbunden“, und in HA wird „Zuletzt gemeldet“ jede Minute aktualisiert.

Läuft Home Assistant mit HTTPS und eigenem Zertifikat, besser die lokale `http://IP:8123`-Adresse nehmen.

Beispiel-Automation: „Alles freigeben“ nach 30 Minuten automatisch wieder ausschalten:
```yaml
automation:
  - alias: Freigabe nach 30 Min beenden
    trigger:
      - platform: state
        entity_id: switch.kinder_pc_alles_freigeben
        to: "on"
        for: "00:30:00"
    action:
      - service: switch.turn_off
        target:
          entity_id: switch.kinder_pc_alles_freigeben
```

## Sicherheitshinweis
Die Richtliniendatei muss für Firefox lesbar sein, also auch für das Kinderkonto. Darin stehen der Passwort-Hash und die Home-Assistant-Adresse.
- **Passwort:** Wähle ein langes Passwort (z. B. 4 zufällige Wörter), damit sich der Hash nicht durchprobieren lässt.
- **HA-Adresse:** Sie erlaubt nur, die Einstellungen zu lesen und Nutzungszeiten zu melden, nicht sie zu ändern. Ändern geht nur in Home Assistant selbst.
