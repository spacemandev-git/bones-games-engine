#!/bin/sh
# tools/assets.sh VERB …: checks, converts, packs and files assets. Without a verb it lists them.
set -eu
cd "$(dirname "$0")/.."; mkdir -p build
[ -n "${BONES_TOOLS_READY:-}" ] && [ -x build/assets_tool ] || tools/blood build assets_tool.main -o build/assets_tool >&2
if [ "${1:-}" = thumbs ]; then
  tools/blood build gltf_demo.main -o build/gltf_demo >&2
  build/assets_tool missing | while IFS="$(printf '\t')" read -r model shot; do
    mkdir -p "$(dirname "$shot")"
    BONES_HEADLESS=1 BONES_SIZE=512x512 BONES_FRAMES=8 BONES_MODEL="$model" BONES_PLAIN=1 BONES_SHOT="$shot" ./build/gltf_demo </dev/null
  done
  exec build/assets_tool sheet build/library.png
fi
exec build/assets_tool "$@"
