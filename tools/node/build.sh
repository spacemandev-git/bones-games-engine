#!/bin/sh
# tools/node/build.sh PROGRAM OUT.wasm: builds a command-line program that needs no graphics card, such as model_demo, for tools/node/run.mjs. It runs on every system that has Node, and needs nothing of the system to be linked.
set -eu
cd "$(dirname "$0")/../.."; sh tools/wasm/clang.sh
# Blood links again only for another linker, not for what that one reads: so each state of it has a file of its own.
l="$PWD/build/node/ld/$(cat tools/node/ld.sh tools/node/env.o tools/node/run.mjs tools/wasm-ld-threads.sh tools/wasm/threads.mjs tools/wasm/threads.o | cksum | tr ' ' -).sh"; mkdir -p "${l%/*}"
printf '#!/bin/sh\nexec sh "%s" "$@"\n' "$PWD/tools/node/ld.sh" > "$l.$$" && chmod +x "$l.$$" && mv "$l.$$" "$l"
BLOOD_WASM_LD="$(sh tools/linker.sh "$l")"; export BLOOD_WASM_LD
exec tools/blood build "$1.main" --target wasm32-wasip1 -o "$2"
