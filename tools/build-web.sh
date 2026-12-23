#!/bin/sh
# tools/build-web.sh GAME [DIR]: builds games/GAME for the browser into DIR (build/web/GAME).
# game.wasm runs everywhere. game.threads.wasm is the same game for several threads, for pages that may share memory
# (docs/WEB_THREADS.md); a game without parallel work has none. BONES_THREADS=0 leaves it out, which halves the time to build.
set -eu
g=${1:-}; case $g in "" | *[!a-z0-9_]*) echo "a game name has small letters, digits and _" >&2; exit 2 ;; esac
cd "$(dirname "$0")/.."; o=${2:-build/web/$g}; mkdir -p "$o" build/web; t=$o/game.threads.wasm; rm -f "$t"
BONES_IMPORTS="$PWD/build/web/imports.txt"; export BONES_IMPORTS
grep -oE '"bones_(gpu|plat)_[a-z0-9_]+"' engine/rhi/host.blood | tr -d '"' | sort > "$BONES_IMPORTS.$$" && mv "$BONES_IMPORTS.$$" "$BONES_IMPORTS"
build() { BLOOD_WASM_LD="$PWD/tools/$1" tools/blood build "$g" --target wasm32-unknown-unknown --emit cdylib -o "$2"; }
build wasm-ld.sh "$o/game.wasm"
if [ "${BONES_THREADS:-1}" != 0 ]; then
  why=$(build wasm-ld-threads.sh "$t.names" 2>&1 && node tools/wasm/threads.mjs after "$t.names" "$t" 2>&1) || case $why in
    *"no parallel work"*) ;;
    *) echo "$g runs on one thread in browsers: $(echo "$why" | grep -o -m1 'threads: .*' || echo "$why" | grep -m1 error || echo "$why" | tail -1)" >&2 ;; esac
  rm -f "$t.names"
fi
# For browsers without WebGPU, fetched by them alone: WebGL2 behind the same commands, and what turns the shaders into its language.
w=build/web/wgsl.wasm; if [ ! -f "$w" ] || [ -n "$(find engine/wgsl games/wgsl_lab -newer "$w" -name '*.blood')" ]; then tools/blood build wgsl_lab --target wasm32-unknown-unknown --emit cdylib -o "$w.$$" >&2 && mv "$w.$$" "$w"; fi
cp "$w" engine/rhi/web/webgl.js "$o/"
cp engine/rhi/web/host.js engine/rhi/web/isolate.js engine/rhi/web/index.html "$o/"
[ -f "$t" ] || { sed 's/^const THREADS = true/const THREADS = false/' engine/rhi/web/host.js > "$o/host.js"; rm "$o/isolate.js"; }
[ -d "games/$g/assets" ] && cp -R "games/$g/assets/." "$o/" || true
echo "$o ($(wc -c < "$o/game.wasm" | tr -d ' ') bytes of wasm$([ ! -f "$t" ] || echo ", and with threads"))"
