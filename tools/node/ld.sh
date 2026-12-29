#!/bin/sh
# Stands in for wasm-ld and links a command-line program for tools/node/run.mjs, with threads as for a browser.
set -eu
here=$(cd "$(dirname "$0")" && pwd); out=; p=; for a; do [ "$p" != -o ] || out=$a; p=$a; done
BONES_IMPORTS=$(mktemp); export BONES_IMPORTS; trap 'rm -f "$BONES_IMPORTS"' EXIT; node "$here/run.mjs" --calls > "$BONES_IMPORTS"
# `_start` would forget the arguments, so the program is begun as C begins one.
BONES_WITHOUT= sh "$here/../wasm-ld-threads.sh" "$@" "$here/env.o" -z stack-size=8388608 --export=__main_argc_argv --export=__errno_location --export=__wrap_malloc
node "$here/../wasm/threads.mjs" after "$out" "$out" || [ $? -eq 3 ] # 3: nothing in it runs in parallel
