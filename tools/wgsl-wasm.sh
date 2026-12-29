#!/bin/sh
# tools/wgsl-wasm.sh: builds the shader translator and the mover of particles for browsers without WebGPU when its sources are newer than build/web/wgsl.wasm, and prints that path.
set -eu
cd "$(dirname "$0")/.."; w=build/web/wgsl.wasm; mkdir -p build/web
if [ ! -f "$w" ] || [ -n "$(find engine/wgsl engine/motes games/wgsl_lab tools/wasm-ld-deep.sh tools/wasm/clang.sh -newer "$w" \( -name '*.blood' -o -name '*.sh' \))" ]; then sh tools/wasm/clang.sh; BLOOD_WASM_LD="$(sh tools/linker.sh "$PWD/tools/wasm-ld-deep.sh")" tools/blood build wgsl_lab --target wasm32-unknown-unknown --emit cdylib -o "$w.$$" >&2; mv "$w.$$" "$w"; fi
echo "$w"
