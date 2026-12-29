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
set -- "$@" --allow-multiple-definition --lto-O2 --mllvm=-import-instr-limit=40 --compress-relocations
# Blood gives the linker a cache in each of its stores. One for the whole machine, for the same game is linked in many checkouts and many stores: 0.4 instead of 50 seconds of processor, and the same
# bytes. The linker knows a piece again by its content, but not by --mllvm, so each set of such words and each linker has a folder. BONES_LTO_CACHE=DIR puts it elsewhere; without a home there is none.
# The bracket before the pattern is for the shell of macOS, which else takes the closing one for the end of $( ).
ld=${BONES_WASM_LD:-wasm-ld}; lto=${BONES_LTO_CACHE:-${XDG_CACHE_HOME:-${HOME:+$HOME/.cache}}}; if [ -n "$lto" ]; then [ -n "${BONES_LTO_CACHE:-}" ] || lto=$lto/bones/lto
  lto=$lto/$({ "$ld" --version; for a; do case $a in (--lto-*|--mllvm*|-O*|-m*|--features*|--extra-features*) echo "$a" ;; esac; done; } | cksum | tr ' ' -)
  mkdir -p "$lto" && set -- "$@" --thinlto-cache-dir="$lto" --thinlto-cache-policy=prune_interval=30m:prune_after=168h:cache_size_bytes=2g; fi
"$ld" "$@" --Map="$map" --allow-undefined-file="$BONES_IMPORTS"
[ -n "${BONES_COMMENTS:-}" ] || [ -z "${BONES_SOUGHT:-}" ] || node "$here/wasm/lean.mjs" "$out" "$map"
# Last, for lean.mjs finds the texts by the map of the linker.
node "$here/wasm/fold.mjs" "$out"
