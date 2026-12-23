#!/bin/sh
# tools/play.sh GAME                    plays a game in a window
# tools/play.sh GAME record FILE        the same, and keeps the run in FILE
# tools/play.sh GAME watch FILE         shows a kept run again
# tools/play.sh GAME check FILE [web]   runs it without a window, natively or in the browser; fails, and names the first
#                                       tick that differs, when the game no longer does the same
# For games that use logic.Recorder; `check` asks for BONES_FAST ticks per frame.
set -eu
g=${1:-}; case $g in "" | *[!a-z0-9_]*) echo "a game name has small letters, digits and _" >&2; exit 2 ;; esac
at=$PWD; cd "$(dirname "$0")/.."; what=${2:-play}; f=${3:-}; case "$f" in /* | "") ;; *) f=$at/$f ;; esac
if [ "$what" = check ] && [ "${4:-}" = web ]; then
  tools/build-web.sh "$g" >&2; cp "$f" "build/web/$g/check.tape"
  r=$(LOG=1 node tools/web-shot.mjs "$g" "build/$g-check.png" 260 "BONES_REPLAY=check.tape&BONES_FAST=100") || { echo "$r"; exit 1; }
else
  tools/blood build "$g.main" -o "build/$g" >&2
  case $what in
    play | record | watch)
      case $what in record) export BONES_RECORD="$f" ;; watch) export BONES_REPLAY="$f" ;; esac
      # Stopped from outside, it takes the game along.
      "build/$g" & pid=$!; trap 'kill "$pid" 2>/dev/null' HUP INT TERM; r=0; wait "$pid" || r=$?
      [ "$r" != 69 ] || echo "$g needs a screen and a graphics card. To test its rules without them: tools/bones playtest $g --draw=false" >&2
      exit "$r" ;;
    check) r=$(BONES_HEADLESS=1 BONES_SIZE=320x180 BONES_FAST=100 BONES_FRAMES=100000 BONES_REPLAY=$f "build/$g" 2>&1) ;;
    *) sed -n '2,7p' "$0"; exit 2 ;;
  esac
fi
echo "$r"; echo "$r" | grep -q "replay ok"
