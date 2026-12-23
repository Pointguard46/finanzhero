#!/bin/bash
# Startet Finanzhero so, dass dein Handy im selben WLAN die App öffnen kann.
# Nur zu Hause nutzen, nicht in öffentlichen Netzen. Beenden: dieses Fenster schließen.
cd "$(dirname "$0")" && exec python3 server.py --wlan --open
