#!/bin/sh
# tools/build-web.sh GAME [DIR]: builds games/GAME for the browser into DIR (build/web/GAME).
# game.wasm runs everywhere. game.threads.wasm is the same game for several threads, for pages that may share memory
# (docs/WEB_THREADS.md); a game without parallel work has none. BONES_THREADS=0 leaves it out, which halves the time to build.
# BONES_KEEP_NAMES=1 keeps the names of functions in both, for tools/profile-cpu.mjs.
set -eu
g=${1:-}; case $g in "" | *[!a-z0-9_]*) echo "a game name has small letters, digits and _" >&2; exit 2 ;; esac
cd "$(dirname "$0")/.."; o=${2:-build/web/$g}; mkdir -p "$o" build/web; t=$o/game.threads.wasm; rm -f "$t"
BONES_SOUGHT="$PWD/build/web/sought.$$"; export BONES_SOUGHT
# Whatever step fails, no old game stays where the new one should be.
trap 'r=$?; [ "$r" -eq 0 ] || rm -f "$o/game.wasm" "$t"; rm -f "$BONES_SOUGHT"' EXIT; trap 'exit 129' HUP; trap 'exit 130' INT; trap 'exit 143' TERM
BONES_IMPORTS="$PWD/build/web/imports.txt"; export BONES_IMPORTS
grep -ohE '"bones_(gpu|plat)_[a-z0-9_]+"' engine/rhi/host.blood engine/plat/plat.blood | tr -d '"' | sort -u > "$BONES_IMPORTS.$$" && mv "$BONES_IMPORTS.$$" "$BONES_IMPORTS"
# What no file of the game names stays out; BONES_WITHOUT= (nothing after it) keeps everything.
: "${BONES_WITHOUT=$(node tools/wasm/held.mjs "$g")}"; export BONES_WITHOUT
# Comments leave the shaders, but for those that code looks for (tools/wasm/lean.mjs). BONES_COMMENTS=1 keeps them all.
node tools/wasm/lean.mjs --sought "$g" > "$BONES_SOUGHT"
# Blood keeps what it linked and links again only for another linker, not for what that one reads. So each list of parts, and each state of our
# linking, has a linker file of its own.
build() {
  l="$PWD/build/web/ld/$({ echo "$1 $BONES_WITHOUT ${BONES_NAMES:-} ${BONES_KEEP_NAMES:-} ${BONES_COMMENTS:-}"; cat "$BONES_SOUGHT" tools/wasm-ld*.sh tools/wasm/*.mjs tools/wasm/*.o tools/wasm/held/*.o "$BONES_IMPORTS"; } | cksum | tr ' ' -).sh"; mkdir -p "${l%/*}"
  printf '#!/bin/sh\nexec "%s" "$@"\n' "$PWD/tools/$1" > "$l.$$" && chmod +x "$l.$$" && mv "$l.$$" "$l"
  BLOOD_WASM_LD="$(tools/linker.sh "$l")" tools/blood build "$g" --target wasm32-unknown-unknown --emit cdylib -o "$2"; }
names=${BONES_KEEP_NAMES:+-names}; build "wasm-ld$names.sh" "$o/game.wasm"
if [ "${BONES_THREADS:-1}" != 0 ]; then
  why=$(build wasm-ld-threads.sh "$t.names" 2>&1 && node tools/wasm/threads.mjs after "$t.names" "$t" $names 2>&1) || case $why in
    *"no parallel work"*) ;;
    *) echo "$g runs on one thread in browsers: $(echo "$why" | grep -o -m1 'threads: .*' || echo "$why" | grep -m1 error || echo "$why" | tail -1)" >&2 ;; esac
  rm -f "$t.names"
fi
# For browsers without WebGPU, fetched by them alone: WebGL2 behind the same commands, and what turns the shaders into its language.
cp "$(tools/wgsl-wasm.sh)" engine/rhi/web/webgl.js "$o/"
cp engine/rhi/web/host.js engine/rhi/web/perf.js engine/rhi/web/perf-overlay.js engine/rhi/web/isolate.js engine/rhi/web/index.html "$o/"
[ -f "$t" ] || { sed 's/^const THREADS = true/const THREADS = false/' engine/rhi/web/host.js > "$o/host.js"; sed 's/{const THREADS=true,/{const THREADS=false,/' engine/rhi/web/index.html > "$o/index.html"; rm "$o/isolate.js"; }
[ -d "games/$g/assets" ] && cp -R "games/$g/assets/." "$o/" || true
tools/bake.sh "games/$g/assets" "$o"
rm -f "$o"/fonts/*.ttf; [ -d "games/$g/assets/fonts" ] && cp -R "games/$g/assets/fonts" "$o/" || true
node tools/web-fonts.mjs "$g" "$o"
node tools/web-version.mjs "$o" # last, for it counts what the lines above wrote
chmod -R u+rwX,go+rX "$o" # programs in Blood write files for their own user only; a web server is often another
echo "$o ($(wc -c < "$o/game.wasm" | tr -d ' ') bytes of wasm$([ ! -f "$t" ] || echo ", and with threads"))"
