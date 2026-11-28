#!/usr/bin/env bash
# Erzeugt den Hash für die Richtlinie. Aufruf: ./passwort-hash.sh
read -rsp "Eltern-Passwort: " pw; echo
printf '%s' "shorts-sperre:$pw" | sha256sum | cut -d' ' -f1
