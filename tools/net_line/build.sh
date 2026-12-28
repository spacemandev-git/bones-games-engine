#!/bin/sh
# tools/net_line/build.sh: the program and its part for browsers, into build/line.
set -eu; cd "$(dirname "$0")/../.."; mkdir -p build/line
grep -oh 'bones_plat_[a-z0-9_]*' engine/plat/plat.blood | sort -u > build/line/imports.txt
BONES_STORE=wasm BONES_IMPORTS="$PWD/build/line/imports.txt" BLOOD_WASM_LD="$(sh tools/linker.sh "$PWD/tools/wasm/quick-ld.sh")" tools/blood build net_line --target wasm32-unknown-unknown --emit cdylib -o build/line/line.wasm
tools/blood build net_line.main --release -o build/line/net_line
