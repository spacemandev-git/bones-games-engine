#!/bin/sh
# Lets a graft import the two doors of `engine/nerve` and nothing else. The linker writes its output's random name into the code, unless it is
# told another: the same source shall give the same graft.
ld=${BONES_WASM_LD:-wasm-ld}; "$ld" --help | grep -q -e '--soname' && set -- "$@" --soname=graft
exec "$ld" "$@" -z stack-size=65536 --allow-undefined-file="$(dirname "$0")/wasm/graft-imports.txt"
