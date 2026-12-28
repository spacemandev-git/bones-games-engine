#!/bin/bash
# turn.sh CMD…: one turn at the shared card. Waits for the measuring folder, holds it for CMD, lets go.
L=$FXJ/measuring
trap 'exit 143' TERM INT HUP
until mkdir "$L" 2>/dev/null; do sleep 3; done
touch "$L/fx-judge.$$"
trap 'rm -f "$L/fx-judge.$$"; rmdir "$L" 2>/dev/null' EXIT
"$@"
