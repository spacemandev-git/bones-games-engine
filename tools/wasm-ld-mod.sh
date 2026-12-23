#!/bin/sh
# Lets a mod import the two doors of `engine/mod` and nothing else.
exec "${BONES_WASM_LD:-wasm-ld}" "$@" --allow-undefined-file="$(dirname "$0")/wasm/mod-imports.txt"
