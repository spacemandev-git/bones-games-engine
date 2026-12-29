#!/bin/sh
# tools/shot.sh GAME OUT.png [frames] [WxH]: builds a game natively and captures one frame without a window.
set -eu
case ${1:-} in "" | *[!a-z0-9_]*) echo "a game name has small letters, digits and _" >&2; exit 2 ;; esac
cd "$(dirname "$0")/.."; mkdir -p build
tools/blood build "$1.main" -o "build/$1" >&2
[ -d "games/$1/assets" ] && : "${BONES_ASSETS:=games/$1/assets}" && export BONES_ASSETS
run="build/$1"
if [ "$(uname)" = Darwin ]; then
  # macOS keeps compiled shaders between runs only for programs with a bundle identity.
  app="build/dev/$1.app/Contents"; mkdir -p "$app/MacOS"; ln -f "build/$1" "$app/MacOS/$1"; run="$app/MacOS/$1"
  printf '<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>CFBundleIdentifier</key><string>bones.dev.%s</string><key>CFBundleExecutable</key><string>%s</string><key>CFBundlePackageType</key><string>APPL</string></dict></plist>\n' "$(echo "$1" | tr _ -)" "$1" > "$app/Info.plist"
fi
rm -f "$2"; node tools/quiet.mjs  # waits while somebody measures
BONES_HEADLESS=1 BONES_FRAMES="${3:-60}" BONES_SIZE="${4:-1280x720}" BONES_SHOT="$2" "./$run"
[ -s "$2" ] || { echo "$1 drew no picture $2" >&2; exit 1; }
