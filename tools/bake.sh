#!/bin/sh
# tools/bake.sh ASSETS OUT: works out beforehand what the recipes of a game's levels cost most, and which meshes need no far sides, and writes it to
# OUT/NAME.scene.baked for every ASSETS/NAME.scene that names models, houses or materials: the same bytes from the same files, however busy the machine. `kit.Level` looks there when it loads; without the
# file, or when a recipe is another now, it works everything out by itself, and the level looks the same. tools/build-web.sh and tools/pack.sh
# call this. BONES_BAKE=0 leaves it out.
# It also makes the things ready that ASSETS/gear.txt takes from files: OUT/NAME.worn for each (engine/kit/ready.blood). A browser build has nothing else that could read them, so a
# fault here ends the build, and BONES_BAKE=0 does not leave it out.
# And it puts the lips behind every recording in ASSETS/voices (`.ogg`, `.qoa`, `.wav`), in OUT/voices, so that a player's phone does not have to work them out: see `mixer.lipped`.
# What it made is kept in build/cache/bake, one folder for each ASSETS, and laid there again as long as the assets, the library and all sources that the program behind this is made from are the same.
# BONES_BAKE=new makes it anew all the same.
set -eu
[ -d "$2" ] && find "$2" -name '*.scene.baked' -exec rm -f {} +
[ -d "$1" ] || exit 0
gear=; [ -f "$1/gear.txt" ] && grep -qE ' = file ' "$1/gear.txt" && gear=1
levels=; [ "${BONES_BAKE:-1}" != 0 ] && [ -n "$(find "$1" -name '*.scene' -exec grep -lE '^[[:space:]]*(model|building|material)([[:space:]]|$)' {} +)" ] && levels=1
voices=; [ "${BONES_BAKE:-1}" != 0 ] && [ -d "$1/voices" ] && [ -n "$(find "$1/voices" -type f \( -name '*.ogg' -o -name '*.qoa' -o -name '*.wav' \) | head -n 1)" ] && voices=1
[ -n "$gear$levels$voices" ] || exit 0
# Where one can walk hangs on all that stands in a level. A game that puts several scenes into one level (`Level.also`) would never find it, so there it stays out.
walks=walks; ! find "$1/.." -name '*.blood' -exec grep -hF '.also("' {} + | grep -qv '^[[:space:]]*//' || walks=
in=$(cd "$1" && pwd); to=$(cd "$2" && pwd); cd "$(dirname "$0")/.."; mkdir -p build/cache/bake
# Everything that the result hangs on, in one number; nothing where that cannot be told.
goes_in() {
  l=$out.list; { find "$in" -type f; find engine organs grafts games/studio library ${BONES_PROJECT:+"$BONES_PROJECT/library"} workspace.blood package.lock tools/bake.sh -name third_party -prune -o -type f ! -name '*.md' -print 2>/dev/null; } | LC_ALL=C sort > "$l"
  git hash-object --no-filters --stdin-paths < "$l" > "$l.sums" 2>/dev/null && { uname -sm; echo "$gear,$levels,$voices,$walks"; paste "$l.sums" "$l"; } | git hash-object --stdin; rm -f "$l" "$l.sums"
}
kept=$PWD/build/cache/bake/$(echo "$in" | cksum | tr ' ' -); out=$kept.$$; rm -rf "$out"; mkdir "$out"; trap 'rm -rf "$out"' EXIT
key=$(goes_in) || key=
[ -z "$gear" ] || find "$to" -name '*.worn' -exec rm -f {} +
lay() { cp -R "$1/files/." "$to/"; }
if [ -n "$key" ] && [ "${BONES_BAKE:-1}" != new ] && [ "$(cat "$kept/key" 2>/dev/null)" = "$key" ] && lay "$kept" 2>/dev/null; then cat "$kept/said" >&2; echo "tools/bake.sh: as it was made before, for nothing that goes into it has changed" >&2; exit 0; fi
mkdir "$out/files"; (cd "$in" && find . -name '*.scene' | sed 's|/[^/]*$||' | sort -u) | while read -r f; do mkdir -p "$out/files/$f"; done
# A game without the file is slower to start and nothing else, so a fault here stops no build.
why=$(tools/blood build studio.main -o build/studio-bake 2>&1) || {
  case $why in
    *".h' file not found"*) echo "tools/bake.sh: this computer has no C headers, so the levels are not worked out beforehand; the game is whole and only starts a little later" >&2 ;;
    *) echo "tools/bake.sh: $(echo "$why" | tail -3); the levels work their recipes out when they load" >&2 ;;
  esac
  [ -z "$gear" ] || exit 1; exit 0; }
# Windows looks for a program's libraries beside it and in PATH.
case "$(uname -s)" in MINGW* | MSYS* | CYGWIN*) PATH=$PWD/engine/plat/third_party/sdl3/windows/lib:$PATH; export PATH ;; esac
all=1; make() { r=0; build/studio-bake "$1" "$in" "$out/files" $walks > "$out/now" 2>&1 || r=$?; cat "$out/now" >&2; cat "$out/now" >> "$out/said"; return "$r"; }
[ -z "$gear" ] || make gear || { echo "tools/bake.sh: a thing of gear.txt cannot be made ready, see above" >&2; exit 1; }
[ -z "$voices" ] || make voices || { all=; echo "tools/bake.sh: the game works out the lips of a recording by itself, see above" >&2; }
[ -z "$levels" ] || make bake || { all=; echo "tools/bake.sh: the levels work their recipes out when they load" >&2; }
chmod -R a+rX "$out/files"; lay "$out"
# Kept is only what was made without a fault, and from files that nobody changed meanwhile.
[ -n "$all" ] && [ -n "$key" ] && [ "$(goes_in)" = "$key" ] || exit 0
echo "$key" > "$out/key"; rm -f "$out/now"; rm -rf "$kept"; mv "$out" "$kept" 2>/dev/null || :
