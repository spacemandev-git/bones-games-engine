#!/bin/sh
# tools/small-ws.sh TO [FOLDER…]: makes in TO the small workspace in which demos of the site are built, for the meadow (site/scene)
# is no game of the engine's own. It holds engine/, games/film, games/wgsl_lab (tools/wgsl-wasm.sh builds it) and the FOLDERs, and its
# workspace.blood names only these. The tools come along as programs, not as packages: they may depend on games that are not here.
# Tests stay behind, for some need rights that only a whole workspace gives. What was built in TO before stays.
set -eu
cd "$(dirname "$0")/.."; to=${1:?usage: tools/small-ws.sh TO [FOLDER…]}; shift
mkdir -p "$to/build"; rm -rf "$to/engine" "$to/tools" "$to/games" "$to/.blood/pkgs"
tar cf - --exclude '*_tests.blood' engine tools games/film games/wgsl_lab package.lock | tar xf - -C "$to"; for d in "$@"; do cp -R "$d" "$to/games/"; done
echo 'Workspace { members: ["engine/*", "games/*"] }' > "$to/workspace.blood"
[ ! -d .blood/pkgs ] || { mkdir -p "$to/.blood"; cp -R .blood/pkgs "$to/.blood/"; }
