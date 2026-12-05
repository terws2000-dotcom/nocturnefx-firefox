#!/usr/bin/env python3
"""Bundle extension/newtab.html + styles.css + app.js into a single self-contained HTML file."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
EXT = ROOT / "extension"

html = (EXT / "newtab.html").read_text(encoding="utf-8")
css = (EXT / "styles.css").read_text(encoding="utf-8")
js = (EXT / "app.js").read_text(encoding="utf-8")

bundled = html.replace(
    '<link rel="stylesheet" href="styles.css">',
    f"<style>\n{css}\n  </style>",
).replace(
    '<script src="app.js"></script>',
    f"<script>\n{js}\n  </script>",
)

out = ROOT / "nocturnefx-single.html"
out.write_text(bundled, encoding="utf-8")
print(f"Built {out} ({len(bundled)} bytes)")
