#!/bin/sh
# Links the shader translator with a stack of 4 MB instead of 1: shaders nest, a level takes up to 8 KB, and engine/wgsl lets 300 pass (FARTHEST in glsl.blood).
exec "${BONES_WASM_LD:-wasm-ld}" "$@" -z stack-size=4194304
