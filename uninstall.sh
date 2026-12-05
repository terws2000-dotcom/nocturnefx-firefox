#!/usr/bin/env bash
set -euo pipefail

PROFILE="${1:-}"
if [ -z "$PROFILE" ]; then
  PROFILE="$(find "${HOME}/.config/mozilla/firefox" "${HOME}/.mozilla/firefox" -maxdepth 1 -type d -name '*.default-release' 2>/dev/null | head -n 1 || true)"
fi

if [ -z "$PROFILE" ] || [ ! -d "$PROFILE" ]; then
  echo "Usage: $0 /path/to/firefox/profile"
  exit 1
fi

rm -rf "$PROFILE/chrome" "$PROFILE/user.js"
echo "NocturneFX removed from $PROFILE. Restart Firefox to restore defaults."
