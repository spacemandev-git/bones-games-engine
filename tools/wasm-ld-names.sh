#!/bin/sh
# Links like wasm-ld.sh and keeps the names of functions, for tools/profile-cpu.mjs.
set -eu
n=$#; while [ $n -gt 0 ]; do a=$1; shift; n=$((n - 1)); [ "$a" = --strip-all ] || set -- "$@" "$a"; done
exec "$(dirname "$0")/wasm-ld.sh" "$@" --strip-debug
