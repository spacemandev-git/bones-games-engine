#!/bin/sh
# Stands in for wasm-ld and links a game whose par.chunks runs on several threads: see docs/WEB_THREADS.md.
set -eu
here=$(cd "$(dirname "$0")" && pwd); d=$(mktemp -d); trap 'rm -rf "$d"' EXIT
out=; p=; n=$#; while [ $n -gt 0 ]; do a=$1; shift; n=$((n - 1)); case $a in
  --strip-all) set -- "$@" --strip-debug ;; # threads.mjs needs the names of functions, and drops them
  @*) node "$here/wasm/threads.mjs" before "${a#@}" "$d"; set -- "$@" "@$d/list" ;;
  *) [ "$p" != -o ] || out=$a; set -- "$@" "$a" ;;
esac; p=$a; done
[ -f "$d/list" ] || { echo "threads: Blood calls the linker in another way" >&2; exit 1; }
for f in malloc calloc realloc posix_memalign free blood_alloc blood_free __blood_cell_alloc __blood_cell_free __blood_schedule_drop __blood_schedule_clone __blood_arena_foreign_exit; do set -- "$@" "--wrap=$f"; done
for f in __stack_pointer __wasm_init_tls __tls_size __tls_align; do set -- "$@" "--export=$f"; done
# As in wasm-ld.sh.
for p in ${BONES_WITHOUT:-}; do set -- "$here/wasm/held/$p.o" "$@"; done
# A cache of its own, for the linker's own key does not see that the bitcode has changed; for a game in a folder of its own it lies there, and not in the engine, which may be write-protected.
"${BONES_WASM_LD:-wasm-ld}" "$@" "$here/wasm/threads.o" --allow-multiple-definition --lto-O2 --mllvm=-import-instr-limit=40 --compress-relocations --Map="$d/map" --mllvm=-mattr=+atomics --extra-features=mutable-globals --thinlto-cache-dir="${BONES_PLACE:-$here/..}/build/web/threads-cache" \
  --shared-memory --import-memory --max-memory=4294967296 --allow-undefined-file="$BONES_IMPORTS"
[ -n "${BONES_COMMENTS:-}" ] || [ -z "${BONES_SOUGHT:-}" ] || node "$here/wasm/lean.mjs" "$out" "$d/map"
