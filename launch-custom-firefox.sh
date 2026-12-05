#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROFILE_DIR="$ROOT_DIR/profile"
STARTPAGE_URL="file://$ROOT_DIR/extension/newtab.html"

mkdir -p "$PROFILE_DIR/chrome"

cp "$ROOT_DIR/chrome/userChrome.css" "$PROFILE_DIR/chrome/userChrome.css"
cp "$ROOT_DIR/chrome/userContent.css" "$PROFILE_DIR/chrome/userContent.css"
cp "$ROOT_DIR/user.js" "$PROFILE_DIR/user.js"

# Append homepage pointing directly to NocturneFX startpage
cat >> "$PROFILE_DIR/user.js" <<EOF

// NocturneFX custom startpage as homepage
user_pref("browser.startup.homepage", "$STARTPAGE_URL");
user_pref("browser.startup.page", 1);
EOF

echo "Launching NocturneFX custom Firefox profile..."
echo "Startpage: $STARTPAGE_URL"
echo "Tip: To also override every Ctrl+T New Tab, open about:debugging#/runtime/this-firefox"
echo "     and load: $ROOT_DIR/extension/manifest.json"

exec firefox --no-remote --profile "$PROFILE_DIR" "$STARTPAGE_URL"
