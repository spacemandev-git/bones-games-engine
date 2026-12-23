#!/bin/sh
# tools/net-two.sh GAME [LAG] [window|headless] [KEY=VALUE…]: plays a game against itself, two processes on this machine.
# LAG is "round-trip-ms jitter-ms loss-% repeats-%", for example "120 20 5". Works for every game that uses net.Online.
set -eu
cd "$(dirname "$0")/.."; g=$1; lag=${2:-0}; how=${3:-window}; mkdir -p build
[ $# -ge 3 ] && shift 3 || shift $#
for kv in "$@"; do export "${kv?}"; done
[ -n "${BONES_BUILT:-}" ] || tools/blood build "$g.main" -o "build/$g" >&2
BONES_ROOM=${BONES_ROOM:-$(LC_ALL=C tr -dc 'A-HJ-NP-Z2-9' < /dev/urandom | head -c 16)}; BONES_LAG=$lag; BONES_PLAYERS=${BONES_PLAYERS:-2}; export BONES_ROOM BONES_LAG BONES_PLAYERS
[ "$how" = headless ] && export BONES_HEADLESS=1
BONES_NET=host BONES_NAME=one "build/$g" 2>"build/$g-one.log" & a=$!
BONES_NET=join BONES_NAME=two "build/$g" 2>"build/$g-two.log" & b=$!
trap 'kill $a $b 2>/dev/null || true' EXIT; trap 'exit 130' HUP INT TERM
while kill -0 $a 2>/dev/null && kill -0 $b 2>/dev/null; do sleep 0.2; done
# A game that failed takes the other one with it: it would wait for its partner forever.
if kill -0 $a 2>/dev/null; then first=$b last=$a; else first=$a last=$b; fi
r=0; wait $first || { r=$?; kill $last 2>/dev/null || true; }
wait $last || { s=$?; [ $r -ne 0 ] || r=$s; }
sed 's/^/one: /' "build/$g-one.log"; sed 's/^/two: /' "build/$g-two.log"
exit $r
