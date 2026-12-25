#!/bin/sh
# tools/bake.sh ASSETS OUT: works out beforehand what the recipes of a game's levels cost most, and writes it to OUT/NAME.scene.baked for every
# ASSETS/NAME.scene that names recipes. `kit.Level` looks there when it loads; without the file, or when a recipe is another now, it works
# everything out by itself, and the level looks the same. tools/build-web.sh and tools/pack.sh call this. BONES_BAKE=0 leaves it out.
set -eu
[ -d "$2" ] && find "$2" -name '*.scene.baked' -exec rm -f {} +
[ "${BONES_BAKE:-1}" != 0 ] && [ -d "$1" ] && [ -n "$(find "$1" -name '*.scene' -exec grep -l '\.txt' {} +)" ] || exit 0
in=$(cd "$1" && pwd); out=$(cd "$2" && pwd); cd "$(dirname "$0")/.."; mkdir -p build
# A game without the file is slower to start and nothing else, so a fault here stops no build.
why=$(tools/blood build studio.main -o build/studio-bake 2>&1) || { echo "tools/bake.sh: $(echo "$why" | tail -3); the levels work their recipes out when they load" >&2; exit 0; }
# One thread: whether an answer is worth its bytes is measured, and on many threads all seem quick.
{ BLOOD_THREADS=1 build/studio-bake bake "$in" "$out" >&2 && find "$out" -name '*.scene.baked' -exec chmod a+r {} +; } || echo "tools/bake.sh: the levels work their recipes out when they load" >&2
