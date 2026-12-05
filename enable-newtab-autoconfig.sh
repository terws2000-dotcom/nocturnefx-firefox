#!/usr/bin/env bash
set -euo pipefail

if [ "${EUID:-$(id -u)}" -ne 0 ]; then
  echo "Запустите с sudo: sudo $0"
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FF_DIR="/usr/lib/firefox"
STARTPAGE_URL="file://$ROOT_DIR/extension/newtab.html"

mkdir -p "$FF_DIR/defaults/pref"

cat > "$FF_DIR/defaults/pref/autoconfig.js" <<'EOF'
pref("general.config.filename", "firefox.cfg");
pref("general.config.obscure_value", 0);
pref("general.config.sandbox_enabled", false);
EOF

cat > "$FF_DIR/firefox.cfg" <<EOF
// NocturneFX AutoConfig — override every new tab (Ctrl+T)
var newTabURL = "$STARTPAGE_URL";
try {
  const { AboutNewTab } = ChromeUtils.importESModule("resource:///modules/AboutNewTab.sys.mjs");
  AboutNewTab.newTabURL = newTabURL;
} catch (e) {
  try {
    const { AboutNewTab } = ChromeUtils.import("resource:///modules/AboutNewTab.jsm");
    AboutNewTab.newTabURL = newTabURL;
  } catch (e2) {}
}
EOF

chmod 644 "$FF_DIR/defaults/pref/autoconfig.js" "$FF_DIR/firefox.cfg"
echo "Готово! AutoConfig установлен в $FF_DIR."
echo "Полностью закройте Firefox (Ctrl+Q) и откройте заново — каждая новая вкладка (Ctrl+T) будет открывать NocturneFX."
