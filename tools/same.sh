#!/bin/sh
# tools/same.sh [--ticks N] [--time 1] [--long 1] [NAME...]: is the simulation the same everywhere?
# Plays every scenario of games/same with 1, 3 and all threads, in wasm, saved and loaded half way, and rolled back every
# tick, and names the first tick that differs. The number after a name is made of its hashes: compare it between machines.
# --time 1 runs them one by one, for honest times per tick.
# --long 1 plays up to 200,000 ticks in wasm instead, and checks that memory stops growing.
set -eu
cd "$(dirname "$0")/.."
tools/blood build same.main -o build/same
sh tools/build-web.sh same
exec node games/same/same.mjs "$@"
