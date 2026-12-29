#!/bin/sh
# tools/build-web.sh GAME [DIR]: builds games/GAME for the browser into DIR (build/web/GAME).
# tools/build-web.sh GAME --quick [--threads]: a local preview only, always in build/try/GAME, or build/agent/SESSION/try/GAME with BONES_SESSION.
# game.wasm is linked for several threads and runs on one as well (docs/WEB_THREADS.md). A game without parallel work, and any with BONES_THREADS=0, is linked plainly.
# BONES_AGENT=1 keeps the tool link, for pages driven by BONES_LINK. tools/bones sets it for its own builds.
# BONES_KEEP_NAMES=1 keeps the names of functions in both, for tools/profile-cpu.mjs.
set -eu
g=${1:-}; case $g in "" | *[!a-z0-9_]*) echo "a game name has small letters, digits and _" >&2; exit 2 ;; esac
cd "$(dirname "$0")/.."
if [ "${2:-}" = --quick ]; then
  case "$#:${3:-}" in 2:|3:--threads) exec node tools/wasm/quick.mjs "$@" ;; *) echo "usage: tools/build-web.sh GAME --quick [--threads]" >&2; exit 2 ;; esac
fi
[ "$#" -le 2 ] || { echo "usage: tools/build-web.sh GAME [DIR] or GAME --quick [--threads]" >&2; exit 2; }
# Clang 23.1.0 to 23.1.7 can make wrong code of a loop at -O2 and -O3. Blood makes a game's code with clang, and the linker works it over once more. A quick build stays below, at -O1.
# Apple counts otherwise, and Blood does not take its clang for browsers.
for c in "${BLOOD_CC:-clang}" "${BONES_WASM_LD:-wasm-ld}"; do
  v=$("$c" --version 2>/dev/null | grep -v '^Apple' | grep -oE '(clang version|LLD) 23\.1\.[0-7]([^0-9]|$)' | grep -oE '23\.1\.[0-7]') || continue
  case "$(uname -s)" in MINGW* | MSYS*) from="MSYS2 has them, see docs/WINDOWS.md" ;; Darwin) from="brew upgrade llvm lld" ;; *) from="https://github.com/llvm/llvm-project/releases has them" ;; esac
  echo "$c is version $v, which can make wrong code of a game's loops. Take Clang and LLD 23.1.8 or newer: $from." >&2; exit 1
done
node tools/web-settings.mjs "$g"
o=${2:-build/web/$g}; mkdir -p "$o" build/web; threads=; rm -f "$o/game.wasm" "$o/game.threads.wasm" # the second was a file of its own up to 0.9
BONES_SOUGHT="$PWD/build/web/sought.$$"; export BONES_SOUGHT
# Whatever step fails, no old game stays where the new one should be.
trap 'r=$?; [ "$r" -eq 0 ] || rm -f "$o/game.wasm" "$o/game.names"; rm -f "$BONES_SOUGHT"' EXIT; trap 'exit 129' HUP; trap 'exit 130' INT; trap 'exit 143' TERM
BONES_IMPORTS="$PWD/build/web/imports.txt"; export BONES_IMPORTS
grep -ohE '"bones_(gpu|plat)_[a-z0-9_]+"' engine/rhi/host.blood engine/plat/plat.blood | tr -d '"' | sort -u > "$BONES_IMPORTS.$$" && mv "$BONES_IMPORTS.$$" "$BONES_IMPORTS"
# What no file of the game names stays out; BONES_WITHOUT= (nothing after it) keeps everything.
: "${BONES_WITHOUT=$(node tools/wasm/held.mjs "$g")}"; export BONES_WITHOUT
# Comments leave the shaders, but for those that code looks for, and the page's scripts (tools/wasm/lean.mjs). BONES_COMMENTS=1 keeps them all.
node tools/wasm/lean.mjs --sought "$g" > "$BONES_SOUGHT"
# Blood keeps what it linked and links again only for another linker, not for what that one reads. So each list of parts, and each state of our
# linking, has a linker file of its own.
build() {
  l="$PWD/build/web/ld/$({ echo "$1 $BONES_WITHOUT ${BONES_NAMES:-} ${BONES_KEEP_NAMES:-} ${BONES_COMMENTS:-}"; cat "$BONES_SOUGHT" tools/wasm-ld*.sh tools/wasm/*.mjs tools/wasm/*.o tools/wasm/held/*.o "$BONES_IMPORTS"; } | cksum | tr ' ' -).sh"; mkdir -p "${l%/*}"
  printf '#!/bin/sh\nexec "%s" "$@"\n' "$PWD/tools/$1" > "$l.$$" && chmod +x "$l.$$" && mv "$l.$$" "$l"
  BLOOD_WASM_LD="$(tools/linker.sh "$l")" tools/blood build "$g" --target wasm32-unknown-unknown --emit cdylib -o "$2"; }
