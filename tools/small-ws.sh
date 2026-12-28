#!/bin/sh
# tools/small-ws.sh TO [FOLDER…]: makes in TO the small workspace in which demos of the site are built, for the meadow (site/scene)
# is no game of the engine's own. It holds engine/, library/styles (tools/web-styles.mjs reads it for every game), games/wgsl_lab, games/studio and games/model_demo (tools/wgsl-wasm.sh and tools/bake.sh build them) and the FOLDERs, and its
# workspace.blood names only these. The tools come along as programs, not as packages, for they may depend on games that are not here; only tools/model_files is one, which model_demo and studio need.
# With a game FOLDER come the games it is made of, and FOLDER_api, if there is one: what grafts may do in it.
# Tests stay behind, for some need rights that only a whole workspace gives. What was built in TO before stays.
# TO is new, empty, or was made by this script, which leaves the file .small-ws in it: everything else is refused, for engine/, tools/, games/ and library/ in TO are replaced.
set -eu
cd "$(dirname "$0")/.."; here=$(pwd -P); mkdir -p "${1:?usage: tools/small-ws.sh TO [FOLDER…]}"; to=$(cd "$1" && pwd -P); shift
case "$here/" in "${to%/}/"*) echo "$to is this workspace or holds it" >&2; exit 1 ;; esac
case "$to/" in "$here/engine/"* | "$here/tools/"* | "$here/games/"* | "$here/library/"*) echo "$to lies in what is to be copied" >&2; exit 1 ;; esac
[ -f "$to/.small-ws" ] || [ -z "$(ls -A "$to")" ] || { echo "$to is not empty, and tools/small-ws.sh did not make it" >&2; exit 1; }
: > "$to/.small-ws"; mkdir -p "$to/build"; rm -rf "$to/engine" "$to/tools" "$to/games" "$to/library"; looks=; [ ! -d library/styles ] || looks=library/styles
tar cf - --exclude '*_tests.blood' engine tools games/wgsl_lab games/studio games/model_demo $looks package.lock | tar xf - -C "$to"
bring() {
  [ ! -d "$to/games/${1##*/}" ] || return 0
  cp -R "$1" "$to/games/"
  for x in $(grep -o 'Dep { name: "[a-z0-9_]*"' "$1/package.blood" 2>/dev/null | sed 's/.*"\(.*\)"/\1/') "${1##*/}_api"; do [ ! -d "games/$x" ] || bring "games/$x"; done
}
for d in "$@"; do bring "${d%/}"; done
pin=$(sed -n 's/.*\(toolchain: "[0-9.]*", \).*/\1/p' workspace.blood)  # the same compiler
echo "Workspace { ${pin}members: [\"engine/*\", \"games/*\", \"tools/model_files\"] }" > "$to/workspace.blood"
