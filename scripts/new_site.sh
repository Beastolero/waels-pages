#!/bin/sh
# Scaffold a painted-cobalt landing page from the Metra reference implementation.
#   sh new_site.sh <target-dir>
# Copies index.html, styles.css, main.js and the Anatomy kit, and makes an empty assets/ folder.
# Every Metra word, link, logo and asset must then be replaced with the user's real material.
set -e
[ -n "$1" ] || { echo "usage: new_site.sh <target-dir>"; exit 1; }
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
T="$1"
[ -e "$T/index.html" ] && { echo "$T/index.html exists; not overwriting"; exit 1; }
mkdir -p "$T/assets" "$T/figure/kit" "$T/video"
cp "$SKILL/templates/landing/index.html" "$SKILL/templates/landing/styles.css" "$SKILL/templates/landing/main.js" "$T/"
cp "$SKILL/vendor/anatomy/"*.mjs "$SKILL/vendor/anatomy/LICENSE-anatomy" "$T/figure/kit/"
mv "$T/figure/kit/example-build.mjs" "$T/figure/build.example.mjs"
cp "$SKILL/scripts/record.mjs" "$SKILL/scripts/camera.py" "$T/video/"
echo "Scaffolded $T. Template leftovers to replace:"
grep -c -E 'Metra|stoa|takeoff|vercel\.app' "$T/index.html" "$T/main.js" || true
