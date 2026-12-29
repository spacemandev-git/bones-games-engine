#!/bin/sh
# tools/test/back.sh [PLAYERS]: whether everybody is back where they were after the server of start_world was started again: once told to stop, once killed, and once with its world gone, which has
# to be noticed. Before the stop, `realm-data say` has to reach all of them. Players are those of `swarm visit`, the server is the one of tools/pack-server.sh, all on this machine. A minute once built.
set -eu
cd "$(dirname "$0")/../.."; n=${1:-20}; mkdir -p build
tools/pack-server.sh start_world; server=build/release/start_world-server/start_world-server; SWARM=${SWARM:-build/swarm}; [ -x "$SWARM" ] && [ -n "${BUILT:-}" ] || tools/blood build swarm.main -o "$SWARM"
dir=$(mktemp -d); world=; crowd=; trap 'kill $world $crowd 2>/dev/null || :; rm -rf "$dir"' EXIT; trap 'exit 130' INT TERM
port=$((20000 + $$ % 12000))
start() { : > "$dir/says"; "$server" --port $port --data "$dir/data" --per-address 500 2> "$dir/says" & world=$!; for _ in $(seq 100); do key=$(sed -n 's/^key //p' "$dir/says"); [ -z "$key" ] || return 0; sleep 0.1; done; cat "$dir/says"; exit 1; }
# round HOW WANTED-STATUS
round() {
  echo "== $1"; start; "$SWARM" visit url=udp://127.0.0.1:$port key="$key" game=start_world version=5 players="$n" accounts=back seconds=4 restart=30 > "$dir/$1" & crowd=$!
  while ! grep -q '^NOW' "$dir/$1"; do kill -0 $crowd 2>/dev/null || { cat "$dir/$1"; echo "FAIL $1: it ended before the server was started again"; exit 1; }; sleep 0.1; done
  if [ "$1" = stopped ]; then build/release/start_world-server/realm-data say "$dir/data/world" "Update in 5 minutes"; kill -TERM $world; else kill -KILL $world; fi; wait $world 2>/dev/null || :
  [ "$1" != forgotten ] || rm -rf "$dir/data/world"
  start; r=0; wait $crowd || r=$?; crowd=; cat "$dir/$1"; [ "$1" != stopped ] || grep -q "^  $n heard" "$dir/$1" || { echo "FAIL $1: not everybody heard what realm-data said"; exit 1; }
  [ $r -eq "$2" ] || { echo "FAIL $1: swarm ended with $r, not $2"; exit 1; }
  kill -TERM $world; wait $world || { echo "FAIL $1: the server did not end well"; cat "$dir/says"; exit 1; }
}
round stopped 0; round killed 0; round forgotten 1
echo "ok"