names=${BONES_KEEP_NAMES:+-names}
if [ "${BONES_THREADS:-1}" != 0 ]; then
  if why=$(build wasm-ld-threads.sh "$o/game.names" 2>&1 && node tools/wasm/threads.mjs after "$o/game.names" "$o/game.wasm" $names 2>&1); then threads=1; node tools/wasm/fold.mjs "$o/game.wasm"
  else case $why in *"no parallel work"*) ;; *) echo "$g runs on one thread in browsers: $(echo "$why" | grep -o -m1 'threads: .*' || echo "$why" | grep -m1 error || echo "$why" | tail -1)" >&2 ;; esac; fi
  rm -f "$o/game.names"
fi
[ -n "$threads" ] || build "wasm-ld$names.sh" "$o/game.wasm"
# For browsers without WebGPU, fetched by them alone: WebGL2 behind the same commands, and what turns the shaders into its language.
cp "$(tools/wgsl-wasm.sh)" engine/rhi/web/webgl.js "$o/"
cp engine/rhi/web/host.js engine/rhi/web/perf.js engine/rhi/web/perf-overlay.js engine/rhi/web/isolate.js engine/rhi/web/index.html "$o/"
[ -n "$threads" ] || { sed 's/^const THREADS = true/const THREADS = false/' engine/rhi/web/host.js > "$o/host.js"; rm "$o/isolate.js"; }
node tools/web-video.mjs "$o"
node tools/web-settings.mjs "$g" "$o/host.js" # what a link may say to this game
node tools/wasm/evening.mjs "$g" "$o/index.html"
node tools/web-app.mjs "$g" "$o"
for part in $BONES_WITHOUT; do
  if [ "$part" = link ]; then
    sed "s|^const NO_LINK = ''$|const NO_LINK = 'This page has no tool link. Rebuild with BONES_AGENT=1 tools/build-web.sh $g'|" "$o/host.js" > "$o/host.js.link"
    mv "$o/host.js.link" "$o/host.js"
  fi
done
[ -d "games/$g/assets" ] && cp -R "games/$g/assets/." "$o/" || true
node tools/library-files.mjs "games/$g/assets" "$o"
tools/bake.sh "games/$g/assets" "$o"
# Things to wear travel zipped, and the page opens them (`file_open` in engine/rhi/web/host.js).
find "$o" -name '*.worn' -exec sh -c 'for f; do gzip -9nc "$f" > "$f.gz" && mv "$f.gz" "$f"; done' _ {} +
# A model that is worn went into its ready thing, and this build has nothing that could read it.
case " $BONES_WITHOUT " in *" models "*) find "$o" -name '*.worn' | while read -r f; do case $f in *.txt.worn | *.txt.*.worn) ;; *) rm -f "${f%.worn}" ;; esac; done ;; esac
rm -f "$o"/fonts/*.ttf; [ -d "games/$g/assets/fonts" ] && cp -R "games/$g/assets/fonts" "$o/" || true
node tools/web-fonts.mjs "$g" "$o"
node tools/web-styles.mjs "$g" "$o"
[ -n "${BONES_COMMENTS:-}" ] || node tools/wasm/lean.mjs --page "$o"
node tools/web-version.mjs "$o" # last, for it counts what the lines above wrote
chmod -R u+rwX,go+rX "$o" # programs in Blood write files for their own user only; a web server is often another
echo "DELIVERY: $o ($(wc -c < "$o/game.wasm" | tr -d ' ') bytes of wasm$([ -z "$threads" ] || echo ", for several threads"))"
echo "Players have WebGPU; a plainly started headless browser has not, and draws a smaller, plainer picture on the processor: no reason to change the game. What players see: tools/bones screenshot $g --web"
