#!/bin/sh
# Lets a game import exactly the host ABI (engine/rhi/web/host.js) and nothing else.
exec "${BONES_WASM_LD:-wasm-ld}" "$@" --allow-undefined-file="$BONES_IMPORTS"
