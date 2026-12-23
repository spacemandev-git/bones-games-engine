#!/bin/sh
# tools/wgsl-wasm.sh: builds the shader translator for browsers without WebGPU when its sources are newer than build/web/wgsl.wasm, and prints that path.
set -eu
cd "$(dirname "$0")/.."; w=build/web/wgsl.wasm; mkdir -p build/web
if [ ! -f "$w" ] || [ -n "$(find engine/wgsl games/wgsl_lab -newer "$w" -name '*.blood')" ]; then tools/blood build wgsl_lab --target wasm32-unknown-unknown --emit cdylib -o "$w.$$" >&2; mv "$w.$$" "$w"; fi
echo "$w"
