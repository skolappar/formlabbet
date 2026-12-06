#!/bin/sh
# card.sh <app> – writes <app>/card.png (2400×1800) from the running preview on port 8770.
set -e
cd "$(dirname "$0")/.."
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --user-data-dir="$(mktemp -d)" --window-size=1200,900 --force-device-scale-factor=2 --virtual-time-budget=6000 \
  --screenshot="$PWD/$1/card.png" "http://localhost:8770/_shared/card.html?app=$1" >/dev/null 2>&1
sips -g pixelWidth -g pixelHeight "$1/card.png" | tail -2 | tr '\n' ' '; echo "$1"
