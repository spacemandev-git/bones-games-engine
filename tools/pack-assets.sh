#!/bin/sh
# tools/pack-assets.sh GAME OUT: the part of tools/pack.sh that needs no compiler for the game. OUT/assets gets what the game loads, and
# OUT/licences the licences of the fonts it brings, where a player can read them.
set -eu
cd "$(dirname "$0")/.."; src=games/$1/assets; out=$2; mkdir -p "$out/assets" "$out/licences"
if [ -d "$src" ]; then
  # `speak` opens fonts as files of their own, never out of a pack. So fonts/ is loose, and not in the pack a second time.
  if grep -q 'name: "asset"' "games/$1/package.blood"; then
    tools/assets.sh pack "$src" "$out/assets/game.pack" "$out/manifest.json" 'fonts/*' > "$out/assets.txt"
    [ ! -d "$src/fonts" ] || cp -R "$src/fonts" "$out/assets/"
  else cp -R "$src/." "$out/assets/"; fi
  node tools/font-licences.mjs "$src" "$out/licences" >&2
fi
node tools/web-fonts.mjs "$1" "$out/assets" >&2 # the packs its texts need, for `speak`
chmod -R u+rwX,go+rX "$out/assets" "$out/licences" # the pack was written for our own user only; players and web servers are others
