#!/bin/sh
# Lets a game import exactly the host ABI (engine/rhi/web/host.js) and nothing else.
# BONES_WITHOUT: parts of the engine that this game does without (tools/wasm/held.mjs). What says so goes first, so that it counts.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
[ -z "${BONES_NAMES:-}" ] || node "$here/wasm/held.mjs" --names "$@"
for p in ${BONES_WITHOUT:-}; do set -- "$here/wasm/held/$p.o" "$@"; done
exec "${BONES_WASM_LD:-wasm-ld}" "$@" --allow-multiple-definition --mllvm=-import-instr-limit=40 --allow-undefined-file="$BONES_IMPORTS"
