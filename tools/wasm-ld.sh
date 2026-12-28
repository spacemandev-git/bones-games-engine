#!/bin/sh
# Lets a game import exactly the host ABI (engine/rhi/web/host.js) and nothing else.
# BONES_WITHOUT: parts of the engine that this game does without (tools/wasm/held.mjs). What says so goes first, so that it counts.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
[ -z "${BONES_NAMES:-}" ] || node "$here/wasm/held.mjs" --names "$@"
for p in ${BONES_WITHOUT:-}; do set -- "$here/wasm/held/$p.o" "$@"; done
out=; p=; for a; do [ "$p" != -o ] || out=$a; p=$a; done; map=$(mktemp); trap 'rm -f "$map"' EXIT
# Blood asks for LLVM's -O3, which writes out more loops turn by turn. -O2 makes a game 2 % smaller and no slower; what does need its copy says @inline(always).
# Without --compress-relocations every address in the code takes five bytes, however small it is: 3 to 4 % of a game.
"${BONES_WASM_LD:-wasm-ld}" "$@" --allow-multiple-definition --lto-O2 --mllvm=-import-instr-limit=40 --compress-relocations --Map="$map" --allow-undefined-file="$BONES_IMPORTS"
[ -n "${BONES_COMMENTS:-}" ] || [ -z "${BONES_SOUGHT:-}" ] || node "$here/wasm/lean.mjs" "$out" "$map"
# Last, for lean.mjs finds the texts by the map of the linker.
node "$here/wasm/fold.mjs" "$out"
