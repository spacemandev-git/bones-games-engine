#!/bin/sh
# tools/shot.sh GAME OUT.png [frames] [WxH]: builds a game natively and captures one frame without a window.
set -eu
cd "$(dirname "$0")/.."; mkdir -p build
tools/blood build "$1.main" -o "build/$1" >&2
[ -d "games/$1/assets" ] && : "${BONES_ASSETS:=games/$1/assets}" && export BONES_ASSETS
BONES_HEADLESS=1 BONES_FRAMES="${3:-60}" BONES_SIZE="${4:-1280x720}" BONES_SHOT="$2" "./build/$1"
