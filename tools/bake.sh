#!/bin/sh
# tools/bake.sh ASSETS OUT: works out beforehand what the recipes of a game's levels cost most, and which meshes need no far sides, and writes it to
# OUT/NAME.scene.baked for every ASSETS/NAME.scene that names models or houses: the same bytes from the same files, however busy the machine. `kit.Level` looks there when it loads; without the
# file, or when a recipe is another now, it works everything out by itself, and the level looks the same. tools/build-web.sh and tools/pack.sh
# call this. BONES_BAKE=0 leaves it out.
# It also makes the things ready that ASSETS/gear.txt takes from files: OUT/NAME.worn for each (engine/kit/ready.blood). A browser build has nothing else that could read them, so a
# fault here ends the build, and BONES_BAKE=0 does not leave it out.
# And it puts the lips behind every recording in ASSETS/voices (`.ogg`, `.qoa`, `.wav`), in OUT/voices, so that a player's phone does not have to work them out: see `mixer.lipped`.
set -eu
[ -d "$2" ] && find "$2" -name '*.scene.baked' -exec rm -f {} +
[ -d "$1" ] || exit 0
gear=; [ -f "$1/gear.txt" ] && grep -qE ' = file ' "$1/gear.txt" && gear=1
levels=; [ "${BONES_BAKE:-1}" != 0 ] && [ -n "$(find "$1" -name '*.scene' -exec grep -lE '^[[:space:]]*(model|building)([[:space:]]|$)' {} +)" ] && levels=1
voices=; [ "${BONES_BAKE:-1}" != 0 ] && [ -d "$1/voices" ] && [ -n "$(find "$1/voices" -type f \( -name '*.ogg' -o -name '*.qoa' -o -name '*.wav' \) | head -n 1)" ] && voices=1
[ -n "$gear$levels$voices" ] || exit 0
in=$(cd "$1" && pwd); out=$(cd "$2" && pwd); cd "$(dirname "$0")/.."; mkdir -p build
# A game without the file is slower to start and nothing else, so a fault here stops no build.
why=$(tools/blood build studio.main -o build/studio-bake 2>&1) || { echo "tools/bake.sh: $(echo "$why" | tail -3); the levels work their recipes out when they load" >&2; [ -z "$gear" ] || exit 1; exit 0; }
# Windows looks for a program's libraries beside it and in PATH.
case "$(uname -s)" in MINGW* | MSYS* | CYGWIN*) PATH=$PWD/engine/plat/third_party/sdl3/windows/lib:$PATH; export PATH ;; esac
if [ -n "$gear" ]; then
  find "$out" -name '*.worn' -exec rm -f {} +
  build/studio-bake gear "$in" "$out" >&2 || { echo "tools/bake.sh: a thing of gear.txt cannot be made ready, see above" >&2; exit 1; }
  find "$out" -name '*.worn' -exec chmod a+r {} +
fi
if [ -n "$voices" ]; then
  build/studio-bake voices "$in" "$out" >&2 && find "$out/voices" -type f -exec chmod a+r {} + || echo "tools/bake.sh: the game works out the lips of a recording by itself, see above" >&2
fi
[ -n "$levels" ] || exit 0
{ build/studio-bake bake "$in" "$out" >&2 && find "$out" -name '*.scene.baked' -exec chmod a+r {} +; } || echo "tools/bake.sh: the levels work their recipes out when they load" >&2
