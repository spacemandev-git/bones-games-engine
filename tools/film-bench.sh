#!/bin/bash
# tools/film-bench.sh [draft|2k|4k] TABLE RUNS CHECKOUT: the picture `bench` of the trailer, out of one table of `tools/bones bench run start_third --json TABLE`.
# RUNS is the folder with the .run files it counts, CHECKOUT the state of Bones that played them. TABLE is kept as games/trailer/data/bench.json.
# Every number comes from the table and its runs; games/trailer/data/bench.py stops when they, docs/BENCH.md or the game do not agree.
set -eu; cd "$(dirname "$0")/.."; size=; case "${1:-}" in draft|2k|4k) size=$1; shift ;; esac
[ $# = 3 ] || { sed -n '2,4p' "$0"; exit 2; }
game=$(python3 -c 'import json, sys; print(json.load(open(sys.argv[1]))["game"])' "$1"); mine=games/trailer/data/bench.json; [ "$1" -ef $mine ] || cp "$1" $mine
(cd "$3"; unset BLOOD_DB; tools/blood build "$game.main" -o "build/bench-$game")
python3 games/trailer/data/bench.py "$2" "$3"
tools/film.sh $size bench
