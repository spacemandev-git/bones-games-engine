#!/bin/sh
# tools/dev.sh GAME: plays a game and swaps in every edit of it, or of the engine, while it runs. The state is kept.
# Compile errors are printed and the running game goes on. After a trap the game waits for your next edit and comes back
# where it was. Set FAST=0 for optimised code.
set -u
g=${1:-}; case $g in "" | *[!a-z0-9_]*) echo "a game name has small letters, digits and _" >&2; exit 2 ;; esac
cd "$(dirname "$0")/.."; d=$PWD/build/dev/$g; ext=dylib; [ "$(uname)" = Darwin ] || ext=so
rm -rf "$d"; mkdir -p "$d/save"; opt=--dev; [ "${FAST:-1}" = 0 ] && opt=--release
export BONES_HOT="$d" BONES_SAVE="${BONES_SAVE:-$d/save}"
clock() { perl -MTime::HiRes=time -e 'printf "%.2f\n", time'; }
one() { tools/blood build "$1" "$opt" --emit dylib --state-type "$g.Game" -o "$d/$2.$ext" >"$d/log" 2>&1 || { cat "$d/log"; return 1; }; }
# With a package games/GAME_dev (one export, `bones_dev`) a game comes as one library that also carries its state over
# changed types; without, as the two exports of its web build.
make_version() {
  if [ -d "games/${g}_dev" ]; then one "${g}_dev.dev" "$1" || return 1; else one "$g.web_frame" "$1" && one "$g.web_start" "$1-start" || return 1; echo 2 >"$d/$1.parts"; fi
  mv "$d/$1.$ext.state-abi.json" "$d/$1.layout"; echo "$1" >"$d/now.new"; mv "$d/now.new" "$d/now"
}
tools/blood build hotload.main --export-rt -o "$d/host" >&2 || exit 1
host="$d/host"
if [ "$ext" = dylib ]; then
  # macOS keeps compiled shaders between runs only for programs with a bundle identity; this one is shared with tools/shot.sh.
  app="$d/$g.app/Contents"; mkdir -p "$app/MacOS"; mv "$host" "$app/MacOS/$g"; host="$app/MacOS/$g"
  printf '<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>CFBundleIdentifier</key><string>bones.dev.%s</string><key>CFBundleExecutable</key><string>%s</string><key>CFBundlePackageType</key><string>APPL</string></dict></plist>\n' "$(echo "$g" | tr _ -)" "$g" >"$app/Info.plist"
fi
touch "$d/seen"; n=1; until make_version 1; do echo "dev: fix that to begin"; while [ -z "$(find engine organs "games/$g" -name '*.blood' -newer "$d/seen")" ]; do sleep 0.2; done; touch "$d/seen"; done
"$host" & pid=$!; trap '[ -z "$pid" ] || kill "$pid" 2>/dev/null' EXIT; trap 'exit 1' HUP INT TERM; echo "dev: starting $g (the first time, macOS may take minutes to compile its shaders); edit games/$g, organs/* or engine/*"
while :; do
  if [ -n "$pid" ] && ! kill -0 "$pid" 2>/dev/null; then
    wait "$pid"; r=$?; pid=; [ "$r" -eq 0 ] && exit 0; echo "dev: the game stopped (status $r); waiting for an edit"
  fi
  if [ -n "$(find engine organs "games/$g" -name '*.blood' -newer "$d/seen" | head -1)" ]; then
    t=$(clock); touch "$d/seen"; n=$((n + 1))
    if make_version "$n"; then
      echo "dev: version $n built in $(perl -e 'printf "%.2f", $ARGV[1]-$ARGV[0]' "$t" "$(clock)") s"
      if [ -z "$pid" ]; then BONES_HOT_RESTORE=1 "$host" & pid=$!; fi
    else echo "dev: still at version $(cat "$d/now")"; fi
  fi
  sleep 0.05
done
