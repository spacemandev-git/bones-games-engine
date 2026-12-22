#!/bin/sh
# tools/build-web.sh GAME [DIR]: builds games/GAME for the browser into DIR (build/web/GAME).
set -eu
cd "$(dirname "$0")/.."; g=$1; o=${2:-build/web/$g}; mkdir -p "$o" build/web
BONES_IMPORTS="$PWD/build/web/imports.txt"; export BONES_IMPORTS
grep -oE '"bones_(gpu|plat)_[a-z0-9_]+"' engine/rhi/host.blood | tr -d '"' | sort > "$BONES_IMPORTS.$$" && mv "$BONES_IMPORTS.$$" "$BONES_IMPORTS"
BLOOD_WASM_LD="$PWD/tools/wasm-ld.sh" tools/blood build "$g" --target wasm32-unknown-unknown --emit cdylib -o "$o/game.wasm"
cp engine/rhi/web/host.js engine/rhi/web/index.html "$o/"
[ -d "games/$g/assets" ] && cp -R "games/$g/assets/." "$o/" || true
echo "$o ($(wc -c < "$o/game.wasm" | tr -d ' ') bytes of wasm)"
