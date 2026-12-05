#!/usr/bin/env bash
set -euo pipefail

if [ "${EUID:-$(id -u)}" -ne 0 ]; then
  echo "Запустите с sudo: sudo $0"
  exit 1
fi

rm -f /usr/lib/firefox/defaults/pref/autoconfig.js /usr/lib/firefox/firefox.cfg
echo "AutoConfig удалён. Перезапустите Firefox (Ctrl+Q), чтобы вернуть стандартную новую вкладку."
