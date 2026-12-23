#!/bin/sh
# Lets a graft import the two doors of `engine/nerve` and nothing else.
exec "${BONES_WASM_LD:-wasm-ld}" "$@" -z stack-size=65536 --allow-undefined-file="$(dirname "$0")/wasm/graft-imports.txt"
